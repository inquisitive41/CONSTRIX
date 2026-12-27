import React, { useMemo, useState } from 'react';
import { Diamond, Plus } from 'lucide-react';
import type { TranslationPack } from '../i18n';
import { formatShortDate, statusColorClass } from '../lib/format';
import type { Project, Task } from '../types';
import {
  ConfirmDeleteButton,
  EmptyState,
  Field,
  Modal,
  SectionHeader,
} from './UiPrimitives';

type ZoomMode = 'day' | 'week' | 'month';

function dayDiff(a: string, b: string): number {
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000);
}

function addDaysIso(iso: string, days: number): string {
  const d = new Date(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function PlanningGanttView({
  projects,
  tasks,
  selectedProjectId,
  t,
  onSave,
  onDelete,
}: {
  projects: Project[];
  tasks: Task[];
  selectedProjectId: number | null;
  t: TranslationPack;
  onSave: (payload: Partial<Task> & { projectId: number }, id?: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}) {
  const [zoom, setZoom] = useState<ZoomMode>('month');
  const [criticalOnly, setCriticalOnly] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [saving, setSaving] = useState(false);

  const defaultProjectId = selectedProjectId ?? projects[0]?.id ?? 0;

  const [form, setForm] = useState({
    projectId: defaultProjectId,
    code: '',
    title: '',
    phase: 'Конструктив',
    assigneeName: '',
    startDate: '2026-09-01',
    endDate: '2026-10-15',
    progressPercent: 0,
    dependencyTaskId: '' as string,
    dependencyType: 'FS' as 'FS' | 'SS' | 'FF',
    isMilestone: false,
    isCritical: false,
    status: 'not_started' as Task['status'],
    sortOrder: 0,
  });

  const visibleTasks = useMemo(() => {
    let list = selectedProjectId
      ? tasks.filter((x) => x.projectId === selectedProjectId)
      : tasks;
    if (criticalOnly) {
      list = list.filter((x) => x.isCritical);
    }
    return list;
  }, [tasks, selectedProjectId, criticalOnly]);

  const timeline = useMemo(() => {
    if (visibleTasks.length === 0) {
      return {
        start: '2026-01-01',
        totalDays: 365,
        pxPerDay: zoom === 'day' ? 24 : zoom === 'week' ? 8 : 3,
      };
    }
    let minD = visibleTasks[0]!.startDate;
    let maxD = visibleTasks[0]!.endDate;
    for (const tk of visibleTasks) {
      if (tk.startDate < minD) minD = tk.startDate;
      if (tk.endDate > maxD) maxD = tk.endDate;
    }
    const start = addDaysIso(minD, -20);
    const end = addDaysIso(maxD, 35);
    const totalDays = Math.max(90, dayDiff(start, end));
    const pxPerDay = zoom === 'day' ? 20 : zoom === 'week' ? 7 : 2.6;
    return { start, totalDays, pxPerDay };
  }, [visibleTasks, zoom]);

  const ticks = useMemo(() => {
    const out: { label: string; left: number; width: number }[] = [];
    const startDate = new Date(timeline.start);
    const endDate = new Date(addDaysIso(timeline.start, timeline.totalDays));

    if (zoom === 'month') {
      const cursor = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), 1));
      while (cursor <= endDate) {
        const next = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1));
        const left = Math.max(0, dayDiff(timeline.start, cursor.toISOString().slice(0, 10))) * timeline.pxPerDay;
        const right = Math.min(timeline.totalDays, dayDiff(timeline.start, next.toISOString().slice(0, 10))) * timeline.pxPerDay;
        out.push({
          label: cursor.toLocaleDateString('ru-RU', { month: 'short', year: '2-digit', timeZone: 'UTC' }),
          left,
          width: Math.max(0, right - left),
        });
        cursor.setUTCMonth(cursor.getUTCMonth() + 1);
      }
    } else if (zoom === 'week') {
      for (let d = 0; d < timeline.totalDays; d += 14) {
        const iso = addDaysIso(timeline.start, d);
        out.push({
          label: formatShortDate(iso).slice(0, 5),
          left: d * timeline.pxPerDay,
          width: 14 * timeline.pxPerDay,
        });
      }
    } else {
      for (let d = 0; d < timeline.totalDays; d += 5) {
        const iso = addDaysIso(timeline.start, d);
        out.push({
          label: formatShortDate(iso).slice(0, 5),
          left: d * timeline.pxPerDay,
          width: 5 * timeline.pxPerDay,
        });
      }
    }
    return out;
  }, [timeline, zoom]);

  const rowHeight = 46;
  const chartWidth = Math.max(760, Math.round(timeline.totalDays * timeline.pxPerDay));
  const todayIso = '2026-12-25';
  const todayOffset = dayDiff(timeline.start, todayIso) * timeline.pxPerDay;

  const taskRowIndex = useMemo(() => {
    const map = new Map<number, number>();
    visibleTasks.forEach((tk, idx) => map.set(tk.id, idx));
    return map;
  }, [visibleTasks]);

  function openNewTask() {
    setEditingTask(null);
    const pid = selectedProjectId ?? projects[0]?.id ?? 0;
    const countInProj = tasks.filter((x) => x.projectId === pid).length;
    setForm({
      projectId: pid,
      code: `${pid}.${countInProj + 1}`,
      title: '',
      phase: 'Конструктив',
      assigneeName: '',
      startDate: '2026-12-01',
      endDate: '2027-01-30',
      progressPercent: 0,
      dependencyTaskId: '',
      dependencyType: 'FS',
      isMilestone: false,
      isCritical: false,
      status: 'not_started',
      sortOrder: countInProj + 1,
    });
    setModalOpen(true);
  }

  function openEditTask(tk: Task) {
    setEditingTask(tk);
    setForm({
      projectId: tk.projectId,
      code: tk.code,
      title: tk.title,
      phase: tk.phase,
      assigneeName: tk.assigneeName,
      startDate: tk.startDate,
      endDate: tk.endDate,
      progressPercent: tk.progressPercent,
      dependencyTaskId: tk.dependencyTaskId ? String(tk.dependencyTaskId) : '',
      dependencyType: tk.dependencyType,
      isMilestone: tk.isMilestone,
      isCritical: tk.isCritical,
      status: tk.status,
      sortOrder: tk.sortOrder,
    });
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.projectId) return;
    setSaving(true);
    try {
      await onSave(
        {
          projectId: form.projectId,
          code: form.code,
          title: form.title,
          phase: form.phase,
          assigneeName: form.assigneeName,
          startDate: form.startDate,
          endDate: form.endDate < form.startDate ? form.startDate : form.endDate,
          progressPercent: form.progressPercent,
          dependencyTaskId: form.dependencyTaskId ? Number(form.dependencyTaskId) : null,
          dependencyType: form.dependencyType,
          isMilestone: form.isMilestone,
          isCritical: form.isCritical,
          status: form.status,
          sortOrder: form.sortOrder,
        },
        editingTask?.id,
      );
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  const projectMap = useMemo(() => {
    const m = new Map<number, Project>();
    projects.forEach((p) => m.set(p.id, p));
    return m;
  }, [projects]);

  return (
    <div className="space-y-6">
      <SectionHeader
        title={t.planning.title}
        subtitle={t.planning.subtitle}
        action={
          <>
            <div className="flex items-center p-1 rounded-lg neu-inset gap-0.5">
              {(['day', 'week', 'month'] as ZoomMode[]).map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setZoom(z)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    zoom === z
                      ? 'bg-[var(--bg-surface-strong)] text-[var(--ink-primary)] shadow-sm'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {z === 'day' ? t.planning.zoomDay : z === 'week' ? t.planning.zoomWeek : t.planning.zoomMonth}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setCriticalOnly(!criticalOnly)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                criticalOnly
                  ? 'bg-[var(--accent)] text-white'
                  : 'swiss-btn-secondary'
              }`}
            >
              {criticalOnly ? t.planning.criticalOnly : t.planning.allTasks}
            </button>
            <button
              type="button"
              disabled={projects.length === 0}
              onClick={openNewTask}
              className="swiss-btn-primary px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              {t.planning.newTask}
            </button>
          </>
        }
      />

      {visibleTasks.length === 0 ? (
        <EmptyState message={t.noData} actionLabel={t.planning.newTask} onAction={openNewTask} />
      ) : (
        <div className="neu-surface rounded-2xl overflow-hidden">
          <div className="flex flex-col lg:flex-row">
            {/* Left Task Table */}
            <div className="lg:w-[390px] shrink-0 border-b lg:border-b-0 lg:border-r swiss-hairline">
              <div className="h-11 px-4 border-b swiss-hairline flex items-center text-[11px] font-medium text-[var(--ink-muted)] gap-2">
                <span className="w-10 shrink-0">{t.planning.wbs}</span>
                <span className="flex-1">{t.planning.taskName}</span>
                <span className="w-12 text-right">{t.planning.duration}</span>
                <span className="w-10 text-right">%</span>
              </div>
              <div className="divide-y swiss-hairline">
                {visibleTasks.map((tk) => (
                  <div
                    key={tk.id}
                    onClick={() => openEditTask(tk)}
                    className="px-4 flex items-center gap-2 hover:bg-black/[0.03] dark:hover:bg-white/[0.03] cursor-pointer transition-colors"
                    style={{ height: rowHeight }}
                  >
                    <span className="w-10 shrink-0 font-mono-num text-[11px] text-[var(--ink-muted)]">
                      {tk.code}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium text-[var(--ink-primary)] truncate flex items-center gap-1.5">
                        {tk.isMilestone && (
                          <Diamond className="w-3 h-3 text-[var(--accent)] shrink-0" />
                        )}
                        <span className="truncate">{tk.title}</span>
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)] truncate">
                        {!selectedProjectId && `${projectMap.get(tk.projectId)?.code ?? ''} · `}
                        {tk.assigneeName || tk.phase}
                        {tk.isCritical && ` · ${t.planning.criticalPath}`}
                      </div>
                    </div>
                    <span className="w-12 text-right font-mono-num text-[11px] text-[var(--ink-muted)] whitespace-nowrap">
                      {tk.durationDays}{t.planning.daysShort}
                    </span>
                    <span
                      className={`w-10 text-right font-mono-num text-[11px] font-semibold ${statusColorClass(
                        tk.status,
                      )}`}
                    >
                      {tk.progressPercent}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Interactive Timeline */}
            <div className="flex-1 overflow-x-auto">
              <div style={{ width: chartWidth }} className="relative">
                {/* Timeline Header */}
                <div className="h-11 border-b swiss-hairline relative bg-[var(--bg-surface-strong)]">
                  {ticks.map((tk, i) => (
                    <div
                      key={i}
                      style={{ left: tk.left, width: tk.width }}
                      className="absolute top-0 bottom-0 border-r swiss-hairline px-2 flex items-center text-[11px] font-mono-num text-[var(--ink-muted)] whitespace-nowrap overflow-hidden"
                    >
                      {tk.label}
                    </div>
                  ))}
                </div>

                {/* Bars & Dependency Arrows */}
                <div
                  className="relative"
                  style={{ height: visibleTasks.length * rowHeight }}
                >
                  {/* Vertical Grid Lines */}
                  {ticks.map((tk, i) => (
                    <div
                      key={i}
                      style={{ left: tk.left }}
                      className="absolute top-0 bottom-0 border-l swiss-hairline opacity-50 pointer-events-none"
                    />
                  ))}

                  {/* Horizontal Row Hairlines */}
                  {visibleTasks.map((tk, idx) => (
                    <div
                      key={tk.id}
                      style={{ top: idx * rowHeight, height: rowHeight }}
                      className="absolute left-0 right-0 border-b swiss-hairline opacity-60 pointer-events-none"
                    />
                  ))}

                  {/* Today Marker */}
                  {todayOffset >= 0 && todayOffset <= chartWidth && (
                    <div
                      style={{ left: todayOffset }}
                      className="absolute top-0 bottom-0 w-px bg-[var(--accent)] z-20 pointer-events-none"
                    >
                      <span className="absolute -top-0.5 left-1 text-[10px] font-mono-num text-[var(--accent)] font-medium whitespace-nowrap">
                        {t.planning.today}
                      </span>
                    </div>
                  )}

                  {/* SVG Dependency Lines */}
                  <svg
                    width={chartWidth}
                    height={visibleTasks.length * rowHeight}
                    className="absolute inset-0 pointer-events-none z-10"
                  >
                    <defs>
                      <marker
                        id="depArrow"
                        markerWidth="6"
                        markerHeight="6"
                        refX="5"
                        refY="3"
                        orient="auto"
                      >
                        <path d="M0,0 L6,3 L0,6 Z" fill="var(--ink-muted)" />
                      </marker>
                    </defs>
                    {visibleTasks.map((tk, idx) => {
                      if (!tk.dependencyTaskId) return null;
                      const predIdx = taskRowIndex.get(tk.dependencyTaskId);
                      if (predIdx === undefined) return null;
                      const pred = visibleTasks[predIdx]!;
                      const predX =
                        tk.dependencyType === 'SS'
                          ? dayDiff(timeline.start, pred.startDate) * timeline.pxPerDay
                          : (dayDiff(timeline.start, pred.endDate) + 1) * timeline.pxPerDay;
                      const predY = predIdx * rowHeight + rowHeight / 2;
                      const currX =
                        tk.dependencyType === 'FF'
                          ? (dayDiff(timeline.start, tk.endDate) + 1) * timeline.pxPerDay
                          : dayDiff(timeline.start, tk.startDate) * timeline.pxPerDay;
                      const currY = idx * rowHeight + rowHeight / 2;
                      const midX = predX + 10;
                      const d =
                        currX >= midX
                          ? `M ${predX} ${predY} L ${midX} ${predY} L ${midX} ${currY} L ${currX - 2} ${currY}`
                          : `M ${predX} ${predY} L ${predX + 8} ${predY} L ${predX + 8} ${(predY + currY) / 2} L ${currX - 10} ${(predY + currY) / 2} L ${currX - 10} ${currY} L ${currX - 2} ${currY}`;
                      return (
                        <path
                          key={`dep-${tk.id}`}
                          d={d}
                          fill="none"
                          stroke="var(--ink-muted)"
                          strokeOpacity={0.55}
                          strokeWidth={1.25}
                          markerEnd="url(#depArrow)"
                        />
                      );
                    })}
                  </svg>

                  {/* Task Bars */}
                  {visibleTasks.map((tk, idx) => {
                    const startX = dayDiff(timeline.start, tk.startDate) * timeline.pxPerDay;
                    const widthPx = Math.max(
                      10,
                      (dayDiff(tk.startDate, tk.endDate) + 1) * timeline.pxPerDay,
                    );
                    const top = idx * rowHeight + 11;

                    if (tk.isMilestone) {
                      return (
                        <button
                          key={tk.id}
                          type="button"
                          onClick={() => openEditTask(tk)}
                          title={`${tk.code} ${tk.title} (${formatShortDate(tk.startDate)})`}
                          style={{ left: startX, top: idx * rowHeight + rowHeight / 2 - 9 }}
                          className="absolute z-20 w-[18px] h-[18px] rotate-45 bg-[var(--accent)] border-2 border-[var(--bg-surface)] shadow-sm hover:scale-110 transition-transform"
                        />
                      );
                    }

                    return (
                      <button
                        key={tk.id}
                        type="button"
                        onClick={() => openEditTask(tk)}
                        title={`${tk.code} ${tk.title} · ${formatShortDate(tk.startDate)}—${formatShortDate(tk.endDate)} (${tk.progressPercent}%)`}
                        style={{ left: startX, width: widthPx, top }}
                        className={`absolute z-20 h-6 rounded-md overflow-hidden text-left transition-transform hover:scale-y-105 ${
                          tk.isCritical
                            ? 'bg-[var(--accent)]/20 border border-[var(--accent)]/60'
                            : 'bg-[var(--ink-primary)]/15 border border-[var(--ink-primary)]/25'
                        }`}
                      >
                        <div
                          className={`h-full ${
                            tk.isCritical
                              ? 'bg-[var(--accent)]'
                              : tk.status === 'completed'
                                ? 'bg-emerald-600 dark:bg-emerald-500'
                                : 'bg-[var(--ink-primary)]'
                          }`}
                          style={{ width: `${Math.max(0, Math.min(100, tk.progressPercent))}%` }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Quiet Legend */}
          <div className="px-6 py-3 border-t swiss-hairline flex flex-wrap items-center gap-6 text-xs text-[var(--ink-muted)]">
            <span className="inline-flex items-center gap-2">
              <span className="w-4 h-2.5 rounded-sm bg-[var(--accent)]" />
              {t.planning.criticalPath}
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-4 h-2.5 rounded-sm bg-[var(--ink-primary)]" />
              {t.status.in_progress}
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-4 h-2.5 rounded-sm bg-emerald-600" />
              {t.status.completed}
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rotate-45 bg-[var(--accent)]" />
              {t.planning.milestone}
            </span>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editingTask ? `${t.edit}: ${editingTask.code}` : t.planning.newTask}
        onClose={() => setModalOpen(false)}
        wide
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <Field label={t.planning.wbs}>
              <input
                required
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
              />
            </Field>
            <div className="sm:col-span-3">
              <Field label={t.planning.taskName}>
                <input
                  required
                  className="swiss-input w-full rounded-lg px-3 py-2 text-sm"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </Field>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
            <Field label={t.planning.phase}>
              <input
                required
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm"
                value={form.phase}
                onChange={(e) => setForm({ ...form, phase: e.target.value })}
              />
            </Field>
            <Field label={t.planning.assignee}>
              <input
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm"
                value={form.assigneeName}
                onChange={(e) => setForm({ ...form, assigneeName: e.target.value })}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Начало">
              <input
                type="date"
                required
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              />
            </Field>
            <Field label="Окончание">
              <input
                type="date"
                required
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              />
            </Field>
            <Field label="Статус">
              <select
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as Task['status'] })}
              >
                <option value="not_started">{t.status.not_started}</option>
                <option value="in_progress">{t.status.in_progress}</option>
                <option value="delayed">{t.status.delayed}</option>
                <option value="completed">{t.status.completed}</option>
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label={`${t.projects.progress}: ${form.progressPercent}%`}>
              <input
                type="range"
                min={0}
                max={100}
                className="w-full accent-[var(--accent)] mt-2"
                value={form.progressPercent}
                onChange={(e) => setForm({ ...form, progressPercent: Number(e.target.value) })}
              />
            </Field>
            <Field label={t.planning.dependency}>
              <select
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm"
                value={form.dependencyTaskId}
                onChange={(e) => setForm({ ...form, dependencyTaskId: e.target.value })}
              >
                <option value="">—</option>
                {tasks
                  .filter((x) => x.projectId === form.projectId && x.id !== editingTask?.id)
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.code} {x.title}
                    </option>
                  ))}
              </select>
            </Field>
            <Field label="Тип связи">
              <select
                className="swiss-input w-full rounded-lg px-3 py-2 text-sm font-mono-num"
                value={form.dependencyType}
                onChange={(e) =>
                  setForm({ ...form, dependencyType: e.target.value as 'FS' | 'SS' | 'FF' })
                }
              >
                <option value="FS">FS (Finish-Start)</option>
                <option value="SS">SS (Start-Start)</option>
                <option value="FF">FF (Finish-Finish)</option>
              </select>
            </Field>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1 text-sm">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isCritical}
                onChange={(e) => setForm({ ...form, isCritical: e.target.checked })}
                className="accent-[var(--accent)] w-4 h-4"
              />
              <span>{t.planning.criticalPath}</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isMilestone}
                onChange={(e) => setForm({ ...form, isMilestone: e.target.checked })}
                className="accent-[var(--accent)] w-4 h-4"
              />
              <span>{t.planning.milestone}</span>
            </label>
          </div>

          <div className="pt-3 flex items-center justify-between gap-2.5 border-t swiss-hairline">
            <div>
              {editingTask && (
                <ConfirmDeleteButton
                  onConfirm={async () => {
                    await onDelete(editingTask.id);
                    setModalOpen(false);
                  }}
                  label={t.delete}
                  confirmLabel={t.confirmDelete}
                />
              )}
            </div>
            <div className="flex items-center gap-2.5">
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
          </div>
        </form>
      </Modal>
    </div>
  );
}
