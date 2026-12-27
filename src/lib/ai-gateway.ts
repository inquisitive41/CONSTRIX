import crypto from 'crypto';
import { GoogleGenAI } from '@google/genai';

export interface GatewayProviderConfig {
  providerKey: string;
  displayName: string;
  adapterType: string;
  baseUrl: string;
  defaultModel: string;
  availableModelsJson: string;
  encryptedApiKey: string;
  keyMask: string;
  isEnabled: boolean;
  isDefault: boolean;
  temperature: number;
  maxTokens: number;
  timeoutMs: number;
  allowExternalData: boolean;
  costPer1kInputUsd: number;
  costPer1kOutputUsd: number;
}

export interface GatewayAttachment {
  type: 'image' | 'document';
  mimeType: string;
  dataBase64: string;
  name: string;
}

export interface GatewayRequest {
  provider: GatewayProviderConfig;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  attachments?: GatewayAttachment[];
}

export interface GatewayResponse {
  text: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
}

export interface AIProviderAdapter {
  adapterType: string;
  generate: (req: GatewayRequest) => Promise<GatewayResponse>;
}

const EPHEMERAL_FALLBACK_KEY = crypto.randomBytes(32);

function getVaultKey(): Buffer {
  const configured = process.env['AI_VAULT_SECRET']?.trim();
  if (configured) {
    return crypto.createHash('sha256').update(configured).digest();
  }
  return EPHEMERAL_FALLBACK_KEY;
}

