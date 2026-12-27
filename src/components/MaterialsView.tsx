import React, { useMemo, useState } from 'react';
import { Download, Plus } from 'lucide-react';
import type { TranslationPack } from '../i18n';
import { exportSheetXlsx } from '../lib/export';
import { formatMoney, formatNumber, statusColorClass } from '../lib/format';
import type { Currency, MaterialItem, Project } from '../types';
import {
  ConfirmDeleteButton,
  EmptyState,
  Field,
  Modal,
  SectionHeader,
} from './UiPrimitives';

export function MaterialsView({
  projects,
  materials,
  selectedProjectId,
  currency,
  t,
  onSave,
  onDelete,
}: {
  projects: Project[];
  materials: MaterialItem[];
  selectedProjectId: number | null;
  currency: Currency;
  t: TranslationPack;
  onSave: (payload: Partial<MaterialItem>, id?: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MaterialItem | null>(null);
  const [restockTarget, setRestockTarget] = useState<MaterialItem | null>(null);
  const [restockQty, setRestockQty] = useState(100);
  const [statusFilter, setStatusFilter] = useState('all');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    projectId: (selectedProjectId ?? projects[0]?.id ?? null) as number | null,
    sku: '',
    name: '',
    category: 'Бетон и растворы',
    unit: 'м³',
    normPerUnit: 1.02,
    requiredQty: 1000,
    stockQty: 200,
    procuredQty: 500,
    minStockQty: 150,
    unitPrice: 950000,
    supplier: '',
    warehouseLocation: '',
  });

  const scoped = useMemo(() => {
    let rows = selectedProjectId
      ? materials.filter((m) => m.projectId === selectedProjectId)
      : materials;
    if (statusFilter !== 'all') {
      rows = rows.filter((m) => m.status === statusFilter);
    }
    return rows;
  }, [materials, selectedProjectId, statusFilter]);

  function openNew() {
    setEditing(null);
    setForm({
      projectId: selectedProjectId ?? projects[0]?.id ?? null,
      sku: `MAT-${String(materials.length + 1).padStart(3, '0')}`,
      name: '',
      category: 'Бетон и растворы',
      unit: 'м³',
      normPerUnit: 1.02,
      requiredQty: 1000,
      stockQty: 200,
      procuredQty: 500,
      minStockQty: 150,
      unitPrice: 950000,
      supplier: '',
      warehouseLocation: '',
    });
    setModalOpen(true);
  }

  function openEdit(m: MaterialItem) {
    setEditing(m);
    setForm({
      projectId: m.projectId,
      sku: m.sku,
      name: m.name,
      category: m.category,
      unit: m.unit,
      normPerUnit: m.normPerUnit,
      requiredQty: m.requiredQty,
      stockQty: m.stockQty,
      procuredQty: m.procuredQty,
      minStockQty: m.minStockQty,
      unitPrice: m.unitPrice,
      supplier: m.supplier,
      warehouseLocation: m.warehouseLocation,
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

  async function handleRestock(e: React.FormEvent) {
    e.preventDefault();
    if (!restockTarget) return;
    setSaving(true);
    try {
      await onSave(
        {
          stockQty: restockTarget.stockQty + restockQty,
          procuredQty: restockTarget.procuredQty + restockQty,
        },
        restockTarget.id,
      );
      setRestockTarget(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title={t.materials.title}
        subtitle={t.materials.subtitle}
        action={
          <>
            <button
              type="button"
              onClick={() =>
                exportSheetXlsx(
                  scoped.map((m) => ({
                    SKU: m.sku,
                    Name: m.name,
                    Unit: m.unit,
                    Norm: m.normPerUnit,
                    Required: m.requiredQty,
                    Stock: m.stockQty,
                    Procured: m.procuredQty,
                    Deficit: Math.max(0, m.requiredQty - m.procuredQty),
                    UnitPrice_UZS: m.unitPrice,
                    Supplier: m.supplier,
                    Status: m.status,
                  })),
                  'Materials',
                  'CONSTRIX_Materials',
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
              className="swiss-btn-primary px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              {t.materials.newItem}
            </button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl neu-inset w-fit">
        {['all', 'critical', 'low_stock', 'ordered', 'in_stock'].map((st) => (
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
        <EmptyState message={t.noData} actionLabel={t.materials.newItem} onAction={openNew} />
      ) : (
        <div className="neu-surface rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[960px]">
              <thead>
                <tr className="border-b swiss-hairline text-xs font-medium text-[var(--ink-muted)]">
                  <th className="py-3 px-5">{t.materials.sku}</th>
                  <th className="py-3 px-3">{t.materials.name}</th>
                  <th className="py-3 px-3 text-right">{t.materials.norm}</th>
                  <th className="py-3 px-3 text-right">{t.materials.required}</th>
                  <th className="py-3 px-3 text-right">{t.materials.stock}</th>
                  <th className="py-3 px-3 text-right">{t.materials.deficit}</th>
                  <th className="py-3 px-3 text-right">{t.estimates.unitRate}</th>
                  <th className="py-3 px-3">Статус</th>
                  <th className="py-3 px-5 text-right no-print">{t.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y swiss-hairline text-xs">
                {scoped.map((m) => {
                  const deficit = Math.max(0, m.requiredQty - m.procuredQty);
                  return (
                    <tr key={m.id} className="hover:bg-black/[0.025] dark:hover:bg-white/[0.025]">
                      <td className="py-3 px-5 font-mono-num text-[var(--ink-muted)] whitespace-nowrap">
                        {m.sku}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-sm text-[var(--ink-primary)]">{m.name}</div>
                        <div className="text-[11px] text-[var(--ink-muted)]">
                          {m.supplier || m.category} · {m.warehouseLocation}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num">{m.normPerUnit}</td>
                      <td className="py-3 px-3 text-right font-mono-num whitespace-nowrap">
                        {formatNumber(m.requiredQty)} {m.unit}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num whitespace-nowrap font-semibold">
                        {formatNumber(m.stockQty)} {m.unit}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num whitespace-nowrap">
                        {deficit > 0 ? `${formatNumber(deficit)} ${m.unit}` : '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num whitespace-nowrap">
                        {formatMoney(m.unitPrice, currency, true)}
                      </td>
                      <td className={`py-3 px-3 font-medium whitespace-nowrap ${statusColorClass(m.status)}`}>
                        {t.status[m.status] ?? m.status}
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap no-print">
                        <button
                          type="button"
                          onClick={() => {
                            setRestockTarget(m);
                            setRestockQty(Math.max(10, Math.round(m.minStockQty)));
                          }}
                          className="text-xs font-medium px-2 py-1 text-[var(--accent)] hover:underline"
                        >
                          {t.materials.restock}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(m)}
                          className="text-xs font-medium px-2 py-1 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                        >
                          {t.edit}
                        </button>
                        <ConfirmDeleteButton
                          onConfirm={() => onDelete(m.id)}
                          label={t.delete}
                          confirmLabel={t.confirmDelete}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Restock Modal */}
      <Modal
        open={Boolean(restockTarget)}
        title={restockTarget ? `${t.materials.restock}: ${restockTarget.name}` : ''}
        onClose={() => setRestockTarget(null)}
      >
        <form onSubmit={handleRestock} className="space-y-4">
          <Field label={`Количество (${restockTarget?.unit ?? ''})`}>
            <input
              type="number"
              min={1}
              step="any"
              required
              className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num"
              value={restockQty}
              onChange={(e) => setRestockQty(Number(e.target.value) || 0)}
            />
          </Field>
          <div className="pt-3 flex justify-end gap-2.5 border-t swiss-hairline">
            <button
              type="button"
              onClick={() => setRestockTarget(null)}
              className="swiss-btn-secondary px-4 py-2 rounded-lg text-sm font-medium"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="swiss-btn-primary px-5 py-2 rounded-lg text-sm font-medium"
            >
              {t.save}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit/Create Modal */}
      <Modal
        open={modalOpen}
        title={editing ? t.edit : t.materials.newItem}
        onClose={() => setModalOpen(false)}
        wide
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label={t.materials.sku}>
              <input
                required
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num"
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
              />
            </Field>
            <div className="sm:col-span-2">
              <Field label={t.materials.name}>
                <input
                  required
                  className="swiss-input w-full rounded-lg px-3 py-2 text-sm"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </Field>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label={t.estimates.category}>
              <input
                required
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
            </Field>
            <Field label={t.estimates.unit}>
              <input
                required
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm"
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
              />
            </Field>
            <Field label={t.nav.projects}>
              <select
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm"
                value={form.projectId ?? ''}
                onChange={(e) =>
                  setForm({ ...form, projectId: e.target.value ? Number(e.target.value) : null })
                }
              >
                <option value="">{t.allProjects}</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Field label={t.materials.required}>
              <input
                type="number"
                step="any"
                min={0}
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num"
                value={form.requiredQty}
                onChange={(e) => setForm({ ...form, requiredQty: Number(e.target.value) || 0 })}
              />
            </Field>
            <Field label={t.materials.stock}>
              <input
                type="number"
                step="any"
                min={0}
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num"
                value={form.stockQty}
                onChange={(e) => setForm({ ...form, stockQty: Number(e.target.value) || 0 })}
              />
            </Field>
            <Field label={t.materials.procured}>
              <input
                type="number"
                step="any"
                min={0}
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num"
                value={form.procuredQty}
                onChange={(e) => setForm({ ...form, procuredQty: Number(e.target.value) || 0 })}
              />
            </Field>
            <Field label={t.materials.minStock}>
              <input
                type="number"
                step="any"
                min={0}
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num"
                value={form.minStockQty}
                onChange={(e) => setForm({ ...form, minStockQty: Number(e.target.value) || 0 })}
              />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Цена (UZS)">
              <input
                type="number"
                step="any"
                min={0}
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num"
                value={form.unitPrice}
                onChange={(e) => setForm({ ...form, unitPrice: Number(e.target.value) || 0 })}
              />
            </Field>
            <Field label={t.materials.supplier}>
              <input
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm"
                value={form.supplier}
                onChange={(e) => setForm({ ...form, supplier: e.target.value })}
              />
            </Field>
            <Field label={t.materials.warehouse}>
              <input
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm"
                value={form.warehouseLocation}
                onChange={(e) => setForm({ ...form, warehouseLocation: e.target.value })}
              />
            </Field>
          </div>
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
              {t.save}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
