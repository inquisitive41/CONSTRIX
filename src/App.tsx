import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  BarChart3,
  Building2,
  Calculator,
  CalendarRange,
  ClipboardCheck,
  Cpu,
  FileText,
  LogOut,
  Menu,
  Moon,
  Package,
  ShieldCheck,
  Sun,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { AdministrationView } from './components/AdministrationView';
import { AiAssistantView } from './components/AiAssistantView';
import { AnalyticsView } from './components/AnalyticsView';
import { ControlView } from './components/ControlView';
import { DocumentsView } from './components/DocumentsView';
import { EquipmentView } from './components/EquipmentView';
import { EstimatesView } from './components/EstimatesView';
import { MaterialsView } from './components/MaterialsView';
import { PersonnelView } from './components/PersonnelView';
import { PlanningGanttView } from './components/PlanningGanttView';
import { ProjectsView } from './components/ProjectsView';
import { TRANSLATIONS } from './i18n';
import { exportWorkspaceXlsx, type ImportedEstimateRow } from './lib/export';
import {
  auth,
  authFetch,
  checkRedirectResult,
  logOut,
  signInWithGoogle,
  signInWithGoogleRedirect,
} from './lib/firebase';
import type {
  Currency,
  DocumentItem,
  EquipmentItem,
  EstimateItem,
  InspectionItem,
  Language,
  MaterialItem,
  ModuleKey,
  PersonnelItem,
  Project,
  RegulationItem,
  Task,
  UserRole,
  WorkspaceData,
} from './types';

const HERO_IMAGE = '/src/assets/images/constrix_hero_architecture_1798214667786.jpg';

const NAV_ITEMS: { key: ModuleKey; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'analytics', icon: BarChart3 },
  { key: 'projects', icon: Building2 },
  { key: 'planning', icon: CalendarRange },
  { key: 'estimates', icon: Calculator },
  { key: 'materials', icon: Package },
  { key: 'personnel', icon: Users },
  { key: 'equipment', icon: Truck },
  { key: 'control', icon: ClipboardCheck },
  { key: 'documents', icon: FileText },
  { key: 'ai', icon: Cpu },
  { key: 'administration', icon: ShieldCheck },
];