export function encryptSecret(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getVaultKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptSecret(payload: string): string {
  if (!payload) return '';
  const parts = payload.split(':');
  if (parts.length !== 3) return '';
  try {
    const iv = Buffer.from(parts[0]!, 'hex');
    const tag = Buffer.from(parts[1]!, 'hex');
    const data = Buffer.from(parts[2]!, 'hex');
    const decipher = crypto.createDecipheriv('aes-256-gcm', getVaultKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  } catch {
    return '';
  }
}

export function maskSecret(plain: string): string {
  const trimmed = plain.trim();
  if (trimmed.length <= 4) return '••••';
  return `••••${trimmed.slice(-4)}`;
}

export function resolveProviderApiKey(provider: GatewayProviderConfig): {
  key: string;
  source: 'env' | 'vault' | 'none';
} {
  if (provider.providerKey === 'gemini') {
    const envKey = process.env['GEMINI_API_KEY']?.trim() ?? '';
    return envKey ? { key: envKey, source: 'env' } : { key: '', source: 'none' };
  }
  const envMap: Record<string, string> = {
    openai: 'OPENAI_API_KEY',
    anthropic: 'ANTHROPIC_API_KEY',
    xai: 'XAI_API_KEY',
    custom: 'CUSTOM_AI_API_KEY',
  };
  const envName = envMap[provider.providerKey];
  if (envName) {
    const envVal = process.env[envName]?.trim();
    if (envVal) return { key: envVal, source: 'env' };
  }
  if (provider.encryptedApiKey) {
    const dec = decryptSecret(provider.encryptedApiKey);
    if (dec) return { key: dec, source: 'vault' };
  }
  return { key: '', source: 'none' };
}

export function validateExternalEndpoint(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('Invalid provider base URL.');
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Only HTTP and HTTPS endpoints are allowed.');
  }
  const host = parsed.hostname.toLowerCase();
  const blockedHosts = new Set([
    '169.254.169.254',
    'metadata.google.internal',
    'metadata.goog',
    '0.0.0.0',
  ]);
  if (blockedHosts.has(host)) {
    throw new Error('Endpoint host is not permitted.');
  }
  // Block link-local IPv4 range
  if (/^169\.254\./.test(host)) {
    throw new Error('Link-local metadata addresses are not permitted.');
  }
  return parsed;
}

function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

// Adapter 1: Built-in Gemini via @google/genai Interactions API
const geminiAdapter: AIProviderAdapter = {
  adapterType: 'gemini_sdk',
  async generate(req: GatewayRequest): Promise<GatewayResponse> {
    const started = Date.now();
    const { key } = resolveProviderApiKey(req.provider);
    if (!key) {
      throw new Error('GEMINI_API_KEY is not configured in server environment.');
    }
    const ai = new GoogleGenAI({
      apiKey: key,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    const model = req.model || req.provider.defaultModel || 'gemini-helium';
    const hasAttachments = Array.isArray(req.attachments) && req.attachments.length > 0;
    const inputPayload = hasAttachments
      ? [
          ...req.attachments!.map((att) =>
            att.type === 'document'
              ? {
                  type: 'document' as const,
                  mime_type: att.mimeType,
                  data: att.dataBase64,
                }
              : {
                  type: 'image' as const,
                  mime_type: att.mimeType,
                  data: att.dataBase64,
                },
          ),
          { type: 'text' as const, text: req.userPrompt },
        ]
      : req.userPrompt;

    const interaction = await ai.interactions.create({
      model,
      input: inputPayload,
      system_instruction: req.systemPrompt,
      store: false,
    });
    const text = interaction.output_text?.trim() ?? '';
    if (!text) {
      throw new Error('AI provider returned an empty response.');
    }
    const latencyMs = Date.now() - started;
    const usage = (interaction as { usage?: { total_input_tokens?: number; total_output_tokens?: number; input_tokens?: number; output_tokens?: number } }).usage;
    const inputTokens =
      usage?.total_input_tokens ?? usage?.input_tokens ?? estimateTokens(req.systemPrompt + req.userPrompt);
    const outputTokens =
      usage?.total_output_tokens ?? usage?.output_tokens ?? estimateTokens(text);

    return { text, model, inputTokens, outputTokens, latencyMs };
  },
};

// Adapter 2: OpenAI / xAI (Grok) / Custom & Local OpenAI-Compatible APIs
const openAiCompatibleAdapter: AIProviderAdapter = {
  adapterType: 'openai_compatible',
  async generate(req: GatewayRequest): Promise<GatewayResponse> {
    const started = Date.now();
    const base = req.provider.baseUrl || (req.provider.providerKey === 'custom' ? process.env['CUSTOM_AI_BASE_URL'] ?? '' : '');
    if (!base) {
      throw new Error(`Base URL is required for provider "${req.provider.displayName}".`);
    }
    const parsedBase = validateExternalEndpoint(base);
    const cleanBase = parsedBase.toString().replace(/\/+$/, '');
    const endpoint = cleanBase.endsWith('/chat/completions')
      ? cleanBase
      : `${cleanBase}/chat/completions`;

    const { key } = resolveProviderApiKey(req.provider);
    if (!key && req.provider.providerKey !== 'custom') {
      throw new Error(`API key is not configured for ${req.provider.displayName}.`);
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), Math.min(Math.max(req.provider.timeoutMs || 25000, 3000), 60000));

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (key) headers['Authorization'] = `Bearer ${key}`;

      const atts = req.attachments ?? [];
      if (atts.some((a) => a.type === 'document')) {
        throw new Error(
          `Провайдер "${req.provider.displayName}" не поддерживает прямой анализ PDF через совместимый Chat API. Переключитесь на Gemini или Anthropic (Claude), либо загрузите файл в формате DOCX, XLSX, PNG или JPG.`,
        );
      }

      const userContent =
        atts.length > 0
          ? [
              ...atts.map((att) => ({
                type: 'image_url',
                image_url: { url: `data:${att.mimeType};base64,${att.dataBase64}` },
              })),
              { type: 'text', text: req.userPrompt },
            ]
          : req.userPrompt;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          model: req.model || req.provider.defaultModel,
          temperature: req.provider.temperature,
          max_tokens: req.provider.maxTokens,
          messages: [
            { role: 'system', content: req.systemPrompt },
            { role: 'user', content: userContent },
          ],
        }),
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(`Provider HTTP ${res.status}: ${errText.slice(0, 240) || res.statusText}`);
      }
      const json = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
        usage?: { prompt_tokens?: number; completion_tokens?: number };
        model?: string;
      };
      const text = json.choices?.[0]?.message?.content?.trim() ?? '';
      if (!text) {
        throw new Error('Provider returned an empty completion.');
      }
      return {
        text,
        model: json.model || req.model || req.provider.defaultModel,
        inputTokens: json.usage?.prompt_tokens ?? estimateTokens(req.systemPrompt + req.userPrompt),
        outputTokens: json.usage?.completion_tokens ?? estimateTokens(text),
        latencyMs: Date.now() - started,
      };
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error('AI request timed out.');
      }
      throw err;
    } finally {
      clearTimeout(timeout);
    }
  },
};

