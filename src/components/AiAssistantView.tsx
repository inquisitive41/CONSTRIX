import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  KeyRound,
  Paperclip,
  RefreshCw,
  Send,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { authFetch } from '../lib/firebase';
import { formatDateTime, formatMoney, formatNumber } from '../lib/format';
import type {
  AiAttachmentMeta,
  AiConfigPayload,
  AiProposedChart,
  AiProposedTask,
  AiProviderInfo,
  AiVerifiedMetrics,
  Currency,
  Language,
  Project,
  UserRole,
} from '../types';
import { AiChartPreview, AiSchedulePreview } from './AiVisualOutputs';
import { SectionHeader, StatTile } from './UiPrimitives';

interface QuickPromptDef {
  featureKey: string;
  label: Record<Language, string>;
  prompt: Record<Language, string>;
}

const QUICK_FEATURES: QuickPromptDef[] = [
  {
    featureKey: 'project_analysis',
    label: { ru: 'Анализ проекта', uz: 'Loyiha tahlili', en: 'Project Analysis', tr: 'Proje Analizi' },
    prompt: {
      ru: 'Выполни комплексный анализ выбранного строительного проекта: готовность, бюджет, основные узкие места и приоритетные шаги на ближайший месяц.',
      uz: 'Tanlangan qurilish loyihasini har tomonlama tahlil qiling: tayyorlik, byudjet va ustuvor qadamlar.',
      en: 'Perform a comprehensive analysis of the selected construction project: readiness, budget, bottlenecks, and priority actions.',
      tr: 'Seçili inşaat projesinin kapsamlı analizini yap: ilerleme, bütçe, darboğazlar ve öncelikli adımlar.',
    },
  },
  {
    featureKey: 'delay_risks',
    label: { ru: 'Риски задержек', uz: 'Kechikish xavflari', en: 'Delay Risks', tr: 'Gecikme Riskleri' },
    prompt: {
      ru: 'Оцени критический путь и задачи со статусом задержки. Какие работы несут максимальный риск срыва сроков и как их компенсировать?',
      uz: 'Kritik yo‘l va kechikayotgan vazifalarni baholang. Muddat buzilishi xavfini kamaytirish choralarini taklif qiling.',
      en: 'Assess the critical path and delayed tasks. Highlight top schedule risks and practical mitigation measures.',
      tr: 'Kritik yolu ve geciken görevleri değerlendir. Takvim risklerini ve çözüm önerilerini listele.',
    },
  },
  {
    featureKey: 'budget_analysis',
    label: { ru: 'Смета и отклонения', uz: 'Smeta va farqlar', en: 'Budget Audit', tr: 'Bütçe Analizi' },
    prompt: {
      ru: 'Проанализируй сметные и фактические расходы (план-факт). Укажи позиции с наибольшим отклонением и рекомендации по контролю бюджета.',
      uz: 'Smeta va faktik xarajatlarni (reja-fakt) tahlil qiling va eng katta farqlarni ko‘rsating.',
      en: 'Analyze planned vs actual BOQ costs, highlight major variances, and suggest cost control actions.',
      tr: 'Planlanan ve gerçekleşen keşif maliyetlerini analiz et, önemli sapmaları belirt.',
    },
  },
  {
    featureKey: 'material_calc',
    label: { ru: 'Потребность в материалах', uz: 'Material ehtiyoji', en: 'Materials Check', tr: 'Malzeme İhtiyacı' },
    prompt: {
      ru: 'Проверь остатки материалов и дефицит. Какие позиции необходимо дозакупить в первую очередь, чтобы не остановить СМР?',
      uz: 'Material qoldiqlari va tanqisligini tekshiring. Birinchi navbatda nimalarni xarid qilish kerak?',
      en: 'Check stock levels and material shortages. Which items require urgent procurement to avoid site downtime?',
      tr: 'Stok seviyelerini ve eksik malzemeleri kontrol et. Acil tedarik gereken kalemleri sırala.',
    },
  },
  {
    featureKey: 'crew_performance',
    label: { ru: 'Бригады и загрузка', uz: 'Brigadalar bandligi', en: 'Crew Efficiency', tr: 'Ekip Verimliliği' },
    prompt: {
      ru: 'Проанализируй загрузку рабочих бригад и выработку часов. Где есть перегрузка или простой и как перераспределить ресурсы?',
      uz: 'Brigadalar bandligi va ish soatlarini tahlil qiling. Resurslarni qayta taqsimlash bo‘yicha tavsiya bering.',
      en: 'Analyze crew utilization and logged vs planned hours. Identify overload or standby capacity.',
      tr: 'Ekip doluluk oranlarını ve çalışma saatlerini analiz et. Kaynak dengeleme önerisi sun.',
    },
  },
  {
    featureKey: 'report_generation',
    label: { ru: 'Управленческая сводка', uz: 'Rahbariyat hisoboti', en: 'Executive Report', tr: 'Yönetici Özeti' },
    prompt: {
      ru: 'Сформируй краткую еженедельную управленческую сводку для заказчика: ключевые KPI, выполненные этапы, отклонения и открытые замечания.',
      uz: 'Buyurtmachi uchun qisqa haftalik boshqaruv hisobotini tuzing.',
      en: 'Generate a concise weekly executive summary for the client covering KPIs, milestones, variances, and open remarks.',
      tr: 'İşveren için KPI, sapmalar ve açık bulguları içeren kısa haftalık yönetici özeti oluştur.',
    },
  },
  {
    featureKey: 'error_detection',
    label: { ru: 'Ошибки и риски ТБ', uz: 'Xato va xavflar', en: 'Compliance & Risks', tr: 'Risk ve Uyumluluk' },
    prompt: {
      ru: 'Выяви несоответствия, открытые замечания и риски по охране труда и качеству с привязкой к ШНК 3.01.02-23 и ШНҚ 3.01.03-24.',
      uz: 'SHNQ 3.01.02-23 va SHNQ 3.01.03-24 bo‘yicha ochiq kamchiliklar va xavflarni aniqlang.',
      en: 'Identify compliance gaps, open remarks, and safety/quality risks referencing SHNK 3.01.02-23 and 3.01.03-24.',
      tr: 'SHNK 3.01.02-23 ve 3.01.03-24 kapsamında açık uygunsuzlukları ve güvenlik risklerini belirle.',
    },
  },
  {
    featureKey: 'norm_search',
    label: { ru: 'Поиск по нормам РУз', uz: 'Me’yorlar qidiruvi', en: 'Normative Search', tr: 'Mevzuat Arama' },
    prompt: {
      ru: 'Перечисли применимые нормативные документы Республики Узбекистан из реестра системы и поясни, на каких этапах строительства каждый из них используется.',
      uz: 'Tizim reyestridagi O‘zbekiston me’yoriy hujjatlarini va ularning qo‘llanilish bosqichlarini tushuntiring.',
      en: 'List applicable Uzbekistan construction regulations in the registry and explain which phases they govern.',
      tr: 'Sicildeki Özbekistan yapı standartlarını ve hangi aşamalarda uygulandığını açıkla.',
    },
  },
];