export default function App() {
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  const [data, setData] = useState<WorkspaceData | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [toast, setToast] = useState('');

  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('constrix_lang');
    return saved === 'uz' || saved === 'en' || saved === 'tr' ? saved : 'ru';
  });
  const [currency, setCurrency] = useState<Currency>(() => {
    const saved = localStorage.getItem('constrix_currency');
    return saved === 'USD' || saved === 'EUR' ? saved : 'UZS';
  });
  const [dark, setDark] = useState<boolean>(() => localStorage.getItem('constrix_theme') === 'dark');

  const [activeModule, setActiveModule] = useState<ModuleKey>('analytics');
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('constrix_theme', dark ? 'dark' : 'light');
  }, [dark]);

  useEffect(() => {
    localStorage.setItem('constrix_lang', lang);
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('constrix_currency', currency);
  }, [currency]);

  useEffect(() => {
    void checkRedirectResult().catch((err) => {
      if (err) {
        setErrorMsg(formatAuthError(err, lang));
      }
    });
    return onAuthStateChanged(auth, (user) => {
      setFbUser(user);
      setAuthReady(true);
      if (!user) {
        setData(null);
      }
    });
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  }, []);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await authFetch('/api/bootstrap');
      if (!res.ok) {
        const body = await res.json().catch(() => ({ error: 'Request failed' }));
        throw new Error(body.error || 'Failed to load workspace');
      }
      const json = (await res.json()) as WorkspaceData;
      setData(json);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authReady && fbUser) {
      void loadWorkspace();
    }
  }, [authReady, fbUser, loadWorkspace]);

  async function apiMutate(path: string, method: 'POST' | 'PATCH' | 'DELETE', body?: unknown) {
    setErrorMsg('');
    const res = await authFetch(path, {
      method,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({ error: 'Operation failed' }));
      const msg = errBody.error || 'Operation failed';
      setErrorMsg(msg);
      throw new Error(msg);
    }
    await loadWorkspace();
    showToast(t.save);
  }

  function formatAuthError(err: unknown, currentLang: Language): string {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    const map: Record<Language, Record<string, string>> = {
      ru: {
        'auth/popup-closed-by-user':
          'Окно входа Google было закрыто до завершения авторизации. Повторите попытку, выберите «Альтернативный вход» ниже или откройте приложение в новой вкладке.',
        'auth/popup-blocked':
          'Браузер заблокировал всплывающее окно входа. Разрешите всплывающие окна или используйте «Альтернативный вход» / новую вкладку.',
        'auth/cancelled-popup-request':
          'Предыдущий запрос входа был отменён. Нажмите кнопку входа один раз и дождитесь завершения.',
        'auth/unauthorized-domain':
          'Этот домен пока не добавлен в список разрешённых доменов Firebase Auth. Откройте приложение по прямой ссылке.',
      },
      uz: {
        'auth/popup-closed-by-user':
          'Google kirish oynasi tugallanmasdan yopildi. Qayta urinib ko‘ring, quyidagi muqobil kirishdan foydalaning yoki ilovani yangi tabda oching.',
        'auth/popup-blocked':
          'Brauzer kirish oynasini blokladi. Qalqib chiquvchi oynalarga ruxsat bering yoki yangi tabda oching.',
        'auth/cancelled-popup-request':
          'Oldingi so‘rov bekor qilindi. Kirish tugmasini bir marta bosing.',
        'auth/unauthorized-domain':
          'Bu domen Firebase Auth ro‘yxatiga qo‘shilmagan.',
      },
      en: {
        'auth/popup-closed-by-user':
          'The Google sign-in window was closed before finishing. Try again, use the redirect sign-in option below, or open the app in a new tab.',
        'auth/popup-blocked':
          'Your browser blocked the sign-in popup. Allow popups, use redirect sign-in, or open the app in a new tab.',
        'auth/cancelled-popup-request':
          'A previous sign-in request was cancelled. Click the button once and wait for the popup.',
        'auth/unauthorized-domain':
          'This domain is not authorized in Firebase Auth settings.',
      },
      tr: {
        'auth/popup-closed-by-user':
          'Google giriş penceresi tamamlanmadan kapatıldı. Tekrar deneyin, alternatif girişi kullanın veya uygulamayı yeni sekmede açın.',
        'auth/popup-blocked':
          'Tarayıcı açılır pencereyi engelledi. İzin verin veya yeni sekmede açın.',
        'auth/cancelled-popup-request':
          'Önceki giriş isteği iptal edildi. Düğmeye bir kez tıklayın.',
        'auth/unauthorized-domain':
          'Bu alan adı Firebase Auth ayarlarında yetkilendirilmemiş.',
      },
    };
    if (code && map[currentLang][code]) {
      return map[currentLang][code];
    }
    return err instanceof Error ? err.message : 'Sign-in failed';
  }

  async function handleSignIn() {
    setSigningIn(true);
    setErrorMsg('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setErrorMsg(formatAuthError(err, lang));
    } finally {
      setSigningIn(false);
    }
  }

  async function handleRedirectSignIn() {
    setSigningIn(true);
    setErrorMsg('');
    try {
      await signInWithGoogleRedirect();
    } catch (err) {
      setErrorMsg(formatAuthError(err, lang));
      setSigningIn(false);
    }
  }

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] text-sm text-[var(--ink-muted)]">
        {t.loading}
      </div>
    );
  }

  // ---- SIGN-IN SCREEN (Swiss + Neumorphism + Tashkent Architectural Photography) ----
  if (!fbUser) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-5 p-8 sm:p-12 lg:p-16 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-4">
            <span className="font-display text-xl font-bold tracking-[0.14em] text-[var(--ink-primary)]">
              CONSTRIX
            </span>
            <div className="flex items-center gap-2">
              <div className="flex items-center p-0.5 rounded-lg neu-inset">
                {(['ru', 'uz', 'en', 'tr'] as Language[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLang(code)}
                    className={`px-2 py-1 text-[11px] font-mono-num uppercase rounded-md transition-colors ${
                      lang === code
                        ? 'bg-[var(--bg-surface-strong)] text-[var(--ink-primary)] shadow-sm font-semibold'
                        : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setDark(!dark)}
                aria-label="Toggle theme"
                className="p-2 rounded-lg swiss-btn-secondary"
              >
                {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="my-12 max-w-md">
            <p className="text-xs font-mono-num text-[var(--ink-muted)] tracking-wide">
              {t.jurisdictionLabel}
            </p>
            <h1 className="mt-4 text-3xl sm:text-4xl font-semibold tracking-tight leading-[1.12] text-[var(--ink-primary)]">
              {t.signInTitle}
            </h1>
            <p className="mt-5 text-sm leading-relaxed text-[var(--ink-secondary)]">
              {t.signInDesc}
            </p>

            {errorMsg && (
              <div className="mt-5 rounded-xl px-4 py-3 text-xs text-red-700 dark:text-red-400 neu-inset">
                {errorMsg}
              </div>
            )}

            <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-3">
              <button
                type="button"
                onClick={handleSignIn}
                disabled={signingIn}
                className="swiss-btn-primary px-6 py-3.5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2.5 disabled:opacity-60"
              >
                {signingIn ? t.signingIn : t.signInButton}
              </button>
              <button
                type="button"
                onClick={handleRedirectSignIn}
                disabled={signingIn}
                className="swiss-btn-secondary px-5 py-3.5 rounded-xl text-xs font-medium inline-flex items-center justify-center disabled:opacity-60 whitespace-nowrap"
              >
                {lang === 'ru'
                  ? 'Альтернативный вход'
                  : lang === 'uz'
                    ? 'Muqobil kirish'
                    : lang === 'tr'
                      ? 'Alternatif giriş'
                      : 'Redirect sign-in'}
              </button>
            </div>
            <div className="mt-4 text-xs text-[var(--ink-muted)]">
              <a
                href={typeof window !== 'undefined' ? window.location.href : '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-[var(--ink-primary)] transition-colors"
              >
                {lang === 'ru'
                  ? 'Если окно блокируется в предпросмотре — открыть CONSTRIX в новой вкладке'
                  : lang === 'uz'
                    ? 'Oyna bloklansa — CONSTRIX ni yangi tabda ochish'
                    : lang === 'tr'
                      ? 'Pencere engelleniyorsa — CONSTRIX’i yeni sekmede aç'
                      : 'If the popup is blocked in preview — open CONSTRIX in a new tab'}
              </a>
            </div>
          </div>

          <div className="pt-6 border-t swiss-hairline flex flex-wrap gap-x-5 gap-y-2 text-xs text-[var(--ink-muted)]">
            <span>ШНК 3.01.01-22</span>
            <span>ШНК 3.01.02-23</span>
            <span>ШНҚ 3.01.03-24</span>
            <span>ШНК 3.01.04-19</span>
          </div>
        </div>

        <div className="lg:col-span-7 relative min-h-[340px] lg:min-h-screen bg-[var(--bg-inset)] overflow-hidden">
          <img
            src={HERO_IMAGE}
            alt="Modern construction engineering site in Tashkent, Uzbekistan"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent flex flex-col justify-end p-8 sm:p-12">
            <p className="text-xs font-mono-num text-white/80 tracking-wide">
              Tashkent · Samarkand · Bukhara
            </p>
            <p className="mt-2 text-lg sm:text-xl font-medium text-white max-w-xl">
              {t.appSubtitle}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ---- MAIN WORKSPACE ----
  const SidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-6 py-5 border-b swiss-hairline flex items-center justify-between">
        <span className="font-display text-lg font-bold tracking-[0.14em] text-[var(--ink-primary)] whitespace-nowrap">
          CONSTRIX
        </span>
        <button
          type="button"
          className="lg:hidden p-1.5 text-[var(--ink-muted)]"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(({ key, icon: Icon }) => {
          const active = activeModule === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                setActiveModule(key);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                active
                  ? 'neu-surface-sm text-[var(--accent)]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-black/[0.03] dark:hover:bg-white/[0.03]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{t.nav[key]}</span>
            </button>
          );
        })}
      </nav>

      <div className="px-4 py-4 border-t swiss-hairline space-y-3">
        {data && (
          <div className="px-2">
            <div className="text-xs font-medium text-[var(--ink-primary)] truncate">
              {data.currentUser.displayName || data.currentUser.email}
            </div>
            <div className="text-[11px] text-[var(--ink-muted)] truncate">
              {t.roles[data.currentUser.role] ?? data.currentUser.role}
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={() => void logOut()}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          {t.signOut}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[248px] shrink-0 border-r swiss-hairline bg-[var(--bg-surface)] sticky top-0 h-screen no-print">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/50 backdrop-blur-[2px] flex no-print"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-[264px] max-w-[85vw] bg-[var(--bg-surface)] h-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-8 border-b swiss-hairline bg-[var(--bg-surface)]/95 backdrop-blur-sm flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-lg swiss-btn-secondary"
            >
              <Menu className="w-4 h-4" />
            </button>
            <select
              aria-label={t.nav.projects}
              value={selectedProjectId ?? ''}
              onChange={(e) =>
                setSelectedProjectId(e.target.value ? Number(e.target.value) : null)
              }
              className="swiss-input rounded-lg px-3 py-1.5 text-xs font-medium max-w-[260px] truncate"
            >
              <option value="">{t.allProjects}</option>
              {data?.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} · {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <select
              aria-label="Currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as Currency)}
              className="swiss-input rounded-lg px-2.5 py-1.5 text-xs font-mono-num font-medium"
            >
              <option value="UZS">UZS</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
            </select>

            <div className="hidden sm:flex items-center p-0.5 rounded-lg neu-inset">
              {(['ru', 'uz', 'en', 'tr'] as Language[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-2 py-1 text-[11px] font-mono-num uppercase rounded-md transition-colors ${
                    lang === code
                      ? 'bg-[var(--bg-surface-strong)] text-[var(--ink-primary)] shadow-sm font-semibold'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setDark(!dark)}
              aria-label={dark ? t.lightTheme : t.darkTheme}
              className="p-2 rounded-lg swiss-btn-secondary"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Print Header */}
        <div className="hidden print-only px-6 pt-6 pb-4 border-b border-gray-300">
          <div className="flex justify-between items-baseline">
            <h1 className="text-xl font-bold tracking-wider">CONSTRIX — {t.nav[activeModule]}</h1>
            <span className="text-xs font-mono">{new Date().toLocaleDateString('ru-RU')}</span>
          </div>
          <p className="text-xs text-gray-600 mt-1">{t.jurisdictionLabel}</p>
        </div>

        {/* Content Viewport */}
        <main className="flex-1 p-4 sm:p-8 max-w-[1440px] w-full mx-auto">
          {errorMsg && (
            <div className="mb-6 neu-surface-sm rounded-xl px-4 py-3 text-xs text-red-700 dark:text-red-400 flex items-center justify-between gap-4 no-print">
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={() => setErrorMsg('')}
                className="text-xs font-medium underline shrink-0"
              >
                ×
              </button>
            </div>
          )}

          {loading && !data ? (
            <div className="space-y-6">
              <div className="h-10 w-64 rounded-xl neu-inset animate-pulse" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-28 rounded-xl neu-inset animate-pulse" />
                ))}
              </div>
              <div className="h-72 rounded-2xl neu-inset animate-pulse" />
            </div>
          ) : data ? (
            <>
              {activeModule === 'analytics' && (
                <AnalyticsView
                  data={data}
                  selectedProjectId={selectedProjectId}
                  currency={currency}
                  t={t}
                  onNavigate={(mod, pid) => {
                    if (pid !== undefined) setSelectedProjectId(pid);
                    setActiveModule(mod);
                  }}
                  onExportXlsx={() => exportWorkspaceXlsx(data, 'CONSTRIX_Portfolio')}
                  onPrintPdf={() => window.print()}
                />
              )}

              {activeModule === 'projects' && (
                <ProjectsView
                  projects={data.projects}
                  currency={currency}
                  t={t}
                  onSave={async (payload: Omit<Project, 'id' | 'createdAt' | 'updatedAt' | 'imageUrl'>, id?: number) => {
                    await apiMutate(
                      id ? `/api/projects/${id}` : '/api/projects',
                      id ? 'PATCH' : 'POST',
                      payload,
                    );
                  }}
                  onDelete={async (id) => {
                    await apiMutate(`/api/projects/${id}`, 'DELETE');
                    if (selectedProjectId === id) setSelectedProjectId(null);
                  }}
                  onOpenSchedule={(pid) => {
                    setSelectedProjectId(pid);
                    setActiveModule('planning');
                  }}
                />
              )}

              {activeModule === 'planning' && (
                <PlanningGanttView
                  projects={data.projects}
                  tasks={data.tasks}
                  selectedProjectId={selectedProjectId}
                  t={t}
                  onSave={async (payload: Partial<Task> & { projectId: number }, id?: number) => {
                    await apiMutate(
                      id ? `/api/tasks/${id}` : '/api/tasks',
                      id ? 'PATCH' : 'POST',
                      payload,
                    );
                  }}
                  onDelete={async (id) => {
                    await apiMutate(`/api/tasks/${id}`, 'DELETE');
                  }}
                />
              )}

              {activeModule === 'estimates' && (
                <EstimatesView
                  projects={data.projects}
                  estimates={data.estimates}
                  selectedProjectId={selectedProjectId}
                  currency={currency}
                  t={t}
                  onSave={async (payload: Partial<EstimateItem> & { projectId: number }, id?: number) => {
                    await apiMutate(
                      id ? `/api/estimates/${id}` : '/api/estimates',
                      id ? 'PATCH' : 'POST',
                      payload,
                    );
                  }}
                  onDelete={async (id) => {
                    await apiMutate(`/api/estimates/${id}`, 'DELETE');
                  }}
                  onImport={async (projectId: number, items: ImportedEstimateRow[]) => {
                    await apiMutate('/api/estimates/import', 'POST', { projectId, items });
                  }}
                />
              )}

              {activeModule === 'materials' && (
                <MaterialsView
                  projects={data.projects}
                  materials={data.materials}
                  selectedProjectId={selectedProjectId}
                  currency={currency}
                  t={t}
                  onSave={async (payload: Partial<MaterialItem>, id?: number) => {
                    await apiMutate(
                      id ? `/api/materials/${id}` : '/api/materials',
                      id ? 'PATCH' : 'POST',
                      payload,
                    );
                  }}
                  onDelete={async (id) => {
                    await apiMutate(`/api/materials/${id}`, 'DELETE');
                  }}
                />
              )}

              {activeModule === 'personnel' && (
                <PersonnelView
                  projects={data.projects}
                  personnel={data.personnel}
                  selectedProjectId={selectedProjectId}
                  currency={currency}
                  t={t}
                  onSave={async (payload: Partial<PersonnelItem>, id?: number) => {
                    await apiMutate(
                      id ? `/api/personnel/${id}` : '/api/personnel',
                      id ? 'PATCH' : 'POST',
                      payload,
                    );
                  }}
                  onDelete={async (id) => {
                    await apiMutate(`/api/personnel/${id}`, 'DELETE');
                  }}
                />
              )}

              {activeModule === 'equipment' && (
                <EquipmentView
                  projects={data.projects}
                  equipment={data.equipment}
                  selectedProjectId={selectedProjectId}
                  currency={currency}
                  t={t}
                  onSave={async (payload: Partial<EquipmentItem>, id?: number) => {
                    await apiMutate(
                      id ? `/api/equipment/${id}` : '/api/equipment',
                      id ? 'PATCH' : 'POST',
                      payload,
                    );
                  }}
                  onDelete={async (id) => {
                    await apiMutate(`/api/equipment/${id}`, 'DELETE');
                  }}
                />
              )}

              {activeModule === 'control' && (
                <ControlView
                  projects={data.projects}
                  inspections={data.inspections}
                  selectedProjectId={selectedProjectId}
                  t={t}
                  onSave={async (payload: Partial<InspectionItem> & { projectId: number }, id?: number) => {
                    await apiMutate(
                      id ? `/api/inspections/${id}` : '/api/inspections',
                      id ? 'PATCH' : 'POST',
                      payload,
                    );
                  }}
                  onDelete={async (id) => {
                    await apiMutate(`/api/inspections/${id}`, 'DELETE');
                  }}
                />
              )}

              {activeModule === 'documents' && (
                <DocumentsView
                  projects={data.projects}
                  documents={data.documents}
                  regulations={data.regulations}
                  selectedProjectId={selectedProjectId}
                  t={t}
                  onSaveDoc={async (payload: Partial<DocumentItem>, id?: number) => {
                    await apiMutate(
                      id ? `/api/documents/${id}` : '/api/documents',
                      id ? 'PATCH' : 'POST',
                      payload,
                    );
                  }}
                  onDeleteDoc={async (id) => {
                    await apiMutate(`/api/documents/${id}`, 'DELETE');
                  }}
                  onSaveReg={async (payload: Partial<RegulationItem>) => {
                    await apiMutate('/api/regulations', 'POST', payload);
                  }}
                  onDeleteReg={async (id) => {
                    await apiMutate(`/api/regulations/${id}`, 'DELETE');
                  }}
                />
              )}

              {activeModule === 'ai' && (
                <AiAssistantView
                  projects={data.projects}
                  selectedProjectId={selectedProjectId}
                  currency={currency}
                  lang={lang}
                  userRole={data.currentUser.role}
                  onScheduleImported={async (pid) => {
                    await loadWorkspace();
                    setSelectedProjectId(pid);
                    showToast(t.save);
                  }}
                />
              )}

              {activeModule === 'administration' && (
                <AdministrationView
                  data={data}
                  t={t}
                  onUpdateUser={async (id: number, payload: { role?: UserRole; isActive?: boolean }) => {
                    await apiMutate(`/api/users/${id}`, 'PATCH', payload);
                  }}
                  onCreateBackup={async (label: string) => {
                    await apiMutate('/api/backups', 'POST', { label });
                  }}
                />
              )}
            </>
          ) : null}
        </main>
      </div>

      {/* Transient Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 neu-surface-sm rounded-xl px-4 py-2.5 text-xs font-medium text-[var(--ink-primary)] no-print">
          {toast}
        </div>
      )}
    </div>
  );
}