// Adapter 3: Anthropic Messages API (Claude)
const anthropicAdapter: AIProviderAdapter = {
  adapterType: 'anthropic_messages',
  async generate(req: GatewayRequest): Promise<GatewayResponse> {
    const started = Date.now();
    const { key } = resolveProviderApiKey(req.provider);
    if (!key) {
      throw new Error('API key is not configured for Anthropic (Claude).');
    }
    const base = req.provider.baseUrl || 'https://api.anthropic.com';
    const parsedBase = validateExternalEndpoint(base);
    const endpoint = `${parsedBase.toString().replace(/\/+$/, '')}/v1/messages`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), Math.min(Math.max(req.provider.timeoutMs || 25000, 3000), 60000));

    try {
      const atts = req.attachments ?? [];
      const userContent =
        atts.length > 0
          ? [
              ...atts.map((att) =>
                att.type === 'document'
                  ? {
                      type: 'document',
                      source: {
                        type: 'base64',
                        media_type: att.mimeType,
                        data: att.dataBase64,
                      },
                    }
                  : {
                      type: 'image',
                      source: {
                        type: 'base64',
                        media_type: att.mimeType,
                        data: att.dataBase64,
                      },
                    },
              ),
              { type: 'text', text: req.userPrompt },
            ]
          : req.userPrompt;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: req.model || req.provider.defaultModel,
          max_tokens: req.provider.maxTokens,
          temperature: req.provider.temperature,
          system: req.systemPrompt,
          messages: [{ role: 'user', content: userContent }],
        }),
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(`Anthropic HTTP ${res.status}: ${errText.slice(0, 240) || res.statusText}`);
      }
      const json = (await res.json()) as {
        content?: { type?: string; text?: string }[];
        usage?: { input_tokens?: number; output_tokens?: number };
        model?: string;
      };
      const text = (json.content ?? [])
        .filter((c) => c.type === 'text' && typeof c.text === 'string')
        .map((c) => c.text!)
        .join('\n')
        .trim();
      if (!text) {
        throw new Error('Anthropic returned an empty response.');
      }
      return {
        text,
        model: json.model || req.model || req.provider.defaultModel,
        inputTokens: json.usage?.input_tokens ?? estimateTokens(req.systemPrompt + req.userPrompt),
        outputTokens: json.usage?.output_tokens ?? estimateTokens(text),
        latencyMs: Date.now() - started,
      };
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error('AI request timed out.');
      }
      throw err;
    } finally {
      clearTimeout(timeout);
    }
  },
};

const ADAPTER_REGISTRY = new Map<string, AIProviderAdapter>([
  [geminiAdapter.adapterType, geminiAdapter],
  [openAiCompatibleAdapter.adapterType, openAiCompatibleAdapter],
  [anthropicAdapter.adapterType, anthropicAdapter],
]);

export function registerAiAdapter(adapter: AIProviderAdapter): void {
  ADAPTER_REGISTRY.set(adapter.adapterType, adapter);
}

export async function invokeAiGateway(req: GatewayRequest): Promise<GatewayResponse> {
  const adapter = ADAPTER_REGISTRY.get(req.provider.adapterType);
  if (!adapter) {
    throw new Error(`Unsupported AI adapter type: ${req.provider.adapterType}`);
  }
  return adapter.generate(req);
}

export function estimateCostUsd(
  provider: GatewayProviderConfig,
  inputTokens: number,
  outputTokens: number,
): number {
  const cost =
    (inputTokens / 1000) * provider.costPer1kInputUsd +
    (outputTokens / 1000) * provider.costPer1kOutputUsd;
  return Math.round(cost * 1000000) / 1000000;
}

