import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import type { TranslationPack } from '../i18n';
import { formatMoney, formatNumber, statusColorClass } from '../lib/format';
import type { Currency, PersonnelItem, Project } from '../types';
import {
  ConfirmDeleteButton,
  EmptyState,
  Field,
  Modal,
  ProgressBar,
  SectionHeader,
  StatTile,
} from './UiPrimitives';

export function PersonnelView({
  projects,
  personnel,
  selectedProjectId,
  currency,
  t,
  onSave,
  onDelete,
}: {
  projects: Project[];
  personnel: PersonnelItem[];
  selectedProjectId: number | null;
  currency: Currency;
  t: TranslationPack;
  onSave: (payload: Partial<PersonnelItem>, id?: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PersonnelItem | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    projectId: (selectedProjectId ?? projects[0]?.id ?? null) as number | null,
    fullName: '',
    crewName: '',
    tradeRole: '',
    headcount: 10,
    phone: '+998 ',
    dailyRate: 750000,
    utilizationPercent: 85,
    loggedHours: 140,
    plannedHours: 168,
    status: 'active' as PersonnelItem['status'],
  });

  const scoped = useMemo(
    () =>
      selectedProjectId
        ? personnel.filter((p) => p.projectId === selectedProjectId)
        : personnel,
    [personnel, selectedProjectId],
  );

  const totalWorkers = scoped.reduce((s, p) => s + p.headcount, 0);
  const totalLogged = scoped.reduce((s, p) => s + p.loggedHours * p.headcount, 0);
  const avgUtil =
    scoped.length > 0
      ? Math.round(scoped.reduce((s, p) => s + p.utilizationPercent, 0) / scoped.length)
      : 0;

  const projectMap = useMemo(() => {
    const m = new Map<number, Project>();
    projects.forEach((p) => m.set(p.id, p));
    return m;
  }, [projects]);

  function openNew() {
    setEditing(null);
    setForm({
      projectId: selectedProjectId ?? projects[0]?.id ?? null,
      fullName: '',
      crewName: '',
      tradeRole: '',
      headcount: 10,
      phone: '+998 ',
      dailyRate: 750000,
      utilizationPercent: 85,
      loggedHours: 0,
      plannedHours: 168,
      status: 'active',
    });
    setModalOpen(true);
  }

  function openEdit(item: PersonnelItem) {
    setEditing(item);
    setForm({
      projectId: item.projectId,
      fullName: item.fullName,
      crewName: item.crewName,
      tradeRole: item.tradeRole,
      headcount: item.headcount,
      phone: item.phone,
      dailyRate: item.dailyRate,
      utilizationPercent: item.utilizationPercent,
      loggedHours: item.loggedHours,
      plannedHours: item.plannedHours,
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
        title={t.personnel.title}
        subtitle={t.personnel.subtitle}
        action={
          <button
            type="button"
            onClick={openNew}
            className="swiss-btn-primary px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            {t.personnel.newCrew}
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <StatTile label={t.personnel.totalWorkers} value={String(totalWorkers)} meta={`${scoped.length} ${t.personnel.crew.toLowerCase()}`} />
        <StatTile label={t.personnel.utilization} value={`${avgUtil}%`} />
        <StatTile label={t.personnel.hours} value={`${formatNumber(totalLogged)} ч`} meta="чел.-часов" />
      </div>

      {scoped.length === 0 ? (
        <EmptyState message={t.noData} actionLabel={t.personnel.newCrew} onAction={openNew} />
      ) : (
        <div className="neu-surface rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[900px]">
              <thead>
                <tr className="border-b swiss-hairline text-xs font-medium text-[var(--ink-muted)]">
                  <th className="py-3 px-5">{t.personnel.crew}</th>
                  <th className="py-3 px-3">{t.personnel.lead} / {t.personnel.role}</th>
                  <th className="py-3 px-3 text-right">{t.personnel.headcount}</th>
                  <th className="py-3 px-3 text-right">{t.personnel.dailyRate}</th>
                  <th className="py-3 px-3 text-right">{t.personnel.hours}</th>
                  <th className="py-3 px-3 w-36">{t.personnel.utilization}</th>
                  <th className="py-3 px-3">Статус</th>
                  <th className="py-3 px-5 text-right no-print">{t.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y swiss-hairline text-xs">
                {scoped.map((item) => (
                  <tr key={item.id} className="hover:bg-black/[0.025] dark:hover:bg-white/[0.025]">
                    <td className="py-3.5 px-5">
                      <div className="font-medium text-sm text-[var(--ink-primary)]">{item.crewName}</div>
                      <div className="text-[11px] text-[var(--ink-muted)]">
                        {item.projectId ? projectMap.get(item.projectId)?.code ?? '' : t.allProjects}
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="text-[var(--ink-primary)] font-medium">{item.fullName}</div>
                      <div className="text-[11px] text-[var(--ink-muted)]">
                        {item.tradeRole} {item.phone ? `· ${item.phone}` : ''}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono-num font-semibold">{item.headcount}</td>
                    <td className="py-3.5 px-3 text-right font-mono-num whitespace-nowrap">
                      {formatMoney(item.dailyRate, currency, true)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono-num whitespace-nowrap">
                      {item.loggedHours} / {item.plannedHours}
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-2">
                        <ProgressBar value={item.utilizationPercent} critical={item.utilizationPercent > 95} />
                        <span className="font-mono-num w-9 text-right">{item.utilizationPercent}%</span>
                      </div>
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

      <Modal open={modalOpen} title={editing ? t.edit : t.personnel.newCrew} onClose={() => setModalOpen(false)} wide>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label={t.personnel.crew}>
              <input required className="swiss-input w-full rounded-lg px-3 py-2 text-sm" value={form.crewName} onChange={(e) => setForm({ ...form, crewName: e.target.value })} />
            </Field>
            <Field label={t.personnel.lead}>
              <input required className="swiss-input w-full rounded-lg px-3 py-2 text-sm" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label={t.personnel.role}>
              <input required className="swiss-input w-full rounded-lg px-3 py-2 text-sm" value={form.tradeRole} onChange={(e) => setForm({ ...form, tradeRole: e.target.value })} />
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
              <select className="swiss-input w-full rounded-lg px-3 py-2 text-sm" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as PersonnelItem['status'] })}>
                <option value="active">{t.status.active}</option>
                <option value="standby">{t.status.standby}</option>
                <option value="on_leave">{t.status.on_leave}</option>
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Field label={t.personnel.headcount}>
              <input type="number" min={1} required className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num" value={form.headcount} onChange={(e) => setForm({ ...form, headcount: Number(e.target.value) || 1 })} />
            </Field>
            <Field label="Ставка (UZS)">
              <input type="number" min={0} className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num" value={form.dailyRate} onChange={(e) => setForm({ ...form, dailyRate: Number(e.target.value) || 0 })} />
            </Field>
            <Field label="Часы (факт)">
              <input type="number" min={0} className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num" value={form.loggedHours} onChange={(e) => setForm({ ...form, loggedHours: Number(e.target.value) || 0 })} />
            </Field>
            <Field label={`${t.personnel.utilization} %`}>
              <input type="number" min={0} max={150} className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num" value={form.utilizationPercent} onChange={(e) => setForm({ ...form, utilizationPercent: Number(e.target.value) || 0 })} />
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
