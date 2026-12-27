import React, { useMemo, useRef, useState } from 'react';
import { Download, Plus, Upload } from 'lucide-react';
import type { TranslationPack } from '../i18n';
import { exportSheetXlsx, parseEstimateSpreadsheet, type ImportedEstimateRow } from '../lib/export';
import { formatMoney, formatNumber } from '../lib/format';
import type { Currency, EstimateItem, Project } from '../types';
import {
  ConfirmDeleteButton,
  EmptyState,
  Field,
  Modal,
  SectionHeader,
} from './UiPrimitives';

export function EstimatesView({
  projects,
  estimates,
  selectedProjectId,
  currency,
  t,
  onSave,
  onDelete,
  onImport,
}: {
  projects: Project[];
  estimates: EstimateItem[];
  selectedProjectId: number | null;
  currency: Currency;
  t: TranslationPack;
  onSave: (payload: Partial<EstimateItem> & { projectId: number }, id?: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  onImport: (projectId: number, items: ImportedEstimateRow[]) => Promise<void>;
}) {
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EstimateItem | null>(null);
  const [importError, setImportError] = useState('');
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [form, setForm] = useState({
    projectId: selectedProjectId ?? projects[0]?.id ?? 0,
    code: '',
    category: 'Монолитные работы',
    title: '',
    unit: 'м³',
    plannedQty: 100,
    actualQty: 0,
    unitRate: 1000000,
    notes: '',
  });

  const scoped = useMemo(() => {
    return selectedProjectId
      ? estimates.filter((e) => e.projectId === selectedProjectId)
      : estimates;
  }, [estimates, selectedProjectId]);

  const categories = useMemo(
    () => Array.from(new Set(scoped.map((e) => e.category))),
    [scoped],
  );

  const visible = useMemo(
    () =>
      categoryFilter === 'all'
        ? scoped
        : scoped.filter((e) => e.category === categoryFilter),
    [scoped, categoryFilter],
  );

  const totals = useMemo(() => {
    const plan = visible.reduce((a, e) => a + e.plannedTotal, 0);
    const act = visible.reduce((a, e) => a + e.actualTotal, 0);
    return { plan, act, variance: act - plan };
  }, [visible]);

  function openNew() {
    setEditing(null);
    const pid = selectedProjectId ?? projects[0]?.id ?? 0;
    setForm({
      projectId: pid,
      code: `EST-${String(estimates.length + 1).padStart(2, '0')}`,
      category: 'Монолитные работы',
      title: '',
      unit: 'м³',
      plannedQty: 100,
      actualQty: 0,
      unitRate: 1000000,
      notes: '',
    });
    setModalOpen(true);
  }

  function openEdit(item: EstimateItem) {
    setEditing(item);
    setForm({
      projectId: item.projectId,
      code: item.code,
      category: item.category,
      title: item.title,
      unit: item.unit,
      plannedQty: item.plannedQty,
      actualQty: item.actualQty,
      unitRate: item.unitRate,
      notes: item.notes,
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

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportError('');
    try {
      const rows = await parseEstimateSpreadsheet(file);
      if (rows.length === 0) {
        setImportError(t.estimates.importHint);
        return;
      }
      const targetProjectId = selectedProjectId ?? projects[0]?.id;
      if (!targetProjectId) return;
      await onImport(targetProjectId, rows);
    } catch {
      setImportError(t.estimates.importHint);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title={t.estimates.title}
        subtitle={t.estimates.subtitle}
        action={
          <>
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={handleFileChange}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="swiss-btn-secondary px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              {t.importData}
            </button>
            <button
              type="button"
              onClick={() =>
                exportSheetXlsx(
                  visible.map((v) => ({
                    Code: v.code,
                    Category: v.category,
                    Title: v.title,
                    Unit: v.unit,
                    PlannedQty: v.plannedQty,
                    ActualQty: v.actualQty,
                    UnitRate_UZS: v.unitRate,
                    PlannedTotal_UZS: v.plannedTotal,
                    ActualTotal_UZS: v.actualTotal,
                    Variance_UZS: v.actualTotal - v.plannedTotal,
                  })),
                  'Estimates',
                  'CONSTRIX_Estimates',
                )
              }
              className="swiss-btn-secondary px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              {t.exportXlsx}
            </button>
            <button
              type="button"
              onClick={openNew}
              disabled={projects.length === 0}
              className="swiss-btn-primary px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              {t.estimates.newItem}
            </button>
          </>
        }
      />

      {importError && (
        <div className="neu-surface-sm rounded-xl px-4 py-3 text-xs text-red-700 dark:text-red-400">
          {importError}
        </div>
      )}

      {categories.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl neu-inset w-fit max-w-full">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              categoryFilter === 'all'
                ? 'bg-[var(--bg-surface-strong)] text-[var(--ink-primary)] shadow-sm'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {t.allProjects} ({scoped.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-[var(--bg-surface-strong)] text-[var(--ink-primary)] shadow-sm'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {visible.length === 0 ? (
        <EmptyState message={t.noData} actionLabel={t.estimates.newItem} onAction={openNew} />
      ) : (
        <div className="neu-surface rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[920px]">
              <thead>
                <tr className="border-b swiss-hairline text-xs font-medium text-[var(--ink-muted)]">
                  <th className="py-3 px-5">{t.projects.code}</th>
                  <th className="py-3 px-3">{t.estimates.category} / {t.projects.name}</th>
                  <th className="py-3 px-3">{t.estimates.unit}</th>
                  <th className="py-3 px-3 text-right">{t.estimates.plannedQty}</th>
                  <th className="py-3 px-3 text-right">{t.estimates.actualQty}</th>
                  <th className="py-3 px-3 text-right">{t.estimates.plannedTotal}</th>
                  <th className="py-3 px-3 text-right">{t.estimates.actualTotal}</th>
                  <th className="py-3 px-3 text-right">{t.estimates.variance}</th>
                  <th className="py-3 px-5 text-right no-print">{t.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y swiss-hairline text-xs">
                {visible.map((item) => {
                  const variance = item.actualTotal - item.plannedTotal;
                  return (
                    <tr key={item.id} className="hover:bg-black/[0.025] dark:hover:bg-white/[0.025]">
                      <td className="py-3 px-5 font-mono-num text-[var(--ink-muted)] whitespace-nowrap">
                        {item.code}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-[var(--ink-primary)] text-sm">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-[var(--ink-muted)]">
                          {item.category}
                          {item.notes ? ` · ${item.notes}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-[var(--ink-secondary)] whitespace-nowrap">
                        {item.unit}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num">
                        {formatNumber(item.plannedQty, item.plannedQty % 1 !== 0 ? 2 : 0)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num">
                        {formatNumber(item.actualQty, item.actualQty % 1 !== 0 ? 2 : 0)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num whitespace-nowrap">
                        {formatMoney(item.plannedTotal, currency, true)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num whitespace-nowrap">
                        {formatMoney(item.actualTotal, currency, true)}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-mono-num whitespace-nowrap font-medium ${
                          variance > 0
                            ? 'text-red-700 dark:text-red-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {variance > 0 ? '+' : ''}
                        {formatMoney(variance, currency, true)}
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap no-print">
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
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 swiss-hairline bg-[var(--bg-surface-strong)] text-xs font-semibold">
                  <td colSpan={5} className="py-3.5 px-5 text-[var(--ink-primary)]">
                    {t.estimates.totals}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono-num whitespace-nowrap">
                    {formatMoney(totals.plan, currency, true)}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono-num whitespace-nowrap">
                    {formatMoney(totals.act, currency, true)}
                  </td>
                  <td
                    className={`py-3.5 px-3 text-right font-mono-num whitespace-nowrap ${
                      totals.variance > 0
                        ? 'text-red-700 dark:text-red-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {totals.variance > 0 ? '+' : ''}
                    {formatMoney(totals.variance, currency, true)}
                  </td>
                  <td className="no-print" />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editing ? t.edit : t.estimates.newItem}
        onClose={() => setModalOpen(false)}
        wide
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label={t.projects.code}>
              <input
                required
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
              />
            </Field>
            <Field label={t.nav.projects}>
              <select
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm"
                value={form.projectId}
                onChange={(e) => setForm({ ...form, projectId: Number(e.target.value) })}
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t.estimates.category}>
              <input
                required
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
            </Field>
          </div>
          <Field label={t.projects.name}>
            <input
              required
              className="swiss-input w-full rounded-lg px-3 py-2 text-sm"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </Field>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Field label={t.estimates.unit}>
              <input
                required
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm"
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
              />
            </Field>
            <Field label={t.estimates.plannedQty}>
              <input
                type="number"
                step="any"
                min={0}
                required
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num"
                value={form.plannedQty}
                onChange={(e) => setForm({ ...form, plannedQty: Number(e.target.value) || 0 })}
              />
            </Field>
            <Field label={t.estimates.actualQty}>
              <input
                type="number"
                step="any"
                min={0}
                required
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num"
                value={form.actualQty}
                onChange={(e) => setForm({ ...form, actualQty: Number(e.target.value) || 0 })}
              />
            </Field>
            <Field label={`${t.estimates.unitRate} (UZS)`}>
              <input
                type="number"
                step="any"
                min={0}
                required
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num"
                value={form.unitRate}
                onChange={(e) => setForm({ ...form, unitRate: Number(e.target.value) || 0 })}
              />
            </Field>
          </div>
          <Field label={t.control.remarks}>
            <input
              className="swiss-input w-full rounded-lg px-3 py-2 text-sm"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </Field>
          <div className="pt-3 flex justify-end gap-2.5 border-t swiss-hairline">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="swiss-btn-secondary px-4 py-2 rounded-lg text-sm font-medium"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="swiss-btn-primary px-5 py-2 rounded-lg text-sm font-medium"
            >
              {saving ? t.loading : t.save}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