interface PendingAttachment {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  kind: 'image' | 'pdf' | 'word' | 'excel';
  dataBase64: string;
  previewUrl?: string;
}

const ACCEPTED_FILE_EXTENSIONS = '.jpg,.jpeg,.png,.pdf,.docx,.xlsx,.xls,.csv';
const MAX_CLIENT_FILES = 3;
const MAX_CLIENT_FILE_BYTES = 8 * 1024 * 1024;

function classifyFileKind(name: string, mime: string): 'image' | 'pdf' | 'word' | 'excel' | null {
  const lower = name.toLowerCase();
  if (/\.(jpe?g|png)$/.test(lower) || mime === 'image/jpeg' || mime === 'image/png') return 'image';
  if (lower.endsWith('.pdf') || mime === 'application/pdf') return 'pdf';
  if (lower.endsWith('.docx')) return 'word';
  if (/\.(xlsx|xls|csv)$/.test(lower)) return 'excel';
  return null;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 102.4) / 10} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function readFileAsBase64(file: File): Promise<{ base64: string; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const comma = result.indexOf(',');
      if (comma === -1) {
        reject(new Error(`Не удалось прочитать файл "${file.name}"`));
        return;
      }
      resolve({ base64: result.slice(comma + 1), dataUrl: result });
    };
    reader.onerror = () => reject(new Error(`Ошибка чтения файла "${file.name}"`));
    reader.readAsDataURL(file);
  });
}

interface ChatResult {
  prompt: string;
  answer: string;
  providerName: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  estimatedCostUsd: number;
  latencyMs: number;
  verifiedMetrics: AiVerifiedMetrics;
  featureKey: string;
  attachments?: AiAttachmentMeta[];
  proposedSchedule?: AiProposedTask[] | null;
  proposedChart?: AiProposedChart | null;
}

