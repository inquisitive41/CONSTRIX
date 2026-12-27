import React, { useState } from 'react';
import { Database, Download } from 'lucide-react';
import type { TranslationPack } from '../i18n';
import { formatBytes, formatDateTime } from '../lib/format';
import type { ModuleKey, UserRole, WorkspaceData } from '../types';
import { Modal, Field, SectionHeader } from './UiPrimitives';

const ROLE_LIST: UserRole[] = [
  'admin',
  'project_manager',
  'pto_engineer',
  'cost_estimator',
  'foreman',
  'procurement',
  'accountant',
];

const MATRIX_MODULES: ModuleKey[] = [
  'projects',
  'planning',
  'estimates',
  'materials',
  'personnel',
  'equipment',
  'control',
  'documents',
  'analytics',
  'ai',
  'administration',
];

const ROLE_ACCESS: Record<UserRole, Record<ModuleKey, string>> = {
  admin: { projects: 'RW', planning: 'RW', estimates: 'RW', materials: 'RW', personnel: 'RW', equipment: 'RW', control: 'RW', documents: 'RW', analytics: 'RW', ai: 'RW', administration: 'RW' },
  project_manager: { projects: 'RW', planning: 'RW', estimates: 'RW', materials: 'R', personnel: 'RW', equipment: 'RW', control: 'RW', documents: 'RW', analytics: 'R', ai: 'R', administration: '—' },
  pto_engineer: { projects: 'R', planning: 'RW', estimates: 'R', materials: 'R', personnel: 'R', equipment: 'R', control: 'RW', documents: 'RW', analytics: 'R', ai: 'R', administration: '—' },
  cost_estimator: { projects: 'R', planning: 'R', estimates: 'RW', materials: 'R', personnel: 'R', equipment: 'R', control: '—', documents: 'RW', analytics: 'R', ai: 'R', administration: '—' },
  foreman: { projects: 'R', planning: 'RW', estimates: '—', materials: 'RW', personnel: 'RW', equipment: 'RW', control: 'RW', documents: 'R', analytics: '—', ai: 'R', administration: '—' },
  procurement: { projects: 'R', planning: 'R', estimates: 'R', materials: 'RW', personnel: '—', equipment: 'R', control: '—', documents: 'RW', analytics: 'R', ai: 'R', administration: '—' },
  accountant: { projects: 'R', planning: '—', estimates: 'RW', materials: 'R', personnel: 'R', equipment: 'R', control: '—', documents: 'R', analytics: 'R', ai: 'R', administration: '—' },
};

