import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Cloud,
  CloudOff,
  HeartHandshake,
  HelpCircle,
  Home,
  KeyRound,
  LayoutDashboard,
  MessageSquareHeart,
  Moon,
  PenLine,
  QrCode,
  Shield,
  Sun,
  Wind,
} from 'lucide-react';
import { COUNSELOR_PIN, SCHOOL_CONFIG } from './services/firebaseConfig';
import { getStorageMode, subscribeCases } from './services/db';
import {
  checkPinRateLimit,
  recordPinFailure,
  resetPinFailure,
} from './utils/security';
import HomeHubView from './components/HomeHubView';
import StudentSubmitView from './components/StudentSubmitView';
const StudentInboxView = lazy(() => import('./components/StudentInboxView'));
const SkillsLibraryView = lazy(() => import('./components/SkillsLibraryView'));
const CounselorDashboardView = lazy(() => import('./components/CounselorDashboardView'));
const TransparencyView = lazy(() => import('./components/TransparencyView'));
import FirebaseGuideModal from './components/FirebaseGuideModal';
import QrDemoModal from './components/QrDemoModal';
import ModalDialog from './components/ModalDialog';

function getSystemPrefersDark() {
  return Boolean(
    window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
  );
}

function getEffectiveDark() {
  try {
    const stored = localStorage.getItem('color-scheme');
    if (stored === 'dark') return true;
    if (stored === 'light') return false;
  } catch {
    /* ignore */
  }
  return getSystemPrefersDark();
}

function applyScheme(storedValue) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.content =
      storedValue === 'dark' || storedValue === 'light' ? storedValue : 'light dark';
  }
  const dark =
    storedValue === 'dark' || (!storedValue && getSystemPrefersDark());
  document.documentElement.classList.toggle('dark', dark);
  return dark;
}

