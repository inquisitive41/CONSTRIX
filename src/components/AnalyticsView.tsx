import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Printer } from 'lucide-react';
import type { TranslationPack } from '../i18n';
import { convertFromUzs, formatMoney, formatShortDate, statusColorClass } from '../lib/format';
import type { Currency, ModuleKey, WorkspaceData } from '../types';
import { ProgressBar, SectionHeader, StatTile } from './UiPrimitives';

export function AnalyticsView({
  data,
  selectedProjectId,
  currency,
  t,
  onNavigate,
  onExportXlsx,
  onPrintPdf,
}: {
  data: WorkspaceData;
  selectedProjectId: number | null;
  currency: Currency;
  t: TranslationPack;
  onNavigate: (module: ModuleKey, projectId?: number | null) => void;
  onExportXlsx: () => void;
  onPrintPdf: () => void;
}) {
  const scopedProjects = selectedProjectId
    ? data.projects.filter((p) => p.id === selectedProjectId)
    : data.projects;
  const scopedTasks = selectedProjectId
    ? data.tasks.filter((x) => x.projectId === selectedProjectId)
    : data.tasks;
  const scopedMaterials = selectedProjectId
    ? data.materials.filter((x) => x.projectId === selectedProjectId)
    : data.materials;
  const scopedPersonnel = selectedProjectId
    ? data.personnel.filter((x) => x.projectId === selectedProjectId)
    : data.personnel;
  const scopedEquipment = selectedProjectId
    ? data.equipment.filter((x) => x.projectId === selectedProjectId)
    : data.equipment;
  const scopedInspections = selectedProjectId
    ? data.inspections.filter((x) => x.projectId === selectedProjectId)
    : data.inspections;

  const totalBudget = scopedProjects.reduce((sum, p) => sum + p.plannedBudget, 0);
  const totalSpent = scopedProjects.reduce((sum, p) => sum + p.actualSpent, 0);
  const avgProgress =
    scopedProjects.length > 0
      ? Math.round(
          (scopedProjects.reduce((sum, p) => sum + p.progressPercent, 0) / scopedProjects.length) * 10,
        ) / 10
      : 0;
  const activeCount = scopedProjects.filter((p) => p.status === 'in_progress').length;
  const variancePct =
    totalBudget > 0 ? Math.round(((totalSpent - totalBudget) / totalBudget) * 1000) / 10 : 0;
  const openRemarks = scopedInspections.filter((i) => i.status !== 'resolved').length;
  const shortageCount = scopedMaterials.filter(
    (m) => m.status === 'low_stock' || m.status === 'critical',
  ).length;
  const totalWorkers = scopedPersonnel.reduce((s, p) => s + p.headcount, 0);
  const deployedEquip = scopedEquipment.filter((e) => e.status === 'deployed').length;

  const costData = scopedProjects.map((p) => ({
    name: p.code,
    fullName: p.name,
    planned: Number(
      (convertFromUzs(p.plannedBudget, currency) / (currency === 'UZS' ? 1e9 : 1e6)).toFixed(2),
    ),
    actual: Number(
      (convertFromUzs(p.actualSpent, currency) / (currency === 'UZS' ? 1e9 : 1e6)).toFixed(2),
    ),
  }));

  const burnData = scopedProjects.map((p) => ({
    name: p.code,
    progress: p.progressPercent,
    budgetBurn:
      p.plannedBudget > 0 ? Math.round((p.actualSpent / p.plannedBudget) * 1000) / 10 : 0,
  }));

  const unitSuffix = currency === 'UZS' ? 'млрд UZS' : `M ${currency}`;

  return (
    <div className="space-y-8">
      <SectionHeader
        title={t.analytics.title}
        subtitle={t.analytics.subtitle}
        action={
          <>
            <button
              type="button"
              onClick={onPrintPdf}
              className="swiss-btn-secondary px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 no-print"
            >
              <Printer className="w-3.5 h-3.5" />
              {t.exportPdf}
            </button>
            <button
              type="button"
              onClick={onExportXlsx}
              className="swiss-btn-primary px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 no-print"
            >
              <Download className="w-3.5 h-3.5" />
              {t.exportXlsx}
            </button>
          </>
        }
      />

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatTile
          label={t.analytics.plannedBudget}
          value={formatMoney(totalBudget, currency, true)}
          meta={`${scopedProjects.length} ${t.nav.projects.toLowerCase()}`}
        />
        <StatTile
          label={t.analytics.actualSpent}
          value={formatMoney(totalSpent, currency, true)}
          meta={`${t.analytics.budgetVariance}: ${variancePct > 0 ? '+' : ''}${variancePct}%`}
        />
        <StatTile
          label={t.analytics.avgProgress}
          value={`${avgProgress}%`}
          meta={`${activeCount} ${t.analytics.activeProjects.toLowerCase()}`}
        />
        <StatTile
          label={t.analytics.openRemarks}
          value={String(openRemarks)}
          meta={`${t.analytics.criticalMaterials}: ${shortageCount}`}
          accent={openRemarks > 0 || shortageCount > 0}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="neu-surface rounded-2xl p-6">
          <div className="flex items-baseline justify-between mb-5">
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
              {t.analytics.costByProject}
            </h3>
            <span className="text-xs font-mono-num text-[var(--ink-muted)]">{unitSuffix}</span>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={costData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="var(--line-hair)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: 'var(--ink-muted)', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  axisLine={{ stroke: 'var(--line-hair)' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: 'var(--ink-muted)', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface-strong)',
                    border: '1px solid var(--line-hair)',
                    borderRadius: 10,
                    color: 'var(--ink-primary)',
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  dataKey="planned"
                  name={t.analytics.planned}
                  fill="var(--ink-muted)"
                  radius={[4, 4, 0, 0]}
                  barSize={24}
                />
                <Bar
                  dataKey="actual"
                  name={t.analytics.actual}
                  fill="var(--accent)"
                  radius={[4, 4, 0, 0]}
                  barSize={24}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="neu-surface rounded-2xl p-6">
          <div className="flex items-baseline justify-between mb-5">
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
              {t.analytics.progressForecast}
            </h3>
            <span className="text-xs font-mono-num text-[var(--ink-muted)]">%</span>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={burnData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="var(--line-hair)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: 'var(--ink-muted)', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  axisLine={{ stroke: 'var(--line-hair)' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: 'var(--ink-muted)', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface-strong)',
                    border: '1px solid var(--line-hair)',
                    borderRadius: 10,
                    color: 'var(--ink-primary)',
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  dataKey="progress"
                  name={t.projects.progress}
                  fill="var(--ink-primary)"
                  radius={[4, 4, 0, 0]}
                  barSize={24}
                />
                <Bar
                  dataKey="budgetBurn"
                  name={t.projects.spent}
                  fill="var(--accent)"
                  radius={[4, 4, 0, 0]}
                  barSize={24}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Resource Snapshot Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <button
          type="button"
          onClick={() => onNavigate('materials', selectedProjectId)}
          className="neu-surface-sm rounded-xl p-5 text-left hover:translate-y-[-1px] transition-transform"
        >
          <div className="text-xs text-[var(--ink-muted)]">{t.analytics.criticalMaterials}</div>
          <div className="mt-1.5 text-2xl font-semibold font-mono-num text-[var(--ink-primary)]">
            {shortageCount} <span className="text-sm font-normal text-[var(--ink-muted)]">/ {scopedMaterials.length}</span>
          </div>
          <div className="mt-2 text-xs text-[var(--accent)] font-medium">{t.nav.materials} →</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('personnel', selectedProjectId)}
          className="neu-surface-sm rounded-xl p-5 text-left hover:translate-y-[-1px] transition-transform"
        >
          <div className="text-xs text-[var(--ink-muted)]">{t.analytics.activeWorkforce}</div>
          <div className="mt-1.5 text-2xl font-semibold font-mono-num text-[var(--ink-primary)]">
            {totalWorkers} <span className="text-sm font-normal text-[var(--ink-muted)]">({scopedPersonnel.length} {t.personnel.crew.toLowerCase()})</span>
          </div>
          <div className="mt-2 text-xs text-[var(--accent)] font-medium">{t.nav.personnel} →</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('equipment', selectedProjectId)}
          className="neu-surface-sm rounded-xl p-5 text-left hover:translate-y-[-1px] transition-transform"
        >
          <div className="text-xs text-[var(--ink-muted)]">{t.analytics.deployedEquipment}</div>
          <div className="mt-1.5 text-2xl font-semibold font-mono-num text-[var(--ink-primary)]">
            {deployedEquip} <span className="text-sm font-normal text-[var(--ink-muted)]">/ {scopedEquipment.length}</span>
          </div>
          <div className="mt-2 text-xs text-[var(--accent)] font-medium">{t.nav.equipment} →</div>
        </button>
      </div>

      {/* Schedule Forecast Table */}
      <div className="neu-surface rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b swiss-hairline flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
            {t.analytics.scheduleSummary}
          </h3>
          <span className="text-xs font-mono-num text-[var(--ink-muted)]">
            {scopedTasks.filter((x) => x.isCritical).length} {t.planning.criticalPath.toLowerCase()}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="border-b swiss-hairline text-xs font-medium text-[var(--ink-muted)]">
                <th className="py-3 px-6">{t.projects.code}</th>
                <th className="py-3 px-4">{t.projects.name}</th>
                <th className="py-3 px-4">{t.projects.dates}</th>
                <th className="py-3 px-4 text-right">{t.projects.budget}</th>
                <th className="py-3 px-4 text-right">{t.projects.spent}</th>
                <th className="py-3 px-4 w-40">{t.projects.progress}</th>
                <th className="py-3 px-6 text-right">{t.analytics.scheduleSummary}</th>
              </tr>
            </thead>
            <tbody className="divide-y swiss-hairline text-sm">
              {scopedProjects.map((p) => {
                const delayedTasks = scopedTasks.filter(
                  (task) => task.projectId === p.id && task.status === 'delayed',
                ).length;
                const burnPct = p.plannedBudget > 0 ? (p.actualSpent / p.plannedBudget) * 100 : 0;
                const isRisk = delayedTasks > 0 || burnPct > p.progressPercent + 10;
                return (
                  <tr
                    key={p.id}
                    onClick={() => onNavigate('planning', p.id)}
                    className="hover:bg-black/[0.025] dark:hover:bg-white/[0.025] cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-6 font-mono-num text-xs text-[var(--ink-muted)]">
                      {p.code}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[var(--ink-primary)]">{p.name}</div>
                      <div className="text-xs text-[var(--ink-muted)]">
                        {p.region} · {p.managerName}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono-num text-xs text-[var(--ink-secondary)] whitespace-nowrap">
                      {formatShortDate(p.startDate)} — {formatShortDate(p.endDate)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num text-xs">
                      {formatMoney(p.plannedBudget, currency, true)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num text-xs">
                      {formatMoney(p.actualSpent, currency, true)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <ProgressBar value={p.progressPercent} critical={isRisk} />
                        <span className="font-mono-num text-xs w-10 text-right">
                          {p.progressPercent}%
                        </span>
                      </div>
                    </td>
                    <td
                      className={`py-3.5 px-6 text-right text-xs font-medium whitespace-nowrap ${
                        isRisk ? statusColorClass('delayed') : statusColorClass('completed')
                      }`}
                    >
                      {isRisk ? t.analytics.atRisk : t.analytics.onSchedule}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