export function AdministrationView({
  data,
  t,
  onUpdateUser,
  onCreateBackup,
}: {
  data: WorkspaceData;
  t: TranslationPack;
  onUpdateUser: (id: number, payload: { role?: UserRole; isActive?: boolean }) => Promise<void>;
  onCreateBackup: (label: string) => Promise<void>;
}) {
  const [tab, setTab] = useState<'users' | 'roles' | 'audit' | 'backups'>('users');
  const [backupOpen, setBackupOpen] = useState(false);
  const [backupLabel, setBackupLabel] = useState('');
  const [saving, setSaving] = useState(false);

  const isAdmin = data.currentUser.role === 'admin';

  async function handleBackup(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onCreateBackup(backupLabel.trim() || `Снимок ${new Date().toISOString().slice(0, 10)}`);
      setBackupLabel('');
      setBackupOpen(false);
    } finally {
      setSaving(false);
    }
  }

  function downloadJsonBackup() {
    const payload = {
      exportedAt: new Date().toISOString(),
      system: 'CONSTRIX',
      spec: 'TZ-PUS-001',
      projects: data.projects,
      tasks: data.tasks,
      estimates: data.estimates,
      materials: data.materials,
      personnel: data.personnel,
      equipment: data.equipment,
      inspections: data.inspections,
      documents: data.documents,
      regulations: data.regulations,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CONSTRIX_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title={t.admin.title}
        subtitle={t.admin.subtitle}
        action={
          tab === 'backups' ? (
            <>
              <button
                type="button"
                onClick={downloadJsonBackup}
                className="swiss-btn-secondary px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                JSON Export
              </button>
              <button
                type="button"
                onClick={() => setBackupOpen(true)}
                className="swiss-btn-primary px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Database className="w-3.5 h-3.5" />
                {t.admin.createBackup}
              </button>
            </>
          ) : undefined
        }
      />

      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl neu-inset w-fit">
        {(['users', 'roles', 'audit', 'backups'] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              tab === k
                ? 'bg-[var(--bg-surface-strong)] text-[var(--ink-primary)] shadow-sm'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {k === 'users'
              ? `${t.admin.tabUsers} (${data.users.length})`
              : k === 'roles'
                ? t.admin.tabRoles
                : k === 'audit'
                  ? `${t.admin.tabAudit} (${data.auditLogs.length})`
                  : `${t.admin.tabBackups} (${data.backups.length})`}
          </button>
        ))}
      </div>

      {tab === 'users' && (
        <div className="space-y-4">
          {!isAdmin && (
            <div className="neu-surface-sm rounded-xl px-4 py-3 text-xs text-[var(--ink-muted)]">
              {t.admin.adminOnlyNote}
            </div>
          )}
          <div className="neu-surface rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[780px]">
                <thead>
                  <tr className="border-b swiss-hairline text-xs font-medium text-[var(--ink-muted)]">
                    <th className="py-3 px-5">{t.projects.name}</th>
                    <th className="py-3 px-3">{t.admin.email}</th>
                    <th className="py-3 px-3">{t.admin.department}</th>
                    <th className="py-3 px-3">{t.personnel.role}</th>
                    <th className="py-3 px-5 text-right">Статус</th>
                  </tr>
                </thead>
                <tbody className="divide-y swiss-hairline text-xs">
                  {data.users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3.5 px-5 font-medium text-sm text-[var(--ink-primary)]">
                        {u.displayName || u.email}
                      </td>
                      <td className="py-3.5 px-3 font-mono-num text-[var(--ink-secondary)]">
                        {u.email}
                      </td>
                      <td className="py-3.5 px-3 text-[var(--ink-muted)]">{u.department}</td>
                      <td className="py-3.5 px-3">
                        {isAdmin ? (
                          <select
                            className="swiss-input rounded-lg px-2.5 py-1.5 text-xs"
                            value={u.role}
                            onChange={(e) => onUpdateUser(u.id, { role: e.target.value as UserRole })}
                          >
                            {ROLE_LIST.map((r) => (
                              <option key={r} value={r}>
                                {t.roles[r]}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span>{t.roles[u.role] ?? u.role}</span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        {isAdmin && u.id !== data.currentUser.id ? (
                          <button
                            type="button"
                            onClick={() => onUpdateUser(u.id, { isActive: !u.isActive })}
                            className={`text-xs font-medium ${
                              u.isActive
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-red-700 dark:text-red-400'
                            }`}
                          >
                            {u.isActive ? t.admin.active : t.admin.inactive}
                          </button>
                        ) : (
                          <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                            {u.isActive ? t.admin.active : t.admin.inactive}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'roles' && (
        <div className="neu-surface rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b swiss-hairline">
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
              {t.admin.roleMatrixTitle}
            </h3>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              RW — полный доступ · R — чтение · — ограничено
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b swiss-hairline text-xs font-medium text-[var(--ink-muted)]">
                  <th className="py-3 px-5">{t.admin.module}</th>
                  {ROLE_LIST.map((r) => (
                    <th key={r} className="py-3 px-2 text-center whitespace-nowrap">
                      {t.roles[r]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y swiss-hairline text-xs">
                {MATRIX_MODULES.map((mod) => (
                  <tr key={mod}>
                    <td className="py-3 px-5 font-medium text-[var(--ink-primary)] whitespace-nowrap">
                      {t.nav[mod]}
                    </td>
                    {ROLE_LIST.map((role) => {
                      const val = ROLE_ACCESS[role][mod];
                      return (
                        <td
                          key={role}
                          className={`py-3 px-2 text-center font-mono-num ${
                            val === 'RW'
                              ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                              : val === 'R'
                                ? 'text-[var(--ink-secondary)]'
                                : 'text-[var(--ink-muted)] opacity-50'
                          }`}
                        >
                          {val}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'audit' && (
        <div className="neu-surface rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b swiss-hairline text-xs font-medium text-[var(--ink-muted)]">
                  <th className="py-3 px-5">{t.admin.timestamp}</th>
                  <th className="py-3 px-3">{t.admin.email}</th>
                  <th className="py-3 px-3">{t.admin.action}</th>
                  <th className="py-3 px-3">{t.admin.module}</th>
                  <th className="py-3 px-5">{t.admin.details}</th>
                </tr>
              </thead>
              <tbody className="divide-y swiss-hairline text-xs">
                {data.auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
                    <td className="py-3 px-5 font-mono-num text-[var(--ink-muted)] whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="py-3 px-3 font-mono-num whitespace-nowrap">{log.userEmail}</td>
                    <td className="py-3 px-3 font-mono-num font-semibold text-[var(--ink-primary)] whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="py-3 px-3 text-[var(--ink-secondary)] whitespace-nowrap">
                      {t.nav[log.module as ModuleKey] ?? log.module}
                    </td>
                    <td className="py-3 px-5 text-[var(--ink-secondary)]">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'backups' && (
        <div className="neu-surface rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[740px]">
              <thead>
                <tr className="border-b swiss-hairline text-xs font-medium text-[var(--ink-muted)]">
                  <th className="py-3 px-5">{t.admin.timestamp}</th>
                  <th className="py-3 px-3">{t.admin.backupLabel}</th>
                  <th className="py-3 px-3">{t.admin.email}</th>
                  <th className="py-3 px-3 text-right">{t.admin.recordsCount}</th>
                  <th className="py-3 px-5 text-right">{t.admin.size}</th>
                </tr>
              </thead>
              <tbody className="divide-y swiss-hairline text-xs">
                {data.backups.map((b) => {
                  let total = 0;
                  try {
                    const obj = JSON.parse(b.recordCountsJson) as Record<string, number>;
                    total = Object.values(obj).reduce((a, v) => a + Number(v || 0), 0);
                  } catch {
                    total = 0;
                  }
                  return (
                    <tr key={b.id}>
                      <td className="py-3.5 px-5 font-mono-num text-[var(--ink-muted)] whitespace-nowrap">
                        {formatDateTime(b.createdAt)}
                      </td>
                      <td className="py-3.5 px-3 font-medium text-[var(--ink-primary)]">{b.label}</td>
                      <td className="py-3.5 px-3 font-mono-num text-[var(--ink-secondary)]">{b.createdByEmail}</td>
                      <td className="py-3.5 px-3 text-right font-mono-num">{total}</td>
                      <td className="py-3.5 px-5 text-right font-mono-num whitespace-nowrap">{formatBytes(b.sizeBytes)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={backupOpen} title={t.admin.createBackup} onClose={() => setBackupOpen(false)}>
        <form onSubmit={handleBackup} className="space-y-4">
          <Field label={t.admin.backupLabel}>
            <input
              required
              placeholder="Ежедневный снимок перед сдачей этапа"
              className="swiss-input w-full rounded-lg px-3 py-2 text-sm"
              value={backupLabel}
              onChange={(e) => setBackupLabel(e.target.value)}
            />
          </Field>
          <div className="pt-3 flex justify-end gap-2.5 border-t swiss-hairline">
            <button type="button" onClick={() => setBackupOpen(false)} className="swiss-btn-secondary px-4 py-2 rounded-lg text-sm font-medium">{t.cancel}</button>
            <button type="submit" disabled={saving} className="swiss-btn-primary px-5 py-2 rounded-lg text-sm font-medium">{t.save}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
