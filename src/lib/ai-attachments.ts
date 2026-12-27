import path from 'path';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import type { GatewayAttachment } from './ai-gateway.ts';

export const MAX_ATTACHMENTS = 3;
export const MAX_ATTACHMENT_BYTES = 8 * 1024 * 1024; // 8 MB per file
const MAX_EXTRACTED_CHARS = 38000;

export type AttachmentKind = 'image' | 'pdf' | 'word' | 'excel';

export interface IncomingAttachment {
  name: string;
  mimeType: string;
  dataBase64: string;
}

export interface ProcessedAttachmentsResult {
  multimodalParts: GatewayAttachment[];
  extractedTextBlocks: string[];
  metadata: {
    name: string;
    mimeType: string;
    sizeBytes: number;
    kind: AttachmentKind;
  }[];
  hasPdf: boolean;
}

const ALLOWED_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.pdf',
  '.docx',
  '.xlsx',
  '.xls',
  '.csv',
]);

function sanitizeFilename(raw: string): string {
  const base = path.basename(String(raw || 'file')).replace(/[\u0000-\u001f\u007f<>:"/\\|?*]+/g, '_').trim();
  if (!base) return 'file';
  return base.slice(0, 140);
}

function detectMimeAndKind(name: string, declaredMime: string): { mimeType: string; kind: AttachmentKind } | null {
  const ext = path.extname(name).toLowerCase();
  const mime = (declaredMime || '').toLowerCase().trim();

  if (ext === '.doc') {
    throw new Error(`Файл "${name}" имеет устаревший формат .doc. Сохраните его как .docx или .pdf.`);
  }
  if (ext && !ALLOWED_EXTENSIONS.has(ext)) {
    return null;
  }

  if (ext === '.jpg' || ext === '.jpeg' || mime === 'image/jpeg' || mime === 'image/jpg') {
    return { mimeType: 'image/jpeg', kind: 'image' };
  }
  if (ext === '.png' || mime === 'image/png') {
    return { mimeType: 'image/png', kind: 'image' };
  }
  if (ext === '.pdf' || mime === 'application/pdf') {
    return { mimeType: 'application/pdf', kind: 'pdf' };
  }
  if (
    ext === '.docx' ||
    mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return {
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      kind: 'word',
    };
  }
  if (
    ext === '.xlsx' ||
    ext === '.xls' ||
    ext === '.csv' ||
    mime === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
    mime === 'application/vnd.ms-excel' ||
    mime === 'text/csv'
  ) {
    return {
      mimeType:
        ext === '.csv'
          ? 'text/csv'
          : ext === '.xls'
            ? 'application/vnd.ms-excel'
            : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      kind: 'excel',
    };
  }
  return null;
}

function hasValidMagicBytes(buf: Buffer, kind: AttachmentKind, ext: string, mimeType: string): boolean {
  if (buf.length < 4) return false;
  if (kind === 'image') {
    if (mimeType === 'image/jpeg') {
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    }
    if (mimeType === 'image/png') {
      return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    }
  }
  if (kind === 'pdf') {
    return buf.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  if (kind === 'word') {
    // DOCX is a ZIP container (PK\x03\x04)
    return buf[0] === 0x50 && buf[1] === 0x4b && (buf[2] === 0x03 || buf[2] === 0x05 || buf[2] === 0x07);
  }
  if (kind === 'excel') {
    if (ext === '.csv' || mimeType === 'text/csv') {
      // Ensure non-binary UTF-8-ish text (reject NUL bytes)
      return !buf.subarray(0, Math.min(buf.length, 512)).includes(0x00);
    }
    const isZip = buf[0] === 0x50 && buf[1] === 0x4b; // .xlsx
    const isOle = buf[0] === 0xd0 && buf[1] === 0xcf && buf[2] === 0x11 && buf[3] === 0xe0; // .xls
    return isZip || isOle;
  }
  return false;
}

function stripDataUrlPrefix(input: string): string {
  const trimmed = input.trim();
  const commaIdx = trimmed.indexOf(',');
  if (trimmed.startsWith('data:') && commaIdx !== -1) {
    return trimmed.slice(commaIdx + 1).replace(/\s+/g, '');
  }
  return trimmed.replace(/\s+/g, '');
}

export async function processAiAttachments(
  incoming: IncomingAttachment[],
): Promise<ProcessedAttachmentsResult> {
  if (incoming.length > MAX_ATTACHMENTS) {
    throw new Error(`Можно прикрепить не более ${MAX_ATTACHMENTS} файлов за один запрос.`);
  }

  const multimodalParts: GatewayAttachment[] = [];
  const extractedTextBlocks: string[] = [];
  const metadata: ProcessedAttachmentsResult['metadata'] = [];
  let hasPdf = false;
  let remainingChars = MAX_EXTRACTED_CHARS;

  for (const item of incoming) {
    const safeName = sanitizeFilename(item.name);
    const ext = path.extname(safeName).toLowerCase();
    const detected = detectMimeAndKind(safeName, item.mimeType);
    if (!detected) {
      throw new Error(`Неподдерживаемый формат файла "${safeName}". Разрешены: JPG, PNG, PDF, DOCX, XLSX, XLS, CSV.`);
    }

    const cleanB64 = stripDataUrlPrefix(item.dataBase64);
    const buffer = Buffer.from(cleanB64, 'base64');
    if (buffer.length === 0) {
      throw new Error(`Файл "${safeName}" пуст или повреждён.`);
    }
    if (buffer.length > MAX_ATTACHMENT_BYTES) {
      throw new Error(`Файл "${safeName}" превышает лимит 8 МБ.`);
    }
    if (!hasValidMagicBytes(buffer, detected.kind, ext, detected.mimeType)) {
      throw new Error(`Содержимое файла "${safeName}" не соответствует его формату (${detected.kind.toUpperCase()}).`);
    }

    metadata.push({
      name: safeName,
      mimeType: detected.mimeType,
      sizeBytes: buffer.length,
      kind: detected.kind,
    });

    if (detected.kind === 'image') {
      multimodalParts.push({
        type: 'image',
        mimeType: detected.mimeType,
        dataBase64: buffer.toString('base64'),
        name: safeName,
      });
    } else if (detected.kind === 'pdf') {
      hasPdf = true;
      multimodalParts.push({
        type: 'document',
        mimeType: 'application/pdf',
        dataBase64: buffer.toString('base64'),
        name: safeName,
      });
    } else if (detected.kind === 'word') {
      const result = await mammoth.extractRawText({ buffer });
      const text = (result.value || '').trim();
      if (!text) {
        extractedTextBlocks.push(`[DOCX: ${safeName}]\n(Документ не содержит извлекаемого текста)`);
      } else {
        const sliced = text.slice(0, Math.max(0, remainingChars));
        remainingChars -= sliced.length;
        extractedTextBlocks.push(
          `[WORD DOCUMENT: ${safeName}${text.length > sliced.length ? ' (truncated)' : ''}]\n${sliced}`,
        );
      }
    } else if (detected.kind === 'excel') {
      if (ext === '.csv' || detected.mimeType === 'text/csv') {
        const csvText = buffer.toString('utf8').trim();
        const sliced = csvText.slice(0, Math.max(0, remainingChars));
        remainingChars -= sliced.length;
        extractedTextBlocks.push(
          `[CSV TABLE: ${safeName}${csvText.length > sliced.length ? ' (truncated)' : ''}]\n${sliced}`,
        );
      } else {
        const workbook = XLSX.read(buffer, {
          type: 'buffer',
          cellDates: true,
          sheetRows: 250,
        });
        const sheetNames = workbook.SheetNames.slice(0, 5);
        const sheetParts: string[] = [];
        for (const sName of sheetNames) {
          const ws = workbook.Sheets[sName];
          if (!ws) continue;
          const csv = XLSX.utils.sheet_to_csv(ws, { blankrows: false }).trim();
          if (csv) {
            sheetParts.push(`--- Лист: ${sName} ---\n${csv}`);
          }
        }
        const combined = sheetParts.join('\n\n').trim();
        if (!combined) {
          extractedTextBlocks.push(`[EXCEL: ${safeName}]\n(Таблица пуста)`);
        } else {
          const sliced = combined.slice(0, Math.max(0, remainingChars));
          remainingChars -= sliced.length;
          extractedTextBlocks.push(
            `[EXCEL WORKBOOK: ${safeName}${combined.length > sliced.length ? ' (truncated)' : ''}]\n${sliced}`,
          );
        }
      }
    }
  }

  return {
    multimodalParts,
    extractedTextBlocks,
    metadata,
    hasPdf,
  };
}
