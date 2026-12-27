import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import type { TranslationPack } from '../i18n';
import { formatMoney, formatShortDate, statusColorClass } from '../lib/format';
import type { Currency, EquipmentItem, Project } from '../types';
import {
  ConfirmDeleteButton,
  EmptyState,
  Field,
  Modal,
  ProgressBar,
  SectionHeader,
} from './UiPrimitives';

export function EquipmentView({
  projects,
  equipment,
  selectedProjectId,
  currency,
  t,
  onSave,
  onDelete,
}: {
  projects: Project[];
  equipment: EquipmentItem[];
  selectedProjectId: number | null;
  currency: Currency;
  t: TranslationPack;
  onSave: (payload: Partial<EquipmentItem>, id?: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EquipmentItem | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    projectId: (selectedProjectId ?? projects[0]?.id ?? null) as number | null,
    inventoryCode: '',
    name: '',
    category: 'Грузоподъёмная техника',
    model: '',
    operatorName: '',
    hourlyRate: 750000,
    operatingHours: 0,
    utilizationPercent: 80,
    scheduleStart: '2026-06-01',
    scheduleEnd: '2027-02-28',
    nextMaintenanceDate: '2027-01-30',
    status: 'deployed' as EquipmentItem['status'],
  });

  const scoped = useMemo(
    () =>
      selectedProjectId
        ? equipment.filter((e) => e.projectId === selectedProjectId)
        : equipment,
    [equipment, selectedProjectId],
  );

  const projectMap = useMemo(() => {
    const m = new Map<number, Project>();
    projects.forEach((p) => m.set(p.id, p));
    return m;
  }, [projects]);

  function openNew() {
    setEditing(null);
    setForm({
      projectId: selectedProjectId ?? projects[0]?.id ?? null,
      inventoryCode: `EQ-${String(equipment.length + 1).padStart(3, '0')}`,
      name: '',
      category: 'Грузоподъёмная техника',
      model: '',
      operatorName: '',
      hourlyRate: 750000,
      operatingHours: 0,
      utilizationPercent: 75,
      scheduleStart: '2026-12-01',
      scheduleEnd: '2027-05-01',
      nextMaintenanceDate: '2027-02-15',
      status: 'deployed',
    });
    setModalOpen(true);
  }

  function openEdit(item: EquipmentItem) {
    setEditing(item);
    setForm({
      projectId: item.projectId,
      inventoryCode: item.inventoryCode,
      name: item.name,
      category: item.category,
      model: item.model,
      operatorName: item.operatorName,
      hourlyRate: item.hourlyRate,
      operatingHours: item.operatingHours,
      utilizationPercent: item.utilizationPercent,
      scheduleStart: item.scheduleStart,
      scheduleEnd: item.scheduleEnd,
      nextMaintenanceDate: item.nextMaintenanceDate,
      status: item.status,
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
        title={t.equipment.title}
        subtitle={t.equipment.subtitle}
        action={
          <button
            type="button"
            onClick={openNew}
            className="swiss-btn-primary px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            {t.equipment.newUnit}
          </button>
        }
      />

      {scoped.length === 0 ? (
        <EmptyState message={t.noData} actionLabel={t.equipment.newUnit} onAction={openNew} />
      ) : (
        <div className="neu-surface rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[960px]">
              <thead>
                <tr className="border-b swiss-hairline text-xs font-medium text-[var(--ink-muted)]">
                  <th className="py-3 px-5">{t.equipment.code}</th>
                  <th className="py-3 px-3">{t.projects.name} / {t.equipment.model}</th>
                  <th className="py-3 px-3">{t.equipment.operator}</th>
                  <th className="py-3 px-3">{t.equipment.schedule}</th>
                  <th className="py-3 px-3 text-right">{t.equipment.hourlyRate}</th>
                  <th className="py-3 px-3 text-right">{t.equipment.opHours}</th>
                  <th className="py-3 px-3 w-32">{t.equipment.utilization}</th>
                  <th className="py-3 px-3">{t.equipment.nextMaintenance}</th>
                  <th className="py-3 px-3">Статус</th>
                  <th className="py-3 px-5 text-right no-print">{t.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y swiss-hairline text-xs">
                {scoped.map((item) => (
                  <tr key={item.id} className="hover:bg-black/[0.025] dark:hover:bg-white/[0.025]">
                    <td className="py-3.5 px-5 font-mono-num text-[var(--ink-muted)] whitespace-nowrap">
                      {item.inventoryCode}
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-medium text-sm text-[var(--ink-primary)]">{item.name}</div>
                      <div className="text-[11px] text-[var(--ink-muted)]">
                        {item.model} · {item.projectId ? projectMap.get(item.projectId)?.code ?? '' : t.allProjects}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-[var(--ink-secondary)] whitespace-nowrap">
                      {item.operatorName || '—'}
                    </td>
                    <td className="py-3.5 px-3 font-mono-num text-[11px] text-[var(--ink-secondary)] whitespace-nowrap">
                      {formatShortDate(item.scheduleStart)} — {formatShortDate(item.scheduleEnd)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono-num whitespace-nowrap">
                      {formatMoney(item.hourlyRate, currency, true)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono-num">{item.operatingHours}</td>
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-2">
                        <ProgressBar value={item.utilizationPercent} critical={item.status === 'maintenance'} />
                        <span className="font-mono-num w-8 text-right">{item.utilizationPercent}%</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 font-mono-num whitespace-nowrap text-[var(--ink-secondary)]">
                      {formatShortDate(item.nextMaintenanceDate)}
                    </td>
                    <td className={`py-3.5 px-3 font-medium whitespace-nowrap ${statusColorClass(item.status)}`}>
                      {t.status[item.status] ?? item.status}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap no-print">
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

      <Modal open={modalOpen} title={editing ? t.edit : t.equipment.newUnit} onClose={() => setModalOpen(false)} wide>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label={t.equipment.code}>
              <input required className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num" value={form.inventoryCode} onChange={(e) => setForm({ ...form, inventoryCode: e.target.value })} />
            </Field>
            <Field label={t.projects.name}>
              <input required className="swiss-input w-full rounded-lg px-3 py-2 text-sm" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label={t.equipment.model}>
              <input className="swiss-input w-full rounded-lg px-3 py-2 text-sm" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label={t.equipment.operator}>
              <input className="swiss-input w-full rounded-lg px-3 py-2 text-sm" value={form.operatorName} onChange={(e) => setForm({ ...form, operatorName: e.target.value })} />
            </Field>
            <Field label={t.nav.projects}>
              <select
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm"
                value={form.projectId ?? ''}
                onChange={(e) => setForm({ ...form, projectId: e.target.value ? Number(e.target.value) : null })}
              >
                <option value="">{t.allProjects}</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.code} — {p.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Статус">
              <select className="swiss-input w-full rounded-lg px-3 py-2 text-sm" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as EquipmentItem['status'] })}>
                <option value="deployed">{t.status.deployed}</option>
                <option value="operational">{t.status.operational}</option>
                <option value="maintenance">{t.status.maintenance}</option>
                <option value="idle">{t.status.idle}</option>
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <Field label="Ставка/ч (UZS)">
              <input type="number" min={0} className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num" value={form.hourlyRate} onChange={(e) => setForm({ ...form, hourlyRate: Number(e.target.value) || 0 })} />
            </Field>
            <Field label={t.equipment.opHours}>
              <input type="number" min={0} className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num" value={form.operatingHours} onChange={(e) => setForm({ ...form, operatingHours: Number(e.target.value) || 0 })} />
            </Field>
            <Field label={`${t.equipment.utilization} %`}>
              <input type="number" min={0} max={100} className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num" value={form.utilizationPercent} onChange={(e) => setForm({ ...form, utilizationPercent: Number(e.target.value) || 0 })} />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Начало работы">
              <input type="date" className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num" value={form.scheduleStart} onChange={(e) => setForm({ ...form, scheduleStart: e.target.value })} />
            </Field>
            <Field label="Окончание работы">
              <input type="date" className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num" value={form.scheduleEnd} onChange={(e) => setForm({ ...form, scheduleEnd: e.target.value })} />
            </Field>
            <Field label={t.equipment.nextMaintenance}>
              <input type="date" className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num" value={form.nextMaintenanceDate} onChange={(e) => setForm({ ...form, nextMaintenanceDate: e.target.value })} />
            </Field>
          </div>
          <div className="pt-3 flex justify-end gap-2.5 border-t swiss-hairline">
            <button type="button" onClick={() => setModalOpen(false)} className="swiss-btn-secondary px-4 py-2 rounded-lg text-sm font-medium">{t.cancel}</button>
            <button type="submit" disabled={saving} className="swiss-btn-primary px-5 py-2 rounded-lg text-sm font-medium">{t.save}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