export default function App() {
  // 'home' | 'submit' | 'inbox' | 'skills' | 'counselor' | 'transparency'
  const [activeTab, setActiveTab] = useState('home');
  const [isDark, setIsDark] = useState(() => getEffectiveDark());

  // Dữ liệu hồ sơ realtime (CHỈ subscribe khi Tổ tư vấn đã mở khóa PIN)
  const [cases, setCases] = useState([]);
  const [storageMode] = useState(() => getStorageMode());
  const [showFirebaseGuide, setShowFirebaseGuide] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);

  // Phiên đăng nhập Tổ tư vấn (PIN mặc định 1234, có rate limit 5 lần sai)
  const [counselorUnlocked, setCounselorUnlocked] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinAttempt, setPinAttempt] = useState('');
  const [pinError, setPinError] = useState('');

  // Tự động mở Hộp thư sau khi gửi tâm sự thành công
  const [inboxPrefill, setInboxPrefill] = useState(null);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    const syncScheme = () => {
      try {
        const stored = localStorage.getItem('color-scheme');
        setIsDark(applyScheme(stored));
      } catch {
        setIsDark(applyScheme(null));
      }
    };
    const handleStorage = (e) => {
      if (!e.key || e.key === 'color-scheme') syncScheme();
    };
    media?.addEventListener?.('change', syncScheme);
    window.addEventListener('storage', handleStorage);
    return () => {
      media?.removeEventListener?.('change', syncScheme);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const handleToggleDarkMode = () => {
    const target = isDark ? 'light' : 'dark';
    const systemScheme = getSystemPrefersDark() ? 'dark' : 'light';
    try {
      if (target === systemScheme) {
        localStorage.removeItem('color-scheme');
        setIsDark(applyScheme(null));
      } else {
        localStorage.setItem('color-scheme', target);
        setIsDark(applyScheme(target));
      }
    } catch {
      setIsDark(applyScheme(target));
    }
  };

  // Privacy-by-Design: chỉ đồng bộ danh sách toàn bộ hồ sơ khi Tổ tư vấn đã mở khóa
  useEffect(() => {
    if (!counselorUnlocked) {
      setCases([]);
      return undefined;
    }
    const unsub = subscribeCases((list) => setCases(list));
    return unsub;
  }, [counselorUnlocked]);

  const urgentRedCount = useMemo(
    () =>
      counselorUnlocked
        ? cases.filter((c) => c.riskLevel === 'red' && c.status !== 'resolved').length
        : 0,
    [cases, counselorUnlocked]
  );

  const navigateTo = useCallback((tabId) => {
    setActiveTab(tabId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleRequestCounselor = () => {
    if (counselorUnlocked) {
      navigateTo('counselor');
    } else {
      setPinAttempt('');
      setPinError('');
      setShowPinModal(true);
    }
  };

  const handleVerifyCounselorPin = (e) => {
    e.preventDefault();
    const limit = checkPinRateLimit('counselor');
    if (limit.blocked) {
      setPinError(
        `Đã thử sai quá 5 lần. Vui lòng đợi ${limit.remainingSeconds} giây rồi thử lại.`
      );
      return;
    }

    if (pinAttempt.trim() === COUNSELOR_PIN) {
      resetPinFailure('counselor');
      setCounselorUnlocked(true);
      setShowPinModal(false);
      setPinAttempt('');
      setPinError('');
      navigateTo('counselor');
    } else {
      const failure = recordPinFailure('counselor');
      if (failure.locked) {
        setPinError(
          `Sai quá 5 lần. Tạm khóa đăng nhập Tổ tư vấn trong ${failure.remainingSeconds} giây.`
        );
      } else {
        setPinError(
          `Mã PIN chưa đúng (còn ${failure.attemptsLeft} lần thử · PIN demo mặc định: ${COUNSELOR_PIN}).`
        );
      }
    }
  };

  const handleOpenInboxWithCase = useCallback(
    (code, pin) => {
      setInboxPrefill({ code, pin });
      navigateTo('inbox');
    },
    [navigateTo]
  );

  const handleClearPrefill = useCallback(() => {
    setInboxPrefill(null);
  }, []);

  const navItems = [
    { id: 'home', label: 'Trang chủ', shortLabel: 'Trang chủ', icon: Home },
    { id: 'submit', label: 'Gửi tâm sự', shortLabel: 'Tâm sự', icon: PenLine },
    { id: 'inbox', label: 'Hộp thư 2 chiều', shortLabel: 'Hộp thư', icon: MessageSquareHeart },
    { id: 'skills', label: 'Kỹ năng & Thở', shortLabel: 'Kỹ năng', icon: Wind },
    { id: 'counselor', label: 'Tổ tư vấn', shortLabel: 'Tư vấn', icon: LayoutDashboard },
  ];

  const handleNavClick = (tabId) => {
    if (tabId === 'counselor') {
      handleRequestCounselor();
      return;
    }
    navigateTo(tabId);
  };

  return (
    <div className="min-h-[100dvh] w-full overflow-x-hidden bg-sage-50 text-slate-900 transition-colors dark:bg-[#0d1512] dark:text-slate-100">
      {/* ==================== TOP HEADER ==================== */}
      <header className="safe-top-bar sticky top-0 z-30 border-b border-sage-200/90 bg-white/90 backdrop-blur-md dark:border-sage-800/80 dark:bg-[#111c17]/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
          {/* Logo & Brand */}
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="flex min-h-[44px] min-w-0 items-center gap-2.5 rounded-xl pr-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-500"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sage-600 to-emerald-600 text-white shadow-sm dark:from-sage-500 dark:to-emerald-500 dark:text-slate-950">
              <HeartHandshake className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <span className="block truncate text-sm font-extrabold leading-tight text-slate-900 sm:text-base dark:text-slate-50">
                An Tâm Học Đường
              </span>
              <span className="hidden truncate text-[11px] font-medium text-sage-700 sm:block dark:text-sage-300">
                {SCHOOL_CONFIG.name} · Sổ tay Tâm lý 2 Chiều
              </span>
            </div>
          </button>

          {/* Desktop Top Navigation */}
          <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-500 lg:px-3.5 lg:text-sm ${
                    isActive
                      ? 'bg-sage-600 text-white shadow-sm dark:bg-sage-500 dark:text-slate-950'
                      : 'text-slate-700 hover:bg-sage-100/80 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-sage-900/60 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="lg:hidden">{item.shortLabel}</span>
                  <span className="hidden lg:inline">{item.label}</span>
                  {item.id === 'counselor' && urgentRedCount > 0 && (
                    <span className="ml-0.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-600 px-1.5 text-[11px] font-bold text-white">
                      {urgentRedCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: QR Demo + Dark Mode + Role Switch */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setShowQrModal(true)}
              aria-label="Mở mã QR trình diễn"
              title="Mã QR trình diễn đa thiết bị"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-sage-200 bg-sage-50/80 px-2.5 text-xs font-bold text-sage-800 transition hover:bg-sage-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-500 dark:border-sage-700 dark:bg-sage-950 dark:text-sage-200 dark:hover:bg-sage-900"
            >
              <QrCode className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">QR Demo</span>
            </button>

            <button
              type="button"
              onClick={handleToggleDarkMode}
              aria-label={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
              title={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-sage-200 bg-sage-50/80 text-slate-700 transition hover:bg-sage-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-500 dark:border-sage-700 dark:bg-sage-950 dark:text-amber-300 dark:hover:bg-sage-900"
            >
              {isDark ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                activeTab === 'counselor' ? navigateTo('home') : handleRequestCounselor()
              }
              className="hidden min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-sage-300 bg-white px-3.5 py-2 text-xs font-bold text-sage-800 transition hover:bg-sage-100 xl:inline-flex dark:border-sage-700 dark:bg-[#141f1b] dark:text-sage-200 dark:hover:bg-sage-900"
            >
              <Shield className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{activeTab === 'counselor' ? 'Về Trang chủ' : 'Vai Tổ tư vấn'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* ==================== STATUS BAR (FIREBASE / LOCAL DEMO) ==================== */}
      <div className="border-b border-sage-200/70 bg-sage-100/60 dark:border-sage-800/70 dark:bg-[#111e18]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-1.5 text-xs sm:px-5">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            {storageMode === 'firebase' ? (
              <>
                <Cloud
                  className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <span className="truncate font-semibold text-emerald-900 dark:text-emerald-200">
                  Firebase Realtime đang bật
                  <span className="hidden sm:inline"> · Đồng bộ trực tiếp đa thiết bị</span>
                </span>
              </>
            ) : (
              <>
                <CloudOff
                  className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300"
                  aria-hidden="true"
                />
                <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                  <strong>Local Demo Mode</strong>
                  <span className="hidden sm:inline">
                    {' '}
                    (tự động dự phòng khi chưa kết nối Firebase)
                  </span>
                </span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowFirebaseGuide(true)}
            className="inline-flex min-h-[34px] shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-sage-800 ring-1 ring-sage-300 transition hover:bg-sage-50 dark:bg-[#141f1b] dark:text-sage-200 dark:ring-sage-700 dark:hover:bg-sage-900"
          >
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sm:hidden">Kết nối</span>
            <span className="hidden sm:inline">Chi tiết kết nối</span>
          </button>
        </div>
      </div>

      {/* ==================== MAIN CONTENT (SINGLE-FOCUS VIEWS) ==================== */}
      <main className="mx-auto max-w-6xl px-3 py-4 pb-28 sm:px-5 sm:py-6 md:pb-14">
        {activeTab !== 'home' && (
          <div className="mb-4">
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-sage-200 bg-white px-4 py-2 text-sm font-bold text-sage-800 shadow-sm transition hover:bg-sage-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-500 dark:border-sage-800 dark:bg-[#131f1a] dark:text-sage-200 dark:hover:bg-sage-900"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Quay lại Trang chủ</span>
            </button>
          </div>
        )}

        {activeTab === 'home' && (
          <HomeHubView onNavigate={navigateTo} onOpenCounselor={handleRequestCounselor} />
        )}

        {activeTab === 'submit' && (
          <StudentSubmitView onOpenInboxWithCase={handleOpenInboxWithCase} />
        )}

        <Suspense
          fallback={
            <div className="flex min-h-[40dvh] flex-col items-center justify-center gap-3 py-12 text-center">
              <div
                className="h-8 w-8 animate-spin rounded-full border-2 border-sage-200 border-t-sage-600 dark:border-sage-800 dark:border-t-sage-400"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-sage-800 dark:text-sage-200">
                Đang tải phân hệ...
              </p>
            </div>
          }
        >
          {activeTab === 'inbox' && (
            <StudentInboxView
              prefillCredentials={inboxPrefill}
              onClearPrefill={handleClearPrefill}
            />
          )}

          {activeTab === 'skills' && <SkillsLibraryView />}

          {activeTab === 'counselor' && counselorUnlocked && (
            <CounselorDashboardView
              cases={cases}
              storageMode={storageMode}
              isDark={isDark}
              onOpenQrModal={() => setShowQrModal(true)}
              onLockDashboard={() => {
                setCounselorUnlocked(false);
                navigateTo('home');
              }}
            />
          )}

          {activeTab === 'transparency' && <TransparencyView />}
        </Suspense>
      </main>

      {/* ==================== MOBILE BOTTOM NAVIGATION BAR (< 768px) ==================== */}
      <nav
        aria-label="Điều hướng di động"
        className="safe-bottom-bar fixed inset-x-0 bottom-0 z-30 border-t border-sage-200 bg-white/95 pt-1.5 backdrop-blur-md md:hidden dark:border-sage-800 dark:bg-[#111c17]/95"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-semibold transition sm:text-[11px] ${
                  isActive
                    ? 'bg-sage-600 text-white shadow-sm dark:bg-sage-500 dark:text-slate-950'
                    : 'text-slate-600 hover:bg-sage-50 dark:text-slate-300 dark:hover:bg-sage-900/40'
                }`}
              >
                <div className="relative">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {item.id === 'counselor' && urgentRedCount > 0 && (
                    <span className="absolute -right-2.5 -top-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                      {urgentRedCount}
                    </span>
                  )}
                </div>
                <span className="truncate">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ==================== MODAL ĐĂNG NHẬP PIN TỔ TƯ VẤN ==================== */}
      <ModalDialog
        open={showPinModal}
        onClose={() => {
          setShowPinModal(false);
          setPinError('');
        }}
        title="Xác thực Tổ Tư vấn Tâm lý"
        subtitle="Nhập mã PIN quản trị để truy cập bảng điều khiển và phản hồi học sinh"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleVerifyCounselorPin} className="space-y-4">
          <div className="rounded-xl bg-sage-50 p-3.5 text-xs leading-relaxed text-slate-700 dark:bg-[#101916] dark:text-slate-300">
            <p className="flex items-center gap-1.5 font-semibold text-sage-800 dark:text-sage-300">
              <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
              Mã PIN Demo dành cho Ban giám khảo:{' '}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono font-bold text-slate-900 ring-1 ring-sage-200 dark:bg-[#141f1b] dark:text-slate-100 dark:ring-sage-700">
                {COUNSELOR_PIN}
              </code>
            </p>
          </div>

          <div>
            <label
              htmlFor="counselor-pin-input"
              className="block text-sm font-bold text-slate-800 dark:text-slate-200"
            >
              Nhập mã PIN Tổ tư vấn
            </label>
            <input
              id="counselor-pin-input"
              type="password"
              inputMode="numeric"
              autoFocus
              value={pinAttempt}
              onChange={(e) => {
                setPinAttempt(e.target.value);
                if (pinError) setPinError('');
              }}
              placeholder="Nhập 1234"
              className="mt-1.5 min-h-[46px] w-full rounded-xl border border-sage-300 bg-white px-4 py-2 text-center font-mono text-base font-bold tracking-[0.3em] text-slate-900 focus:border-sage-600 focus:outline-none focus:ring-2 focus:ring-sage-500/30 dark:border-sage-700 dark:bg-[#0f1714] dark:text-slate-100"
            />
          </div>

          {pinError && (
            <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">
              {pinError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setPinAttempt(COUNSELOR_PIN)}
              className="inline-flex min-h-[44px] items-center rounded-xl border border-sage-300 bg-white px-3.5 py-2 text-xs font-semibold text-sage-800 hover:bg-sage-100 dark:border-sage-700 dark:bg-[#101916] dark:text-sage-200 dark:hover:bg-sage-900"
            >
              Điền nhanh {COUNSELOR_PIN}
            </button>
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-sage-600 px-5 py-2 text-sm font-bold text-white hover:bg-sage-700 dark:bg-sage-500 dark:text-slate-950 dark:hover:bg-sage-400"
            >
              Mở Dashboard
            </button>
          </div>
        </form>
      </ModalDialog>

      <FirebaseGuideModal
        open={showFirebaseGuide}
        onClose={() => setShowFirebaseGuide(false)}
        storageMode={storageMode}
      />

      <QrDemoModal open={showQrModal} onClose={() => setShowQrModal(false)} />
    </div>
  );
}
