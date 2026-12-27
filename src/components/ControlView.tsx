import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import type { TranslationPack } from '../i18n';
import { formatShortDate, statusColorClass } from '../lib/format';
import type { InspectionItem, Project } from '../types';
import {
  ConfirmDeleteButton,
  EmptyState,
  Field,
  Modal,
  SectionHeader,
} from './UiPrimitives';

export function ControlView({
  projects,
  inspections,
  selectedProjectId,
  t,
  onSave,
  onDelete,
}: {
  projects: Project[];
  inspections: InspectionItem[];
  selectedProjectId: number | null;
  t: TranslationPack;
  onSave: (payload: Partial<InspectionItem> & { projectId: number }, id?: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}) {
  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<InspectionItem | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    projectId: selectedProjectId ?? projects[0]?.id ?? 0,
    code: '',
    title: '',
    inspectionType: 'quality' as InspectionItem['inspectionType'],
    normReference: 'ШНК 3.01.01-22',
    plannedVolume: 100,
    actualVolume: 96,
    unit: 'м³',
    severity: 'medium' as InspectionItem['severity'],
    inspectorName: '',
    responsibleName: '',
    dueDate: '2027-01-15',
    status: 'open' as InspectionItem['status'],
    remarks: '',
  });

  const scoped = useMemo(() => {
    let rows = selectedProjectId
      ? inspections.filter((i) => i.projectId === selectedProjectId)
      : inspections;
    if (statusFilter !== 'all') {
      rows = rows.filter((i) => i.status === statusFilter);
    }
    return rows;
  }, [inspections, selectedProjectId, statusFilter]);

  function openNew() {
    setEditing(null);
    setForm({
      projectId: selectedProjectId ?? projects[0]?.id ?? 0,
      code: `QC-${String(inspections.length + 101)}`,
      title: '',
      inspectionType: 'quality',
      normReference: 'ШНК 3.01.02-23',
      plannedVolume: 100,
      actualVolume: 95,
      unit: 'м²',
      severity: 'medium',
      inspectorName: '',
      responsibleName: '',
      dueDate: '2027-01-20',
      status: 'open',
      remarks: '',
    });
    setModalOpen(true);
  }

  function openEdit(item: InspectionItem) {
    setEditing(item);
    setForm({
      projectId: item.projectId,
      code: item.code,
      title: item.title,
      inspectionType: item.inspectionType,
      normReference: item.normReference,
      plannedVolume: item.plannedVolume,
      actualVolume: item.actualVolume,
      unit: item.unit,
      severity: item.severity,
      inspectorName: item.inspectorName,
      responsibleName: item.responsibleName,
      dueDate: item.dueDate,
      status: item.status,
      remarks: item.remarks,
    });
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(form, editing?.id);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title={t.control.title}
        subtitle={t.control.subtitle}
        action={
          <button
            type="button"
            disabled={projects.length === 0}
            onClick={openNew}
            className="swiss-btn-primary px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            {t.control.newInspection}
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl neu-inset w-fit">
        {['all', 'open', 'in_review', 'resolved'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              statusFilter === st
                ? 'bg-[var(--bg-surface-strong)] text-[var(--ink-primary)] shadow-sm'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {st === 'all' ? t.allProjects : t.status[st]}
          </button>
        ))}
      </div>

      {scoped.length === 0 ? (
        <EmptyState message={t.noData} actionLabel={t.control.newInspection} onAction={openNew} />
      ) : (
        <div className="neu-surface rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[960px]">
              <thead>
                <tr className="border-b swiss-hairline text-xs font-medium text-[var(--ink-muted)]">
                  <th className="py-3 px-5">{t.projects.code}</th>
                  <th className="py-3 px-3">{t.projects.name} / {t.control.remarks}</th>
                  <th className="py-3 px-3">{t.control.norm}</th>
                  <th className="py-3 px-3 text-right">{t.control.actualVol} / {t.control.plannedVol}</th>
                  <th className="py-3 px-3 text-right">{t.control.deviation}</th>
                  <th className="py-3 px-3">{t.control.severity}</th>
                  <th className="py-3 px-3">{t.control.dueDate}</th>
                  <th className="py-3 px-3">Статус</th>
                  <th className="py-3 px-5 text-right no-print">{t.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y swiss-hairline text-xs">
                {scoped.map((item) => (
                  <tr key={item.id} className="hover:bg-black/[0.025] dark:hover:bg-white/[0.025]">
                    <td className="py-3.5 px-5 font-mono-num text-[var(--ink-muted)] whitespace-nowrap">
                      {item.code}
                    </td>
                    <td className="py-3.5 px-3 max-w-sm">
                      <div className="font-medium text-sm text-[var(--ink-primary)]">{item.title}</div>
                      <div className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                        {t.status[item.inspectionType]} · {item.responsibleName || '—'}
                        {item.remarks ? ` — ${item.remarks}` : ''}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 font-mono-num whitespace-nowrap text-[var(--ink-secondary)]">
                      {item.normReference || '—'}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono-num whitespace-nowrap">
                      {item.actualVolume} / {item.plannedVolume} {item.unit}
                    </td>
                    <td
                      className={`py-3.5 px-3 text-right font-mono-num whitespace-nowrap font-medium ${
                        item.deviationPercent < -2
                          ? 'text-red-700 dark:text-red-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {item.deviationPercent > 0 ? '+' : ''}
                      {item.deviationPercent}%
                    </td>
                    <td className={`py-3.5 px-3 font-medium whitespace-nowrap ${statusColorClass(item.severity)}`}>
                      {t.status[item.severity]}
                    </td>
                    <td className="py-3.5 px-3 font-mono-num whitespace-nowrap text-[var(--ink-secondary)]">
                      {formatShortDate(item.dueDate)}
                    </td>
                    <td className={`py-3.5 px-3 font-medium whitespace-nowrap ${statusColorClass(item.status)}`}>
                      {t.status[item.status]}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap no-print">
                      {item.status !== 'resolved' && (
                        <button
                          type="button"
                          onClick={() => onSave({ projectId: item.projectId, status: 'resolved' }, item.id)}
                          className="text-xs font-medium px-2 py-1 text-emerald-700 dark:text-emerald-400 hover:underline"
                        >
                          {t.control.markResolved}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="text-xs font-medium px-2 py-1 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                      >
                        {t.edit}
                      </button>
                      <ConfirmDeleteButton
                        onConfirm={() => onDelete(item.id)}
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
      )}

      <Modal open={modalOpen} title={editing ? t.edit : t.control.newInspection} onClose={() => setModalOpen(false)} wide>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label={t.projects.code}>
              <input required className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
            </Field>
            <Field label={t.nav.projects}>
              <select className="swiss-input w-full rounded-lg px-3 py-2 text-sm" value={form.projectId} onChange={(e) => setForm({ ...form, projectId: Number(e.target.value) })}>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.code} — {p.name}</option>
                ))}
              </select>
            </Field>
            <Field label={t.control.type}>
              <select className="swiss-input w-full rounded-lg px-3 py-2 text-sm" value={form.inspectionType} onChange={(e) => setForm({ ...form, inspectionType: e.target.value as InspectionItem['inspectionType'] })}>
                <option value="quality">{t.status.quality}</option>
                <option value="safety">{t.status.safety}</option>
                <option value="geodesy">{t.status.geodesy}</option>
                <option value="acceptance">{t.status.acceptance}</option>
              </select>
            </Field>
          </div>
          <Field label={t.projects.name}>
            <input required className="swiss-input w-full rounded-lg px-3 py-2 text-sm" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Field label={t.control.norm}>
              <input className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num" value={form.normReference} onChange={(e) => setForm({ ...form, normReference: e.target.value })} />
            </Field>
            <Field label={t.control.plannedVol}>
              <input type="number" step="any" min={0} className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num" value={form.plannedVolume} onChange={(e) => setForm({ ...form, plannedVolume: Number(e.target.value) || 0 })} />
            </Field>
            <Field label={t.control.actualVol}>
              <input type="number" step="any" min={0} className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num" value={form.actualVolume} onChange={(e) => setForm({ ...form, actualVolume: Number(e.target.value) || 0 })} />
            </Field>
            <Field label={t.estimates.unit}>
              <input className="swiss-input w-full rounded-lg px-3 py-2 text-sm" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label={t.control.severity}>
              <select className="swiss-input w-full rounded-lg px-3 py-2 text-sm" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as InspectionItem['severity'] })}>
                <option value="low">{t.status.low}</option>
                <option value="medium">{t.status.medium}</option>
                <option value="high">{t.status.high}</option>
                <option value="critical">{t.status.critical}</option>
              </select>
            </Field>
            <Field label={t.control.responsible}>
              <input className="swiss-input w-full rounded-lg px-3 py-2 text-sm" value={form.responsibleName} onChange={(e) => setForm({ ...form, responsibleName: e.target.value })} />
            </Field>
            <Field label={t.control.dueDate}>
              <input type="date" required className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            </Field>
          </div>
          <Field label={t.control.remarks}>
            <textarea rows={2} className="swiss-input w-full rounded-lg px-3 py-2 text-sm" value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} />
          </Field>
          <div className="pt-3 flex justify-end gap-2.5 border-t swiss-hairline">
            <button type="button" onClick={() => setModalOpen(false)} className="swiss-btn-secondary px-4 py-2 rounded-lg text-sm font-medium">{t.cancel}</button>
            <button type="submit" disabled={saving} className="swiss-btn-primary px-5 py-2 rounded-lg text-sm font-medium">{t.save}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