export function AiAssistantView({
  projects,
  selectedProjectId,
  currency,
  lang,
  userRole,
  onScheduleImported,
}: {
  projects: Project[];
  selectedProjectId: number | null;
  currency: Currency;
  lang: Language;
  userRole: UserRole;
  onScheduleImported?: (projectId: number) => Promise<void> | void;
}) {
  const [tab, setTab] = useState<'assistant' | 'settings' | 'logs'>('assistant');
  const [config, setConfig] = useState<AiConfigPayload | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [featureKey, setFeatureKey] = useState('natural_qa');
  const [providerKey, setProviderKey] = useState('');
  const [modelOverride, setModelOverride] = useState('');
  const [prompt, setPrompt] = useState('');
  const [buildSchedule, setBuildSchedule] = useState(true);
  const [attachments, setAttachments] = useState<PendingAttachment[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [asking, setAsking] = useState(false);
  const [results, setResults] = useState<ChatResult[]>([]);

  // Settings form drafts keyed by providerKey
  const [keyDrafts, setKeyDrafts] = useState<Record<string, string>>({});
  const [testingKey, setTestingKey] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  const isAdmin = userRole === 'admin';

  const copy = useMemo(() => {
    const dict = {
      ru: {
        title: 'AI-ассистент и AI Gateway',
        subtitle: 'Интеллектуальный анализ проектов, смет, сроков, материалов и нормативов с единым шлюзом провайдеров',
        tabAssistant: 'Ассистент и анализ',
        tabSettings: 'Настройки AI Gateway',
        tabLogs: 'История и расходы',
        advisory: 'Результаты ИИ носят рекомендательный характер и не изменяют сроки, сметы или бюджет автоматически без подтверждения специалиста.',
        promptPlaceholder: 'Задайте вопрос по объекту, срокам, смете, материалам или нормам ШНК...',
        send: 'Выполнить запрос',
        sending: 'Анализ...',
        verifiedTitle: 'Проверенные показатели системы',
        provider: 'Провайдер',
        model: 'Модель',
        dataScopeFull: 'Переданы проектные данные',
        dataScopeSanitized: 'Обезличенный режим (без финансов и названий)',
        adminOnly: 'Изменение провайдеров, API-ключей и переключателей функций доступно только администратору.',
        builtInKey: 'Управляется автоматически через секреты сервера (GEMINI_API_KEY)',
        envKey: 'Используется переменная окружения сервера',
        vaultKey: 'Ключ зашифрован на сервере (AES-256-GCM)',
        noKey: 'Ключ не настроен',
        saveProvider: 'Сохранить',
        testConn: 'Проверить',
        setDefault: 'По умолчанию',
        isDefault: 'Основной',
        allowExt: 'Разрешить передачу данных проектов',
        featuresTitle: 'Управление AI-функциями и выбор моделей',
        reqs: 'Всего запросов',
        tokens: 'Потребление токенов',
        cost: 'Расчётная стоимость',
        latency: 'Средняя задержка',
        attachBtn: 'Прикрепить файл',
        attachHint: 'JPG, PNG, PDF, Word (.docx), Excel (.xlsx, .xls, .csv) — до 3 файлов по 8 МБ',
        dropHere: 'Отпустите файлы для анализа',
        buildScheduleLabel: 'Построить график и диаграмму',
        defaultFilePrompt: 'Анализ прикреплённых файлов и построение графика',
      },
      uz: {
        title: 'AI-yordamchi va AI Gateway',
        subtitle: 'Loyihalar, smeta, muddatlar, materiallar va SHNQ me’yorlari tahlili',
        tabAssistant: 'Yordamchi va tahlil',
        tabSettings: 'AI Gateway sozlamalari',
        tabLogs: 'Tarix va xarajatlar',
        advisory: 'AI natijalari tavsiyaviy xarakterga ega va mutaxassis tasdig‘isiz ma’lumotlarni o‘zgartirmaydi.',
        promptPlaceholder: 'Loyiha, smeta, muddat yoki SHNQ me’yorlari bo‘yicha savol bering...',
        send: 'Yuborish',
        sending: 'Tahlil...',
        verifiedTitle: 'Tizimning tekshirilgan ko‘rsatkichlari',
        provider: 'Provayder',
        model: 'Model',
        dataScopeFull: 'Loyiha ma’lumotlari yuborildi',
        dataScopeSanitized: 'Himoyalangan rejim',
        adminOnly: 'Provayder va kalitlarni faqat administrator o‘zgartirishi mumkin.',
        builtInKey: 'Server sirlari orqali avtomatik boshqariladi (GEMINI_API_KEY)',
        envKey: 'Server muhit o‘zgaruvchisi ishlatilmoqda',
        vaultKey: 'Kalit serverda shifrlangan (AES-256-GCM)',
        noKey: 'Kalit sozlanmagan',
        saveProvider: 'Saqlash',
        testConn: 'Tekshirish',
        setDefault: 'Asosiy qilish',
        isDefault: 'Asosiy',
        allowExt: 'Loyiha ma’lumotlarini uzatishga ruxsat',
        featuresTitle: 'AI funksiyalari va model tanlash',
        reqs: 'Jami so‘rovlar',
        tokens: 'Tokenlar sarfi',
        cost: 'Taxminiy xarajat',
        latency: 'O‘rtacha vaqt',
        attachBtn: 'Fayl biriktirish',
        attachHint: 'JPG, PNG, PDF, Word (.docx), Excel (.xlsx, .xls, .csv) — 3 tagacha, har biri 8 MB',
        dropHere: 'Tahlil uchun fayllarni bu yerga tashlang',
        buildScheduleLabel: 'Jadval va diagramma tuzish',
        defaultFilePrompt: 'Biriktirilgan fayllarni tahlil qilish va jadval tuzish',
      },
      en: {
        title: 'AI Assistant & AI Gateway',
        subtitle: 'Multi-provider intelligence for schedules, BOQ variances, materials, crews, and Uzbekistan norms',
        tabAssistant: 'Assistant & Analysis',
        tabSettings: 'AI Gateway Settings',
        tabLogs: 'Usage & History',
        advisory: 'AI outputs are advisory recommendations only and never modify schedules, estimates, or budgets automatically.',
        promptPlaceholder: 'Ask about projects, schedule risks, BOQ costs, materials, or SHNK standards...',
        send: 'Run Analysis',
        sending: 'Analyzing...',
        verifiedTitle: 'Verified System Metrics',
        provider: 'Provider',
        model: 'Model',
        dataScopeFull: 'Full project context sent',
        dataScopeSanitized: 'Sanitized mode (financials withheld)',
        adminOnly: 'Only administrators can modify providers, API keys, and feature toggles.',
        builtInKey: 'Managed automatically via server secret (GEMINI_API_KEY)',
        envKey: 'Using server environment variable',
        vaultKey: 'Key encrypted at rest on server (AES-256-GCM)',
        noKey: 'No API key configured',
        saveProvider: 'Save',
        testConn: 'Test Connection',
        setDefault: 'Set Default',
        isDefault: 'Default',
        allowExt: 'Allow sharing project data',
        featuresTitle: 'AI Feature Toggles & Model Routing',
        reqs: 'Total Requests',
        tokens: 'Token Usage',
        cost: 'Estimated Cost',
        latency: 'Avg Latency',
        attachBtn: 'Attach File',
        attachHint: 'JPG, PNG, PDF, Word (.docx), Excel (.xlsx, .xls, .csv) — up to 3 files, 8 MB each',
        dropHere: 'Drop files here to analyze',
        buildScheduleLabel: 'Build schedule & chart',
        defaultFilePrompt: 'Analyze attached files and build schedule',
      },
      tr: {
        title: 'AI Asistan ve AI Gateway',
        subtitle: 'Takvim, bütçe, malzeme, ekipler ve Özbekistan standartları için çok sağlayıcılı analiz',
        tabAssistant: 'Asistan ve Analiz',
        tabSettings: 'AI Gateway Ayarları',
        tabLogs: 'Geçmiş ve Maliyet',
        advisory: 'AI çıktıları yalnızca tavsiye niteliğindedir; onay olmadan takvim, keşif veya bütçeyi değiştirmez.',
        promptPlaceholder: 'Proje, takvim, bütçe, malzeme veya SHNK standartları hakkında soru sorun...',
        send: 'Analiz Çalıştır',
        sending: 'Analiz ediliyor...',
        verifiedTitle: 'Doğrulanmış Sistem Verileri',
        provider: 'Sağlayıcı',
        model: 'Model',
        dataScopeFull: 'Tam proje bağlamı gönderildi',
        dataScopeSanitized: 'Anonim mod (finansal veriler gizli)',
        adminOnly: 'Sağlayıcı, anahtar ve özellik ayarlarını yalnızca yönetici değiştirebilir.',
        builtInKey: 'Sunucu sırrı üzerinden otomatik yönetilir (GEMINI_API_KEY)',
        envKey: 'Sunucu ortam değişkeni kullanılıyor',
        vaultKey: 'Anahtar sunucuda şifreli (AES-256-GCM)',
        noKey: 'API anahtarı ayarlanmadı',
        saveProvider: 'Kaydet',
        testConn: 'Bağlantıyı Test Et',
        setDefault: 'Varsayılan Yap',
        isDefault: 'Varsayılan',
        allowExt: 'Proje verisi paylaşımına izin ver',
        featuresTitle: 'AI Özellik Anahtarları ve Model Yönlendirme',
        reqs: 'Toplam İstek',
        tokens: 'Token Kullanımı',
        cost: 'Tahmini Maliyet',
        latency: 'Ortalama Gecikme',
        attachBtn: 'Dosya Ekle',
        attachHint: 'JPG, PNG, PDF, Word (.docx), Excel (.xlsx, .xls, .csv) — en fazla 3 dosya, 8 MB',
        dropHere: 'Analiz için dosyaları buraya bırakın',
        buildScheduleLabel: 'İş programı ve grafik oluştur',
        defaultFilePrompt: 'Ekli dosyaları analiz et ve iş programı oluştur',
      },
    };
    return dict[lang];
  }, [lang]);

  const loadConfig = useCallback(async () => {
    setLoadingConfig(true);
    setError('');
    try {
      const res = await authFetch('/api/ai/config');
      if (!res.ok) {
        const body = await res.json().catch(() => ({ error: 'Failed to load AI config' }));
        throw new Error(body.error || 'Failed to load AI config');
      }
      const json = (await res.json()) as AiConfigPayload;
      setConfig(json);
      const def = json.providers.find((p) => p.isDefault && p.isEnabled) ?? json.providers.find((p) => p.isEnabled);
      if (def) {
        setProviderKey((prev) => prev || def.providerKey);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setLoadingConfig(false);
    }
  }, []);

  useEffect(() => {
    void loadConfig();
  }, [loadConfig]);

  const enabledProviders = useMemo(
    () => (config?.providers ?? []).filter((p) => p.isEnabled),
    [config],
  );

  const activeProviderObj = useMemo(
    () => enabledProviders.find((p) => p.providerKey === providerKey) ?? enabledProviders[0] ?? null,
    [enabledProviders, providerKey],
  );

  async function handleIncomingFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setError('');
    const next: PendingAttachment[] = [];
    const remainingSlots = MAX_CLIENT_FILES - attachments.length;
    if (remainingSlots <= 0) {
      setError(`Можно прикрепить не более ${MAX_CLIENT_FILES} файлов за один запрос.`);
      return;
    }

    for (const file of Array.from(fileList).slice(0, remainingSlots)) {
      if (file.name.toLowerCase().endsWith('.doc')) {
        setError(`Формат .doc не поддерживается ("${file.name}"). Сохраните файл как .docx или .pdf.`);
        continue;
      }
      const kind = classifyFileKind(file.name, file.type);
      if (!kind) {
        setError(`Неподдерживаемый формат "${file.name}". Разрешены: JPG, PNG, PDF, DOCX, XLSX, XLS, CSV.`);
        continue;
      }
      if (file.size > MAX_CLIENT_FILE_BYTES) {
        setError(`Файл "${file.name}" превышает 8 МБ.`);
        continue;
      }
      try {
        const { base64, dataUrl } = await readFileAsBase64(file);
        next.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          kind,
          dataBase64: base64,
          previewUrl: kind === 'image' ? dataUrl : undefined,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Ошибка чтения файла');
      }
    }

    if (next.length > 0) {
      setAttachments((prev) => [...prev, ...next]);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  async function runAsk(customPrompt?: string, customFeature?: string) {
    const rawQ = (customPrompt ?? prompt).trim();
    const fk = customFeature ?? featureKey;
    const filesToSend = customPrompt ? [] : attachments;
    if (!rawQ && filesToSend.length === 0) return;
    setAsking(true);
    setError('');
    setNotice('');
    try {
      const res = await authFetch('/api/ai/ask', {
        method: 'POST',
        body: JSON.stringify({
          featureKey: fk,
          prompt: rawQ,
          projectId: selectedProjectId,
          providerKey: activeProviderObj?.providerKey,
          model: modelOverride || undefined,
          language: lang,
          buildSchedule: buildSchedule || filesToSend.length > 0,
          attachments: filesToSend.map((f) => ({
            name: f.name,
            mimeType: f.mimeType,
            dataBase64: f.dataBase64,
          })),
        }),
      });
      const json = await res.json().catch(() => ({ error: 'Request failed' }));
      if (!res.ok) {
        throw new Error(json.error || 'AI request failed');
      }
      setResults((prev) => [
        {
          prompt: rawQ || copy.defaultFilePrompt,
          answer: json.answer,
          providerName: json.providerName,
          model: json.model,
          inputTokens: json.inputTokens,
          outputTokens: json.outputTokens,
          estimatedCostUsd: json.estimatedCostUsd,
          latencyMs: json.latencyMs,
          verifiedMetrics: json.verifiedMetrics,
          featureKey: fk,
          attachments: json.attachments ?? [],
          proposedSchedule: json.proposedSchedule ?? null,
          proposedChart: json.proposedChart ?? null,
        },
        ...prev,
      ]);
      if (!customPrompt) {
        setPrompt('');
        setAttachments([]);
      }
      void loadConfig();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI error');
    } finally {
      setAsking(false);
    }
  }

  async function updateProvider(p: AiProviderInfo, patch: Record<string, unknown>) {
    setSavingKey(p.providerKey);
    setError('');
    setNotice('');
    try {
      const res = await authFetch(`/api/ai/providers/${p.providerKey}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      const json = await res.json().catch(() => ({ error: 'Update failed' }));
      if (!res.ok) throw new Error(json.error || 'Update failed');
      setKeyDrafts((prev) => ({ ...prev, [p.providerKey]: '' }));
      setNotice(`${p.displayName} — updated`);
      await loadConfig();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setSavingKey(null);
    }
  }

  async function removeStoredKey(p: AiProviderInfo) {
    setSavingKey(p.providerKey);
    setError('');
    try {
      const res = await authFetch(`/api/ai/providers/${p.providerKey}/key`, {
        method: 'DELETE',
      });
      const json = await res.json().catch(() => ({ error: 'Failed' }));
      if (!res.ok) throw new Error(json.error || 'Failed');
      await loadConfig();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    } finally {
      setSavingKey(null);
    }
  }

  async function testConnection(key: string) {
    setTestingKey(key);
    setError('');
    setNotice('');
    try {
      const res = await authFetch(`/api/ai/test/${key}`, { method: 'POST' });
      const json = await res.json().catch(() => ({ error: 'Connection failed' }));
      if (!res.ok || !json.ok) {
        throw new Error(json.error || 'Connection failed');
      }
      setNotice(`${key}: OK · ${json.model} · ${json.latencyMs} ms`);
      void loadConfig();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connection failed');
    } finally {
      setTestingKey(null);
    }
  }

  async function updateFeature(key: string, patch: Record<string, unknown>) {
    setError('');
    try {
      const res = await authFetch(`/api/ai/features/${key}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      const json = await res.json().catch(() => ({ error: 'Update failed' }));
      if (!res.ok) throw new Error(json.error || 'Update failed');
      await loadConfig();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    }
  }

  const chartData = useMemo(() => {
    const byProvider = new Map<string, number>();
    for (const l of config?.logs ?? []) {
      byProvider.set(
        l.providerKey,
        (byProvider.get(l.providerKey) ?? 0) + l.inputTokens + l.outputTokens,
      );
    }
    return Array.from(byProvider.entries()).map(([name, tokens]) => ({ name, tokens }));
  }, [config]);

  const currentProjectLabel = selectedProjectId
    ? projects.find((p) => p.id === selectedProjectId)?.name ?? ''
    : '';

  return (
    <div className="space-y-6">
      <SectionHeader
        title={copy.title}
        subtitle={copy.subtitle}
        action={
          <button
            type="button"
            onClick={() => void loadConfig()}
            className="swiss-btn-secondary px-3 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        }
      />

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl neu-inset w-fit">
        {(['assistant', 'settings', 'logs'] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              tab === k
                ? 'bg-[var(--bg-surface-strong)] text-[var(--ink-primary)] shadow-sm'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {k === 'assistant' ? copy.tabAssistant : k === 'settings' ? copy.tabSettings : copy.tabLogs}
          </button>
        ))}
      </div>

      {error && (
        <div className="neu-surface-sm rounded-xl px-4 py-3 text-xs text-red-700 dark:text-red-400 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="neu-surface-sm rounded-xl px-4 py-3 text-xs text-emerald-700 dark:text-emerald-400">
          {notice}
        </div>
      )}

      {loadingConfig && !config ? (
        <div className="h-56 rounded-2xl neu-inset animate-pulse" />
      ) : tab === 'assistant' ? (
        <div className="space-y-6">
          {/* Advisory Notice */}
          <div className="neu-surface-sm rounded-xl px-5 py-3.5 text-xs text-[var(--ink-secondary)] flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
            <span>{copy.advisory}</span>
          </div>

          {/* Quick Scenario Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {QUICK_FEATURES.map((qf) => {
              const featCfg = config?.features.find((f) => f.featureKey === qf.featureKey);
              const disabled = featCfg ? !featCfg.isEnabled : false;
              return (
                <button
                  key={qf.featureKey}
                  type="button"
                  disabled={asking || disabled}
                  onClick={() => {
                    setFeatureKey(qf.featureKey);
                    void runAsk(qf.prompt[lang], qf.featureKey);
                  }}
                  className="neu-surface-sm rounded-xl p-4 text-left hover:translate-y-[-1px] transition-transform disabled:opacity-45"
                >
                  <div className="text-xs font-semibold text-[var(--ink-primary)]">
                    {qf.label[lang]}
                  </div>
                  <div className="mt-1 text-[11px] text-[var(--ink-muted)] line-clamp-2">
                    {qf.prompt[lang]}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runAsk();
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              void handleIncomingFiles(e.dataTransfer.files);
            }}
            className={`neu-surface rounded-2xl p-5 space-y-4 transition-all ${
              dragActive ? 'ring-2 ring-[var(--accent)]' : ''
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-[var(--ink-muted)]">{copy.provider}:</span>
                  <select
                    value={activeProviderObj?.providerKey ?? ''}
                    onChange={(e) => {
                      setProviderKey(e.target.value);
                      setModelOverride('');
                    }}
                    className="swiss-input rounded-lg px-2.5 py-1.5 text-xs font-medium"
                  >
                    {enabledProviders.map((p) => (
                      <option key={p.providerKey} value={p.providerKey}>
                        {p.displayName}
                      </option>
                    ))}
                  </select>
                </div>
                {activeProviderObj && (
                  <div className="flex items-center gap-2">
                    <span className="text-[var(--ink-muted)]">{copy.model}:</span>
                    <select
                      value={modelOverride || activeProviderObj.defaultModel}
                      onChange={(e) => setModelOverride(e.target.value)}
                      className="swiss-input rounded-lg px-2.5 py-1.5 text-xs font-mono-num"
                    >
                      {activeProviderObj.availableModels.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                {currentProjectLabel && (
                  <span className="text-[var(--ink-muted)] truncate max-w-xs">
                    · {currentProjectLabel}
                  </span>
                )}
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-[var(--ink-secondary)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={buildSchedule}
                  onChange={(e) => setBuildSchedule(e.target.checked)}
                  className="accent-[var(--accent)] w-3.5 h-3.5"
                />
                <span>{copy.buildScheduleLabel}</span>
              </label>
            </div>

            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={dragActive ? copy.dropHere : copy.promptPlaceholder}
              className="swiss-input w-full rounded-xl px-4 py-3 text-sm resize-y"
            />

            {/* Attached Files List */}
            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-2.5">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="neu-surface-sm rounded-xl px-3 py-2 flex items-center gap-2.5 max-w-[260px]"
                  >
                    {att.previewUrl ? (
                      <img
                        src={att.previewUrl}
                        alt={att.name}
                        className="w-8 h-8 rounded-md object-cover shrink-0 border swiss-hairline"
                      />
                    ) : att.kind === 'excel' ? (
                      <FileSpreadsheet className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    ) : att.kind === 'image' ? (
                      <ImageIcon className="w-4 h-4 text-[var(--accent)] shrink-0" />
                    ) : (
                      <FileText className="w-4 h-4 text-[var(--accent)] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[var(--ink-primary)] truncate">
                        {att.name}
                      </div>
                      <div className="text-[10px] font-mono-num text-[var(--ink-muted)] uppercase">
                        {att.kind} · {formatBytes(att.sizeBytes)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAttachments((prev) => prev.filter((x) => x.id !== att.id))}
                      aria-label="Remove file"
                      className="text-[var(--ink-muted)] hover:text-red-600 shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ACCEPTED_FILE_EXTENSIONS}
                  multiple
                  onChange={(e) => void handleIncomingFiles(e.target.files)}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={asking || attachments.length >= MAX_CLIENT_FILES}
                  onClick={() => fileInputRef.current?.click()}
                  className="swiss-btn-secondary px-3.5 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
                >
                  <Paperclip className="w-3.5 h-3.5" />
                  {copy.attachBtn}
                </button>
                <span className="text-[11px] text-[var(--ink-muted)]">
                  {copy.attachHint} · {activeProviderObj?.allowExternalData ? copy.dataScopeFull : copy.dataScopeSanitized}
                </span>
              </div>

              <button
                type="submit"
                disabled={
                  asking ||
                  (!prompt.trim() && attachments.length === 0) ||
                  enabledProviders.length === 0
                }
                className="swiss-btn-primary px-5 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-50 whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                {asking ? copy.sending : copy.send}
              </button>
            </div>
          </form>

          {/* Responses */}
          <div className="space-y-5">
            {results.map((r, idx) => (
              <article key={idx} className="neu-surface rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b swiss-hairline flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="space-y-1 max-w-xl">
                    <div className="font-medium text-[var(--ink-primary)] truncate">
                      {r.prompt}
                    </div>
                    {r.attachments && r.attachments.length > 0 && (
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-mono-num text-[var(--ink-muted)]">
                        {r.attachments.map((att, ai) => (
                          <span key={ai} className="inline-flex items-center gap-1">
                            <Paperclip className="w-3 h-3" />
                            {att.name} ({formatBytes(att.sizeBytes)})
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="font-mono-num text-[var(--ink-muted)] whitespace-nowrap">
                    {r.providerName} · {r.model} · {r.inputTokens + r.outputTokens} tok · {r.latencyMs} ms
                    {r.estimatedCostUsd > 0 ? ` · $${r.estimatedCostUsd.toFixed(5)}` : ''}
                  </div>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-12">
                  <div className="lg:col-span-8 p-6 text-sm leading-relaxed text-[var(--ink-primary)] whitespace-pre-wrap">
                    {r.answer}
                  </div>
                  <div className="lg:col-span-4 p-6 border-t lg:border-t-0 lg:border-l swiss-hairline bg-[var(--bg-surface-strong)] space-y-2.5 text-xs">
                    <div className="font-semibold text-[var(--ink-primary)]">
                      {copy.verifiedTitle}
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--ink-muted)]">План / Бюджет</span>
                      <span className="font-mono-num">{formatMoney(r.verifiedMetrics.totalPlannedBudgetUzs, currency, true)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--ink-muted)]">Факт / Расход</span>
                      <span className="font-mono-num">{formatMoney(r.verifiedMetrics.totalActualSpentUzs, currency, true)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--ink-muted)]">Отклонение</span>
                      <span className="font-mono-num">{r.verifiedMetrics.budgetVariancePct}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--ink-muted)]">Готовность</span>
                      <span className="font-mono-num">{r.verifiedMetrics.avgProgressPct}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--ink-muted)]">Задачи (задержка / крит.)</span>
                      <span className="font-mono-num">{r.verifiedMetrics.delayedTasksCount} / {r.verifiedMetrics.criticalTasksCount}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--ink-muted)]">Дефицит материалов</span>
                      <span className="font-mono-num">{r.verifiedMetrics.shortageMaterialsCount}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--ink-muted)]">Открытые замечания</span>
                      <span className="font-mono-num">{r.verifiedMetrics.openInspectionsCount}</span>
                    </div>
                    <div className="pt-2 border-t swiss-hairline text-[11px] text-[var(--ink-muted)]">
                      {r.verifiedMetrics.dataScopeSent === 'full' ? copy.dataScopeFull : copy.dataScopeSanitized}
                    </div>
                  </div>
                </div>

                {r.proposedSchedule && r.proposedSchedule.length > 0 && (
                  <AiSchedulePreview
                    tasks={r.proposedSchedule}
                    projects={projects}
                    defaultProjectId={selectedProjectId}
                    lang={lang}
                    onImported={onScheduleImported}
                  />
                )}

                {r.proposedChart && r.proposedChart.data.length > 0 && (
                  <AiChartPreview chart={r.proposedChart} />
                )}
              </article>
            ))}
          </div>
        </div>
      ) : tab === 'settings' && config ? (
        <div className="space-y-8">
          {!isAdmin && (
            <div className="neu-surface-sm rounded-xl px-4 py-3 text-xs text-[var(--ink-muted)]">
              {copy.adminOnly}
            </div>
          )}

          {/* Provider Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {config.providers.map((p) => {
              const isGemini = p.providerKey === 'gemini';
              const keyText =
                isGemini
                  ? copy.builtInKey
                  : p.keySource === 'env'
                    ? copy.envKey
                    : p.keySource === 'vault'
                      ? `${copy.vaultKey} (${p.keyMask})`
                      : copy.noKey;

              return (
                <div key={p.providerKey} className="neu-surface rounded-2xl p-6 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-semibold text-[var(--ink-primary)]">
                        {p.displayName}
                      </h3>
                      <div className="mt-1 text-xs font-mono-num text-[var(--ink-muted)]">
                        {p.adapterType} · {p.defaultModel}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {p.isDefault ? (
                        <span className="text-xs font-semibold text-[var(--accent)]">
                          {copy.isDefault}
                        </span>
                      ) : isAdmin && p.isEnabled ? (
                        <button
                          type="button"
                          onClick={() => void updateProvider(p, { isDefault: true })}
                          className="text-xs text-[var(--ink-muted)] hover:text-[var(--ink-primary)] underline"
                        >
                          {copy.setDefault}
                        </button>
                      ) : null}
                      <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          disabled={!isAdmin}
                          checked={p.isEnabled}
                          onChange={(e) => void updateProvider(p, { isEnabled: e.target.checked })}
                          className="accent-[var(--accent)] w-4 h-4"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="text-xs text-[var(--ink-secondary)] flex items-center justify-between gap-2 py-2 border-y swiss-hairline">
                    <span className="inline-flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
                      {keyText}
                    </span>
                    {!isGemini && isAdmin && p.keySource === 'vault' && (
                      <button
                        type="button"
                        onClick={() => void removeStoredKey(p)}
                        aria-label="Remove key"
                        className="text-[var(--ink-muted)] hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <label className="space-y-1">
                      <span className="text-[var(--ink-muted)]">{copy.model}</span>
                      <select
                        disabled={!isAdmin}
                        value={p.defaultModel}
                        onChange={(e) => void updateProvider(p, { defaultModel: e.target.value })}
                        className="swiss-input w-full rounded-lg px-2.5 py-1.5 font-mono-num"
                      >
                        {p.availableModels.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </label>
                    {!isGemini && (
                      <label className="space-y-1">
                        <span className="text-[var(--ink-muted)]">Base URL</span>
                        <input
                          disabled={!isAdmin}
                          defaultValue={p.baseUrl}
                          onBlur={(e) => {
                            if (e.target.value.trim() !== p.baseUrl) {
                              void updateProvider(p, { baseUrl: e.target.value.trim() });
                            }
                          }}
                          placeholder="https://api.openai.com/v1"
                          className="swiss-input w-full rounded-lg px-2.5 py-1.5 font-mono-num"
                        />
                      </label>
                    )}
                  </div>

                  {/* Encrypted write-only API key input for external third-party providers ONLY (never Gemini) */}
                  {!isGemini && isAdmin && (
                    <div className="flex items-center gap-2">
                      <input
                        type="password"
                        autoComplete="new-password"
                        value={keyDrafts[p.providerKey] ?? ''}
                        onChange={(e) =>
                          setKeyDrafts((prev) => ({ ...prev, [p.providerKey]: e.target.value }))
                        }
                        placeholder="sk-..."
                        className="swiss-input flex-1 rounded-lg px-3 py-1.5 text-xs font-mono-num"
                      />
                      <button
                        type="button"
                        disabled={!(keyDrafts[p.providerKey] ?? '').trim() || savingKey === p.providerKey}
                        onClick={() =>
                          void updateProvider(p, { apiKey: keyDrafts[p.providerKey]!.trim() })
                        }
                        className="swiss-btn-primary px-3 py-1.5 rounded-lg text-xs font-medium disabled:opacity-45 whitespace-nowrap"
                      >
                        {copy.saveProvider}
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <label className="inline-flex items-center gap-2 text-xs text-[var(--ink-secondary)] cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={!isAdmin}
                        checked={p.allowExternalData}
                        onChange={(e) =>
                          void updateProvider(p, { allowExternalData: e.target.checked })
                        }
                        className="accent-[var(--accent)] w-4 h-4"
                      />
                      <span>{copy.allowExt}</span>
                    </label>

                    {isAdmin && (
                      <button
                        type="button"
                        disabled={testingKey === p.providerKey}
                        onClick={() => void testConnection(p.providerKey)}
                        className="swiss-btn-secondary px-3 py-1.5 rounded-lg text-xs font-medium disabled:opacity-50 whitespace-nowrap"
                      >
                        {testingKey === p.providerKey ? '...' : copy.testConn}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Per-Feature Toggles & Model Routing */}
          <div className="neu-surface rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b swiss-hairline">
              <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                {copy.featuresTitle}
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[700px]">
                <thead>
                  <tr className="border-b swiss-hairline text-xs font-medium text-[var(--ink-muted)]">
                    <th className="py-3 px-6">Функция</th>
                    <th className="py-3 px-4">{copy.provider}</th>
                    <th className="py-3 px-6 text-right">Активна</th>
                  </tr>
                </thead>
                <tbody className="divide-y swiss-hairline text-xs">
                  {config.features.map((f) => (
                    <tr key={f.featureKey}>
                      <td className="py-3 px-6 font-medium text-[var(--ink-primary)]">
                        {f.labelRu}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          disabled={!isAdmin}
                          value={f.preferredProviderKey ?? ''}
                          onChange={(e) =>
                            void updateFeature(f.featureKey, {
                              preferredProviderKey: e.target.value || null,
                            })
                          }
                          className="swiss-input rounded-lg px-2.5 py-1 text-xs"
                        >
                          <option value="">{copy.isDefault}</option>
                          {config.providers.map((p) => (
                            <option key={p.providerKey} value={p.providerKey}>
                              {p.displayName}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-6 text-right">
                        <input
                          type="checkbox"
                          disabled={!isAdmin}
                          checked={f.isEnabled}
                          onChange={(e) =>
                            void updateFeature(f.featureKey, { isEnabled: e.target.checked })
                          }
                          className="accent-[var(--accent)] w-4 h-4"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : config ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <StatTile label={copy.reqs} value={String(config.summary.totalRequests)} />
            <StatTile
              label={copy.tokens}
              value={formatNumber(config.summary.totalInputTokens + config.summary.totalOutputTokens)}
              meta={`in ${formatNumber(config.summary.totalInputTokens)} · out ${formatNumber(config.summary.totalOutputTokens)}`}
            />
            <StatTile label={copy.cost} value={`$${config.summary.totalCostUsd.toFixed(5)}`} />
            <StatTile label={copy.latency} value={`${config.summary.avgLatencyMs} ms`} />
          </div>

          {chartData.length > 0 && (
            <div className="neu-surface rounded-2xl p-6">
              <h3 className="text-sm font-semibold text-[var(--ink-primary)] mb-4">
                {copy.tokens}
              </h3>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid stroke="var(--line-hair)" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: 'var(--ink-muted)', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                      axisLine={{ stroke: 'var(--line-hair)' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: 'var(--ink-muted)', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--bg-surface-strong)',
                        border: '1px solid var(--line-hair)',
                        borderRadius: 10,
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="tokens" fill="var(--accent)" radius={[4, 4, 0, 0]} barSize={32} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className="neu-surface rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[840px]">
                <thead>
                  <tr className="border-b swiss-hairline text-xs font-medium text-[var(--ink-muted)]">
                    <th className="py-3 px-5">Время</th>
                    <th className="py-3 px-3">{copy.provider} / {copy.model}</th>
                    <th className="py-3 px-3">Запрос</th>
                    <th className="py-3 px-3 text-right">Токены</th>
                    <th className="py-3 px-3 text-right">USD</th>
                    <th className="py-3 px-5 text-right">Статус</th>
                  </tr>
                </thead>
                <tbody className="divide-y swiss-hairline text-xs">
                  {config.logs.map((l) => (
                    <tr key={l.id}>
                      <td className="py-3 px-5 font-mono-num text-[var(--ink-muted)] whitespace-nowrap">
                        {formatDateTime(l.createdAt)}
                      </td>
                      <td className="py-3 px-3 font-mono-num whitespace-nowrap">
                        {l.providerKey} · {l.model}
                      </td>
                      <td className="py-3 px-3 max-w-xs truncate text-[var(--ink-secondary)]">
                        {l.promptPreview || l.errorMessage}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num">
                        {l.inputTokens + l.outputTokens}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num">
                        ${l.estimatedCostUsd.toFixed(5)}
                      </td>
                      <td
                        className={`py-3 px-5 text-right font-medium whitespace-nowrap ${
                          l.status === 'success'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-red-700 dark:text-red-400'
                        }`}
                      >
                        {l.status === 'success' ? `${l.latencyMs} ms` : l.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
