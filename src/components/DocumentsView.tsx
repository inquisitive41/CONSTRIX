import React, { useMemo, useState } from 'react';
import { Download, Plus } from 'lucide-react';
import type { TranslationPack } from '../i18n';
import { downloadTextCard } from '../lib/export';
import { formatShortDate, statusColorClass } from '../lib/format';
import type { DocumentItem, Project, RegulationItem } from '../types';
import { SystemDocsPortal } from './SystemDocsPortal';
import {
  ConfirmDeleteButton,
  EmptyState,
  Field,
  Modal,
  SectionHeader,
} from './UiPrimitives';

export function DocumentsView({
  projects,
  documents,
  regulations,
  selectedProjectId,
  t,
  onSaveDoc,
  onDeleteDoc,
  onSaveReg,
  onDeleteReg,
}: {
  projects: Project[];
  documents: DocumentItem[];
  regulations: RegulationItem[];
  selectedProjectId: number | null;
  t: TranslationPack;
  onSaveDoc: (payload: Partial<DocumentItem>, id?: number) => Promise<void>;
  onDeleteDoc: (id: number) => Promise<void>;
  onSaveReg: (payload: Partial<RegulationItem>) => Promise<void>;
  onDeleteReg: (id: number) => Promise<void>;
}) {
  const [tab, setTab] = useState<'docs' | 'regs' | 'system'>('docs');
  const [docModal, setDocModal] = useState(false);
  const [regModal, setRegModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const [docForm, setDocForm] = useState({
    projectId: selectedProjectId ?? projects[0]?.id ?? null,
    code: '',
    title: '',
    docType: 'drawing' as DocumentItem['docType'],
    version: '1.0',
    authorName: '',
    fileFormat: 'PDF',
    fileSizeLabel: '2.4 MB',
    status: 'approved' as DocumentItem['status'],
    summary: '',
    documentDate: new Date().toISOString().slice(0, 10),
  });

  const [regForm, setRegForm] = useState({
    code: '',
    title: '',
    authority: 'Министерство строительства и ЖКХ РУз',
    editionYear: '2025',
    jurisdiction: 'Республика Узбекистан',
    category: 'Строительные нормы',
    applicabilityStatus: 'reference' as RegulationItem['applicabilityStatus'],
    notes: '',
  });

  const scopedDocs = useMemo(
    () =>
      selectedProjectId
        ? documents.filter((d) => d.projectId === selectedProjectId)
        : documents,
    [documents, selectedProjectId],
  );

  async function submitDoc(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveDoc(docForm);
      setDocModal(false);
    } finally {
      setSaving(false);
    }
  }

  async function submitReg(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveReg(regForm);
      setRegModal(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title={t.documents.title}
        subtitle={t.documents.subtitle}
        action={
          tab === 'docs' ? (
            <button
              type="button"
              onClick={() => {
                setDocForm({
                  ...docForm,
                  projectId: selectedProjectId ?? projects[0]?.id ?? null,
                  code: `DOC-${String(documents.length + 1).padStart(3, '0')}`,
                });
                setDocModal(true);
              }}
              className="swiss-btn-primary px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              {t.documents.newDoc}
            </button>
          ) : tab === 'regs' ? (
            <button
              type="button"
              onClick={() => setRegModal(true)}
              className="swiss-btn-primary px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              {t.documents.newReg}
            </button>
          ) : undefined
        }
      />

      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl neu-inset w-fit no-print">
        <button
          type="button"
          onClick={() => setTab('docs')}
          className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
            tab === 'docs'
              ? 'bg-[var(--bg-surface-strong)] text-[var(--ink-primary)] shadow-sm'
              : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
          }`}
        >
          {t.documents.tabDocs} ({scopedDocs.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('regs')}
          className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
            tab === 'regs'
              ? 'bg-[var(--bg-surface-strong)] text-[var(--ink-primary)] shadow-sm'
              : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
          }`}
        >
          {t.documents.tabRegs} ({regulations.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('system')}
          className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
            tab === 'system'
              ? 'bg-[var(--bg-surface-strong)] text-[var(--ink-primary)] shadow-sm'
              : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
          }`}
        >
          Документация системы (9)
        </button>
      </div>

      {tab === 'docs' ? (
        scopedDocs.length === 0 ? (
          <EmptyState message={t.noData} />
        ) : (
          <div className="neu-surface rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[860px]">
                <thead>
                  <tr className="border-b swiss-hairline text-xs font-medium text-[var(--ink-muted)]">
                    <th className="py-3 px-5">{t.projects.code}</th>
                    <th className="py-3 px-3">{t.projects.name}</th>
                    <th className="py-3 px-3">{t.documents.docType}</th>
                    <th className="py-3 px-3">{t.documents.version}</th>
                    <th className="py-3 px-3">{t.documents.format}</th>
                    <th className="py-3 px-3">{t.documents.date}</th>
                    <th className="py-3 px-3">Статус</th>
                    <th className="py-3 px-5 text-right no-print">{t.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y swiss-hairline text-xs">
                  {scopedDocs.map((doc) => (
                    <tr key={doc.id} className="hover:bg-black/[0.025] dark:hover:bg-white/[0.025]">
                      <td className="py-3.5 px-5 font-mono-num text-[var(--ink-muted)] whitespace-nowrap">
                        {doc.code}
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="font-medium text-sm text-[var(--ink-primary)]">{doc.title}</div>
                        <div className="text-[11px] text-[var(--ink-muted)]">
                          {doc.authorName} {doc.summary ? `· ${doc.summary}` : ''}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">{t.status[doc.docType]}</td>
                      <td className="py-3.5 px-3 font-mono-num">v{doc.version}</td>
                      <td className="py-3.5 px-3 font-mono-num whitespace-nowrap">
                        {doc.fileFormat} · {doc.fileSizeLabel}
                      </td>
                      <td className="py-3.5 px-3 font-mono-num whitespace-nowrap">
                        {formatShortDate(doc.documentDate)}
                      </td>
                      <td className={`py-3.5 px-3 font-medium whitespace-nowrap ${statusColorClass(doc.status)}`}>
                        {t.status[doc.status]}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap no-print">
                        <button
                          type="button"
                          onClick={() =>
                            downloadTextCard(`${doc.code}_v${doc.version}.txt`, [
                              `CONSTRIX — ${doc.code}`,
                              `Title: ${doc.title}`,
                              `Type: ${doc.docType}`,
                              `Version: ${doc.version}`,
                              `Author: ${doc.authorName}`,
                              `Date: ${doc.documentDate}`,
                              `Status: ${doc.status}`,
                              `Summary: ${doc.summary}`,
                            ])
                          }
                          className="text-xs font-medium px-2 py-1 text-[var(--accent)] hover:underline inline-flex items-center gap-1"
                        >
                          <Download className="w-3 h-3" />
                          {t.documents.downloadCard}
                        </button>
                        <ConfirmDeleteButton
                          onConfirm={() => onDeleteDoc(doc.id)}
                          label={t.delete}
                          confirmLabel={t.confirmDelete}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : tab === 'regs' ? (
        <div className="space-y-5">
          <div className="neu-surface-sm rounded-xl px-5 py-4 text-xs text-[var(--ink-secondary)] leading-relaxed">
            {t.documents.disclaimer}
          </div>
          <div className="neu-surface rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[900px]">
                <thead>
                  <tr className="border-b swiss-hairline text-xs font-medium text-[var(--ink-muted)]">
                    <th className="py-3 px-5">{t.projects.code}</th>
                    <th className="py-3 px-3">{t.projects.name}</th>
                    <th className="py-3 px-3">{t.documents.authority}</th>
                    <th className="py-3 px-3">{t.documents.edition}</th>
                    <th className="py-3 px-3">{t.documents.applicability}</th>
                    <th className="py-3 px-5 text-right no-print">{t.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y swiss-hairline text-xs">
                  {regulations.map((reg) => (
                    <tr key={reg.id} className="hover:bg-black/[0.025] dark:hover:bg-white/[0.025]">
                      <td className="py-4 px-5 font-mono-num font-semibold text-[var(--ink-primary)] whitespace-nowrap">
                        {reg.code}
                      </td>
                      <td className="py-4 px-3 max-w-md">
                        <div className="font-medium text-sm text-[var(--ink-primary)]">{reg.title}</div>
                        <div className="text-[11px] text-[var(--ink-muted)] mt-1">{reg.notes}</div>
                      </td>
                      <td className="py-4 px-3 text-[var(--ink-secondary)]">{reg.authority}</td>
                      <td className="py-4 px-3 font-mono-num whitespace-nowrap">{reg.editionYear}</td>
                      <td className={`py-4 px-3 font-medium whitespace-nowrap ${statusColorClass(reg.applicabilityStatus)}`}>
                        {t.status[reg.applicabilityStatus]}
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap no-print">
                        <ConfirmDeleteButton
                          onConfirm={() => onDeleteReg(reg.id)}
                          label={t.delete}
                          confirmLabel={t.confirmDelete}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <SystemDocsPortal />
      )}

      {/* Document Modal */}
      <Modal open={docModal} title={t.documents.newDoc} onClose={() => setDocModal(false)} wide>
        <form onSubmit={submitDoc} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label={t.projects.code}>
              <input required className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num" value={docForm.code} onChange={(e) => setDocForm({ ...docForm, code: e.target.value })} />
            </Field>
            <Field label={t.documents.docType}>
              <select className="swiss-input w-full rounded-lg px-3 py-2 text-sm" value={docForm.docType} onChange={(e) => setDocForm({ ...docForm, docType: e.target.value as DocumentItem['docType'] })}>
                <option value="drawing">{t.status.drawing}</option>
                <option value="estimate">{t.status.estimate}</option>
                <option value="act">{t.status.act}</option>
                <option value="contract">{t.status.contract}</option>
                <option value="protocol">{t.status.protocol}</option>
                <option value="permit">{t.status.permit}</option>
              </select>
            </Field>
            <Field label={t.documents.version}>
              <input className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num" value={docForm.version} onChange={(e) => setDocForm({ ...docForm, version: e.target.value })} />
            </Field>
          </div>
          <Field label={t.projects.name}>
            <input required className="swiss-input w-full rounded-lg px-3 py-2 text-sm" value={docForm.title} onChange={(e) => setDocForm({ ...docForm, title: e.target.value })} />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label={t.documents.author}>
              <input className="swiss-input w-full rounded-lg px-3 py-2 text-sm" value={docForm.authorName} onChange={(e) => setDocForm({ ...docForm, authorName: e.target.value })} />
            </Field>
            <Field label={t.documents.format}>
              <input className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num" value={docForm.fileFormat} onChange={(e) => setDocForm({ ...docForm, fileFormat: e.target.value })} />
            </Field>
            <Field label={t.documents.date}>
              <input type="date" required className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num" value={docForm.documentDate} onChange={(e) => setDocForm({ ...docForm, documentDate: e.target.value })} />
            </Field>
          </div>
          <Field label="Краткое описание">
            <textarea rows={2} className="swiss-input w-full rounded-lg px-3 py-2 text-sm" value={docForm.summary} onChange={(e) => setDocForm({ ...docForm, summary: e.target.value })} />
          </Field>
          <div className="pt-3 flex justify-end gap-2.5 border-t swiss-hairline">
            <button type="button" onClick={() => setDocModal(false)} className="swiss-btn-secondary px-4 py-2 rounded-lg text-sm font-medium">{t.cancel}</button>
            <button type="submit" disabled={saving} className="swiss-btn-primary px-5 py-2 rounded-lg text-sm font-medium">{t.save}</button>
          </div>
        </form>
      </Modal>

      {/* Regulation Modal */}
      <Modal open={regModal} title={t.documents.newReg} onClose={() => setRegModal(false)} wide>
        <form onSubmit={submitReg} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label={t.projects.code}>
              <input required className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num" value={regForm.code} onChange={(e) => setRegForm({ ...regForm, code: e.target.value })} />
            </Field>
            <Field label={t.documents.edition}>
              <input required className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num" value={regForm.editionYear} onChange={(e) => setRegForm({ ...regForm, editionYear: e.target.value })} />
            </Field>
          </div>
          <Field label={t.projects.name}>
            <input required className="swiss-input w-full rounded-lg px-3 py-2 text-sm" value={regForm.title} onChange={(e) => setRegForm({ ...regForm, title: e.target.value })} />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label={t.documents.authority}>
              <input required className="swiss-input w-full rounded-lg px-3 py-2 text-sm" value={regForm.authority} onChange={(e) => setRegForm({ ...regForm, authority: e.target.value })} />
            </Field>
            <Field label={t.documents.applicability}>
              <select className="swiss-input w-full rounded-lg px-3 py-2 text-sm" value={regForm.applicabilityStatus} onChange={(e) => setRegForm({ ...regForm, applicabilityStatus: e.target.value as RegulationItem['applicabilityStatus'] })}>
                <option value="mandatory">{t.status.mandatory}</option>
                <option value="reference">{t.status.reference}</option>
                <option value="verify_edition">{t.status.verify_edition}</option>
              </select>
            </Field>
          </div>
          <Field label={t.control.remarks}>
            <textarea rows={2} className="swiss-input w-full rounded-lg px-3 py-2 text-sm" value={regForm.notes} onChange={(e) => setRegForm({ ...regForm, notes: e.target.value })} />
          </Field>
          <div className="pt-3 flex justify-end gap-2.5 border-t swiss-hairline">
            <button type="button" onClick={() => setRegModal(false)} className="swiss-btn-secondary px-4 py-2 rounded-lg text-sm font-medium">{t.cancel}</button>
            <button type="submit" disabled={saving} className="swiss-btn-primary px-5 py-2 rounded-lg text-sm font-medium">{t.save}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