export const DEFAULT_AI_PROVIDERS = [
  {
    providerKey: 'gemini',
    displayName: 'Gemini (Встроенный)',
    adapterType: 'gemini_sdk',
    baseUrl: '',
    defaultModel: 'gemini-helium',
    availableModelsJson: JSON.stringify(['gemini-helium', 'gemini-3.5-flash-lite']),
    isEnabled: true,
    isDefault: true,
    temperature: 0.2,
    maxTokens: 2048,
    timeoutMs: 30000,
    allowExternalData: true,
    costPer1kInputUsd: 0.0001,
    costPer1kOutputUsd: 0.0004,
  },
  {
    providerKey: 'openai',
    displayName: 'OpenAI (ChatGPT)',
    adapterType: 'openai_compatible',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    availableModelsJson: JSON.stringify(['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini']),
    isEnabled: false,
    isDefault: false,
    temperature: 0.2,
    maxTokens: 2048,
    timeoutMs: 25000,
    allowExternalData: false,
    costPer1kInputUsd: 0.00015,
    costPer1kOutputUsd: 0.0006,
  },
  {
    providerKey: 'anthropic',
    displayName: 'Anthropic (Claude)',
    adapterType: 'anthropic_messages',
    baseUrl: 'https://api.anthropic.com',
    defaultModel: 'claude-3-5-sonnet-latest',
    availableModelsJson: JSON.stringify(['claude-3-5-sonnet-latest', 'claude-3-5-haiku-latest']),
    isEnabled: false,
    isDefault: false,
    temperature: 0.2,
    maxTokens: 2048,
    timeoutMs: 25000,
    allowExternalData: false,
    costPer1kInputUsd: 0.003,
    costPer1kOutputUsd: 0.015,
  },
  {
    providerKey: 'xai',
    displayName: 'xAI (Grok)',
    adapterType: 'openai_compatible',
    baseUrl: 'https://api.x.ai/v1',
    defaultModel: 'grok-2-latest',
    availableModelsJson: JSON.stringify(['grok-2-latest', 'grok-2-mini']),
    isEnabled: false,
    isDefault: false,
    temperature: 0.2,
    maxTokens: 2048,
    timeoutMs: 25000,
    allowExternalData: false,
    costPer1kInputUsd: 0.002,
    costPer1kOutputUsd: 0.01,
  },
  {
    providerKey: 'custom',
    displayName: 'Пользовательская / Локальная модель',
    adapterType: 'openai_compatible',
    baseUrl: '',
    defaultModel: 'llama3.1:8b',
    availableModelsJson: JSON.stringify(['llama3.1:8b', 'qwen2.5:14b', 'mistral:7b']),
    isEnabled: false,
    isDefault: false,
    temperature: 0.2,
    maxTokens: 2048,
    timeoutMs: 30000,
    allowExternalData: true,
    costPer1kInputUsd: 0,
    costPer1kOutputUsd: 0,
  },
];

export const DEFAULT_AI_FEATURES = [
  { featureKey: 'project_analysis', labelRu: 'Анализ проектов и документации' },
  { featureKey: 'schedule_planning', labelRu: 'Помощь в календарном планировании' },
  { featureKey: 'delay_risks', labelRu: 'Анализ сроков и задержек' },
  { featureKey: 'budget_analysis', labelRu: 'Анализ смет, бюджета и отклонений' },
  { featureKey: 'material_calc', labelRu: 'Расчёт потребности в материалах' },
  { featureKey: 'crew_performance', labelRu: 'Анализ производительности бригад' },
  { featureKey: 'report_generation', labelRu: 'Формирование отчётов и сводок' },
  { featureKey: 'error_detection', labelRu: 'Поиск ошибок, несоответствий и рисков' },
  { featureKey: 'norm_search', labelRu: 'Поиск по документам и нормам РУз' },
  { featureKey: 'natural_qa', labelRu: 'Ответы на вопросы на естественном языке' },
];
