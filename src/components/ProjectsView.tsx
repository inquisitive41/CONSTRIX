import React, { useState } from 'react';
import { ArrowRight, Building2, Plus } from 'lucide-react';
import type { TranslationPack } from '../i18n';
import { formatMoney, formatShortDate, statusColorClass } from '../lib/format';
import type { Currency, Project } from '../types';
import {
  ConfirmDeleteButton,
  EmptyState,
  Field,
  Modal,
  ProgressBar,
  SectionHeader,
} from './UiPrimitives';

const EMPTY_FORM = {
  code: '',
  name: '',
  location: '',
  region: 'Ташкент',
  projectType: 'Коммерческое здание',
  clientName: '',
  managerName: '',
  status: 'planning' as Project['status'],
  currency: 'UZS' as Currency,
  plannedBudget: 50000000000,
  actualSpent: 0,
  progressPercent: 0,
  startDate: '2026-06-01',
  endDate: '2027-06-01',
  description: '',
};

export function ProjectsView({
  projects,
  currency,
  t,
  onSave,
  onDelete,
  onOpenSchedule,
}: {
  projects: Project[];
  currency: Currency;
  t: TranslationPack;
  onSave: (payload: Omit<Project, 'id' | 'createdAt' | 'updatedAt' | 'imageUrl'>, id?: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  onOpenSchedule: (projectId: number) => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Record<number, boolean>>({});

  function openNew() {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      code: `PRJ-UZ-${String(projects.length + 1).padStart(2, '0')}`,
    });
    setModalOpen(true);
  }

  function openEdit(p: Project) {
    setEditingId(p.id);
    setForm({
      code: p.code,
      name: p.name,
      location: p.location,
      region: p.region,
      projectType: p.projectType,
      clientName: p.clientName,
      managerName: p.managerName,
      status: p.status,
      currency: p.currency,
      plannedBudget: p.plannedBudget,
      actualSpent: p.actualSpent,
      progressPercent: p.progressPercent,
      startDate: p.startDate,
      endDate: p.endDate,
      description: p.description,
    });
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(form, editingId ?? undefined);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      <SectionHeader
        title={t.projects.title}
        subtitle={t.projects.subtitle}
        action={
          <button
            type="button"
            onClick={openNew}
            className="swiss-btn-primary px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            {t.projects.newProject}
          </button>
        }
      />

      {projects.length === 0 ? (
        <EmptyState
          message={t.noData}
          actionLabel={t.projects.newProject}
          onAction={openNew}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {projects.map((p) => {
            const hasImage = Boolean(p.imageUrl) && !brokenImages[p.id];
            return (
              <article
                key={p.id}
                className="neu-surface rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="relative h-48 bg-[var(--bg-inset)] overflow-hidden">
                  {hasImage ? (
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [p.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-[var(--ink-muted)] bg-gradient-to-br from-[var(--bg-inset)] to-[var(--bg-surface)]">
                      <Building2 className="w-8 h-8 mb-2 opacity-60" />
                      <span className="text-xs font-mono-num">{p.code}</span>
                    </div>
                  )}
                </div>

                <div className="p-6 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                    <span className="font-mono-num">{p.code}</span>
                    <span className={`font-medium ${statusColorClass(p.status)}`}>
                      {t.status[p.status] ?? p.status}
                    </span>
                  </div>

                  <h3 className="mt-2 text-lg font-semibold text-[var(--ink-primary)] leading-snug">
                    {p.name}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">
                    {p.region} · {p.location}
                  </p>

                  <div className="mt-4 pt-4 border-t swiss-hairline grid grid-cols-2 gap-4 text-xs">
                    <div>
                      <div className="text-[var(--ink-muted)]">{t.projects.budget}</div>
                      <div className="mt-0.5 font-mono-num font-medium text-[var(--ink-primary)]">
                        {formatMoney(p.plannedBudget, currency, true)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[var(--ink-muted)]">{t.projects.spent}</div>
                      <div className="mt-0.5 font-mono-num font-medium text-[var(--ink-primary)]">
                        {formatMoney(p.actualSpent, currency, true)}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--ink-muted)]">{t.projects.progress}</span>
                      <span className="font-mono-num font-semibold text-[var(--ink-primary)]">
                        {p.progressPercent}%
                      </span>
                    </div>
                    <ProgressBar value={p.progressPercent} />
                  </div>

                  <div className="mt-4 text-xs text-[var(--ink-muted)] font-mono-num">
                    {formatShortDate(p.startDate)} — {formatShortDate(p.endDate)}
                  </div>

                  <div className="mt-5 pt-4 border-t swiss-hairline flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenSchedule(p.id)}
                      className="text-xs font-medium text-[var(--accent)] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      {t.projects.openSchedule}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="text-xs font-medium px-2.5 py-1.5 rounded-lg text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                      >
                        {t.edit}
                      </button>
                      <ConfirmDeleteButton
                        onConfirm={() => onDelete(p.id)}
                        label={t.delete}
                        confirmLabel={t.confirmDelete}
                      />
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editingId ? t.edit : t.projects.newProject}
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
            <div className="sm:col-span-2">
              <Field label={t.projects.name}>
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
            <Field label={t.projects.region}>
              <input
                required
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm"
                value={form.region}
                onChange={(e) => setForm({ ...form, region: e.target.value })}
              />
            </Field>
            <Field label={t.projects.location}>
              <input
                required
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </Field>
            <Field label={t.projects.type}>
              <input
                required
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm"
                value={form.projectType}
                onChange={(e) => setForm({ ...form, projectType: e.target.value })}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label={t.projects.client}>
              <input
                required
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm"
                value={form.clientName}
                onChange={(e) => setForm({ ...form, clientName: e.target.value })}
              />
            </Field>
            <Field label={t.projects.manager}>
              <input
                required
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm"
                value={form.managerName}
                onChange={(e) => setForm({ ...form, managerName: e.target.value })}
              />
            </Field>
            <Field label="Статус">
              <select
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm"
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as Project['status'] })
                }
              >
                <option value="planning">{t.status.planning}</option>
                <option value="in_progress">{t.status.in_progress}</option>
                <option value="on_hold">{t.status.on_hold}</option>
                <option value="completed">{t.status.completed}</option>
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label={`${t.projects.budget} (UZS)`}>
              <input
                type="number"
                min={0}
                required
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num"
                value={form.plannedBudget}
                onChange={(e) =>
                  setForm({ ...form, plannedBudget: Number(e.target.value) || 0 })
                }
              />
            </Field>
            <Field label={t.projects.dates + ' (начало)'}>
              <input
                type="date"
                required
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              />
            </Field>
            <Field label={t.projects.dates + ' (конец)'}>
              <input
                type="date"
                required
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              />
            </Field>
          </div>

          <Field label="Описание">
            <textarea
              rows={3}
              className="swiss-input w-full rounded-lg px-3 py-2 text-sm"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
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
              className="swiss-btn-primary px-5 py-2 rounded-lg text-sm font-medium disabled:opacity-60"
            >
              {saving ? t.loading : t.save}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
