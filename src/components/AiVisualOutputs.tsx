import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CalendarPlus, CheckCircle2 } from 'lucide-react';
import { authFetch } from '../lib/firebase';
import { formatNumber } from '../lib/format';
import type { AiProposedChart, AiProposedTask, Language, Project } from '../types';

function parseIsoDay(iso: string): number {
  const t = new Date(`${iso}T00:00:00Z`).getTime();
  return Number.isNaN(t) ? Date.now() : t;
}

export function AiSchedulePreview({
  tasks,
  projects,
  defaultProjectId,
  lang,
  onImported,
}: {
  tasks: AiProposedTask[];
  projects: Project[];
  defaultProjectId: number | null;
  lang: Language;
  onImported?: (projectId: number) => Promise<void> | void;
}) {
  const [targetProjectId, setTargetProjectId] = useState<number | ''>(
    defaultProjectId ?? projects[0]?.id ?? '',
  );
  const [importing, setImporting] = useState(false);
  const [importedCount, setImportedCount] = useState<number | null>(null);
  const [importError, setImportError] = useState('');

  const labels = useMemo(() => {
    const map = {
      ru: {
        title: 'Предлагаемый календарный график (Гант)',
        subtitle: 'Черновик на основе анализа — проверьте даты и зависимости перед импортом',
        selectProject: 'Проект для импорта',
        importBtn: 'Импортировать в Планирование',
        importing: 'Импорт...',
        imported: 'Импортировано задач:',
        taskCol: 'Работа / Этап',
        datesCol: 'Сроки',
        daysCol: 'Дн.',
        critical: 'Критич.',
        milestone: 'Веха',
      },
      uz: {
        title: 'Taklif etilgan kalendar jadvali (Gantt)',
        subtitle: 'Tahlil asosidagi loyiha — import qilishdan oldin sanalarni tekshiring',
        selectProject: 'Import loyihasi',
        importBtn: 'Rejalashtirishga import qilish',
        importing: 'Import...',
        imported: 'Import qilingan vazifalar:',
        taskCol: 'Ish / Bosqich',
        datesCol: 'Muddatlar',
        daysCol: 'Kun',
        critical: 'Kritik',
        milestone: 'Bosqich',
      },
      en: {
        title: 'Proposed Construction Schedule (Gantt)',
        subtitle: 'AI draft — review dates and dependencies before importing',
        selectProject: 'Target project',
        importBtn: 'Import to Planning',
        importing: 'Importing...',
        imported: 'Imported tasks:',
        taskCol: 'Task / Phase',
        datesCol: 'Dates',
        daysCol: 'Days',
        critical: 'Critical',
        milestone: 'Milestone',
      },
      tr: {
        title: 'Önerilen İş Programı (Gantt)',
        subtitle: 'AI taslağı — içe aktarmadan önce tarihleri ve bağımlılıkları kontrol edin',
        selectProject: 'Hedef proje',
        importBtn: 'Planlamaya Aktar',
        importing: 'Aktarılıyor...',
        imported: 'Aktarılan görev:',
        taskCol: 'İş / Aşama',
        datesCol: 'Tarihler',
        daysCol: 'Gün',
        critical: 'Kritik',
        milestone: 'Kilometre taşı',
      },
    };
    return map[lang];
  }, [lang]);

  const timeline = useMemo(() => {
    const starts = tasks.map((t) => parseIsoDay(t.startDate));
    const ends = tasks.map((t) => parseIsoDay(t.endDate));
    const minTs = Math.min(...starts);
    const maxTs = Math.max(...ends, minTs + 86400000);
    const spanMs = Math.max(86400000, maxTs - minTs + 86400000);
    return {
      minTs,
      maxTs,
      spanMs,
      minDate: new Date(minTs).toISOString().slice(0, 10),
      maxDate: new Date(maxTs).toISOString().slice(0, 10),
    };
  }, [tasks]);

  async function handleImport() {
    if (!targetProjectId) return;
    setImporting(true);
    setImportError('');
    try {
      const res = await authFetch('/api/tasks/import', {
        method: 'POST',
        body: JSON.stringify({
          projectId: Number(targetProjectId),
          items: tasks,
        }),
      });
      const json = await res.json().catch(() => ({ error: 'Import failed' }));
      if (!res.ok) throw new Error(json.error || 'Import failed');
      setImportedCount(Array.isArray(json.tasks) ? json.tasks.length : tasks.length);
      if (onImported) {
        await onImported(Number(targetProjectId));
      }
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="border-t swiss-hairline p-6 space-y-4 bg-[var(--bg-surface)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="text-sm font-semibold text-[var(--ink-primary)]">{labels.title}</h4>
          <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">{labels.subtitle}</p>
        </div>

        {projects.length > 0 && importedCount === null && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label={labels.selectProject}
              value={targetProjectId}
              onChange={(e) => setTargetProjectId(e.target.value ? Number(e.target.value) : '')}
              className="swiss-input rounded-lg px-2.5 py-1.5 text-xs max-w-[200px]"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} · {p.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={importing || !targetProjectId}
              onClick={() => void handleImport()}
              className="swiss-btn-primary px-3.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
            >
              <CalendarPlus className="w-3.5 h-3.5" />
              {importing ? labels.importing : labels.importBtn}
            </button>
          </div>
        )}

        {importedCount !== null && (
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="w-4 h-4" />
            {labels.imported} {importedCount}
          </div>
        )}
      </div>

      {importError && (
        <div className="text-xs text-red-700 dark:text-red-400">{importError}</div>
      )}

      <div className="overflow-x-auto">
        <div className="min-w-[680px] rounded-xl neu-inset p-4 space-y-2">
          <div className="grid grid-cols-12 gap-3 pb-2 border-b swiss-hairline text-[11px] font-medium text-[var(--ink-muted)]">
            <div className="col-span-4">{labels.taskCol}</div>
            <div className="col-span-2">{labels.datesCol}</div>
            <div className="col-span-1 text-right">{labels.daysCol}</div>
            <div className="col-span-5 flex justify-between font-mono-num">
              <span>{timeline.minDate}</span>
              <span>{timeline.maxDate}</span>
            </div>
          </div>

          {tasks.map((task, i) => {
            const s = parseIsoDay(task.startDate);
            const e = parseIsoDay(task.endDate);
            const leftPct = Math.max(0, Math.min(98, ((s - timeline.minTs) / timeline.spanMs) * 100));
            const widthPct = Math.max(
              task.isMilestone ? 1.5 : 3,
              Math.min(100 - leftPct, ((e - s + 86400000) / timeline.spanMs) * 100),
            );

            return (
              <div
                key={`${task.code}-${i}`}
                className="grid grid-cols-12 gap-3 items-center py-1.5 text-xs"
              >
                <div className="col-span-4 min-w-0">
                  <div className="font-medium text-[var(--ink-primary)] truncate">
                    <span className="font-mono-num text-[var(--ink-muted)] mr-1.5">
                      {task.code}
                    </span>
                    {task.title}
                  </div>
                  <div className="text-[10px] text-[var(--ink-muted)] truncate">
                    {task.phase}
                    {task.isCritical ? ` · ${labels.critical}` : ''}
                    {task.isMilestone ? ` · ${labels.milestone}` : ''}
                  </div>
                </div>
                <div className="col-span-2 font-mono-num text-[11px] text-[var(--ink-secondary)] whitespace-nowrap">
                  {task.startDate.slice(5)} → {task.endDate.slice(5)}
                </div>
                <div className="col-span-1 text-right font-mono-num text-[11px] text-[var(--ink-muted)]">
                  {task.durationDays}
                </div>
                <div className="col-span-5 relative h-5 flex items-center">
                  <div className="w-full h-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.06]" />
                  {task.isMilestone ? (
                    <div
                      title={`${task.title} (${task.startDate})`}
                      style={{ left: `${leftPct}%` }}
                      className="absolute w-3 h-3 rotate-45 bg-[var(--accent)] border border-[var(--bg-surface-strong)]"
                    />
                  ) : (
                    <div
                      title={`${task.title}: ${task.startDate} – ${task.endDate} (${task.durationDays} d)`}
                      style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                      className={`absolute h-3.5 rounded-md transition-all ${
                        task.isCritical
                          ? 'bg-[var(--accent)]'
                          : 'bg-slate-600/80 dark:bg-slate-400/75'
                      }`}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function AiChartPreview({ chart }: { chart: AiProposedChart }) {
  const hasComparison = chart.data.some((d) => typeof d.comparisonValue === 'number');

  return (
    <div className="border-t swiss-hairline p-6 space-y-3 bg-[var(--bg-surface)]">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h4 className="text-sm font-semibold text-[var(--ink-primary)]">{chart.title}</h4>
        {chart.unit && (
          <span className="text-[11px] font-mono-num text-[var(--ink-muted)]">{chart.unit}</span>
        )}
      </div>

      <div className="h-[250px] w-full rounded-xl neu-inset p-3">
        <ResponsiveContainer width="100%" height="100%">
          {chart.chartType === 'line' ? (
            <LineChart data={chart.data} margin={{ top: 10, right: 16, left: 4, bottom: 8 }}>
              <CartesianGrid stroke="var(--line-hair)" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: 'var(--ink-muted)', fontSize: 10 }}
                axisLine={{ stroke: 'var(--line-hair)' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: 'var(--ink-muted)', fontSize: 10, fontFamily: 'IBM Plex Mono' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => formatNumber(Number(v))}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--bg-surface-strong)',
                  border: '1px solid var(--line-hair)',
                  borderRadius: 10,
                  fontSize: 12,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Line
                type="monotone"
                dataKey="value"
                name={chart.primaryLabel}
                stroke="var(--accent)"
                strokeWidth={2.2}
                dot={{ r: 3 }}
              />
              {hasComparison && (
                <Line
                  type="monotone"
                  dataKey="comparisonValue"
                  name={chart.comparisonLabel || 'Факт'}
                  stroke="#64748b"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              )}
            </LineChart>
          ) : (
            <BarChart data={chart.data} margin={{ top: 10, right: 16, left: 4, bottom: 8 }}>
              <CartesianGrid stroke="var(--line-hair)" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: 'var(--ink-muted)', fontSize: 10 }}
                axisLine={{ stroke: 'var(--line-hair)' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: 'var(--ink-muted)', fontSize: 10, fontFamily: 'IBM Plex Mono' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => formatNumber(Number(v))}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--bg-surface-strong)',
                  border: '1px solid var(--line-hair)',
                  borderRadius: 10,
                  fontSize: 12,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar
                dataKey="value"
                name={chart.primaryLabel}
                fill="var(--accent)"
                radius={[4, 4, 0, 0]}
                barSize={hasComparison ? 18 : 28}
              />
              {hasComparison && (
                <Bar
                  dataKey="comparisonValue"
                  name={chart.comparisonLabel || 'Факт'}
                  fill="#64748b"
                  radius={[4, 4, 0, 0]}
                  barSize={18}
                />
              )}
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
