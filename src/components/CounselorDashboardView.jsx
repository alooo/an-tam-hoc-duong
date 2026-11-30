import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertOctagon,
  BarChart3,
  Bell,
  BellOff,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FileText,
  Filter,
  Image as ImageIcon,
  Lock,
  MessageSquare,
  QrCode,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserX,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CATEGORIES, LAYER2_QUESTIONS, RISK_META } from '../utils/riskAnalyzer';
import {
  exportAnonymizedCsv,
  resetLocalDemoData,
  sendMessage,
  updateCaseStatus,
  updateCounselorNotes,
} from '../services/db';
import ModalDialog from './ModalDialog';

const STATUS_META = {
  new: {
    label: 'Mới tiếp nhận',
    badgeClass: 'bg-sky-100 text-sky-900 dark:bg-sky-950/70 dark:text-sky-200',
  },
  in_progress: {
    label: 'Đang hỗ trợ',
    badgeClass: 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200',
  },
  resolved: {
    label: 'Đã ổn định',
    badgeClass: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200',
  },
};

const CATEGORY_COLORS = ['#0EA5E9', '#EF4444', '#8B5CF6', '#F59E0B', '#10B981'];

function formatDateTime(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
    });
  } catch {
    return '';
  }
}

function shortCategoryLabel(cat) {
  if (cat.startsWith('Áp lực')) return 'Học tập';
  if (cat.startsWith('Bạo lực')) return 'Bạo lực';
  if (cat.startsWith('Mâu thuẫn')) return 'Bạn bè';
  if (cat.startsWith('Gia đình')) return 'Gia đình';
  return 'Khác';
}

function playUrgentChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.46);
  } catch {
    /* ignore */
  }
}

export default function CounselorDashboardView({
  cases,
  storageMode,
  isDark,
  onLockDashboard,
  onOpenQrModal,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [selectedCaseId, setSelectedCaseId] = useState(null);

  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  // Ghi chú nội bộ & Kho minh chứng che mờ bảo vệ + Lightbox
  const [notesDraft, setNotesDraft] = useState('');
  const [notesSavedBanner, setNotesSavedBanner] = useState(false);
  const [revealEvidence, setRevealEvidence] = useState(false);
  const [lightboxImage, setLightboxImage] = useState(null);

  // Cảnh báo thời gian thực khi có ca Mức Đỏ mới
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [newRedAlert, setNewRedAlert] = useState(null);
  const knownRedIdsRef = useRef(null);

  useEffect(() => {
    const redCases = cases.filter((c) => c.riskLevel === 'red' && c.status !== 'resolved');
    const currentIds = new Set(redCases.map((c) => c.id));
    if (knownRedIdsRef.current === null) {
      knownRedIdsRef.current = currentIds;
      return;
    }
    const newlyArrived = redCases.find((c) => !knownRedIdsRef.current.has(c.id));
    knownRedIdsRef.current = currentIds;
    if (newlyArrived) {
      setNewRedAlert(newlyArrived);
      if (soundEnabled) playUrgentChime();
    }
  }, [cases, soundEnabled]);

  const selectedCase = useMemo(
    () => cases.find((c) => c.id === selectedCaseId) || null,
    [cases, selectedCaseId]
  );

  useEffect(() => {
    if (selectedCase) {
      setNotesDraft(selectedCase.counselorNotes || '');
      setNotesSavedBanner(false);
      setRevealEvidence(false);
    }
  }, [selectedCase?.id]);

  // Thống kê KPI & 2 Biểu đồ cột nổi bật
  const stats = useMemo(() => {
    const total = cases.length;
    const red = cases.filter((c) => c.riskLevel === 'red').length;
    const yellow = cases.filter((c) => c.riskLevel === 'yellow').length;
    const green = cases.filter((c) => c.riskLevel === 'green').length;
    const falsePositivesPrevented = cases.filter(
      (c) => c.layer1Log?.falsePositivePrevented
    ).length;

    const pct = (n) => (total > 0 ? Math.round((n / total) * 100) : 0);

    const riskBarData = [
      {
        name: 'Mức Xanh',
        count: green,
        labelText: `${green} ca (${pct(green)}%)`,
        color: '#10B981',
      },
      {
        name: 'Mức Vàng',
        count: yellow,
        labelText: `${yellow} ca (${pct(yellow)}%)`,
        color: '#F59E0B',
      },
      {
        name: 'Mức Đỏ',
        count: red,
        labelText: `${red} ca (${pct(red)}%)`,
        color: '#EF4444',
      },
    ];

    const categoryChartData = CATEGORIES.map((cat, idx) => {
      const count = cases.filter((c) => c.category === cat).length;
      return {
        name: shortCategoryLabel(cat),
        fullName: cat,
        count,
        labelText: `${count} ca`,
        color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
      };
    });

    return {
      total,
      red,
      yellow,
      green,
      falsePositivesPrevented,
      riskBarData,
      categoryChartData,
    };
  }, [cases]);

  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cases.filter((item) => {
      if (riskFilter !== 'all' && item.riskLevel !== riskFilter) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (q) {
        const matchCode = item.id.toLowerCase().includes(q);
        const matchContent = (item.content || '').toLowerCase().includes(q);
        const matchName = (item.identityDisclosure?.fullName || '').toLowerCase().includes(q);
        if (!matchCode && !matchContent && !matchName) return false;
      }
      return true;
    });
  }, [cases, riskFilter, categoryFilter, searchQuery]);

  const handleSendCounselorReply = async (e) => {
    e.preventDefault();
    if (!selectedCase || !replyText.trim() || sending) return;
    setSending(true);
    try {
      await sendMessage(selectedCase.id, 'counselor', replyText);
      setReplyText('');
    } finally {
      setSending(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedCase) return;
    await updateCounselorNotes(selectedCase.id, notesDraft);
    setNotesSavedBanner(true);
    setTimeout(() => setNotesSavedBanner(false), 2000);
  };

  const axisTextColor = isDark ? '#e2e8f0' : '#334155';
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(100, 116, 139, 0.18)';
  const hoverCursorFill = isDark ? 'rgba(82, 141, 104, 0.14)' : 'rgba(82, 141, 104, 0.08)';
  const labelTextColor = isDark ? '#f8fafc' : '#0f172a';

  return (
    <div className="space-y-6">
      {/* Banner cảnh báo nổi khi có ca Mức Đỏ mới */}
      {newRedAlert && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-red-500 bg-red-600 px-4 py-3 text-white shadow-lg"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <AlertOctagon className="h-6 w-6 shrink-0 animate-pulse" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-sm font-extrabold">
                CẢNH BÁO REALTIME MỨC ĐỎ MỚI: {newRedAlert.id} ({newRedAlert.category})
              </p>
              <p className="truncate text-xs text-red-100">{newRedAlert.content}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedCaseId(newRedAlert.id);
                setNewRedAlert(null);
              }}
              className="min-h-[40px] rounded-xl bg-white px-3.5 py-1.5 text-xs font-extrabold text-red-700 hover:bg-red-50"
            >
              Mở xử lý ngay
            </button>
            <button
              type="button"
              onClick={() => setNewRedAlert(null)}
              className="min-h-[40px] rounded-xl border border-white/40 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
            >
              Ẩn
            </button>
          </div>
        </div>
      )}

      {/* Header Dashboard */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-sage-200 bg-white p-5 shadow-sm sm:p-6 dark:border-sage-800 dark:bg-[#131f1a]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl dark:text-slate-50">
              Bảng điều khiển Tổ Tư vấn Tâm lý
            </h1>
            <span className="rounded-full bg-sage-100 px-3 py-0.5 text-xs font-bold text-sage-800 dark:bg-sage-900 dark:text-sage-200">
              Ưu tiên Mức Đỏ tự động
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Theo dõi thời gian thực, xem log sàng lọc 3 lớp, kho minh chứng và phản hồi 2 chiều.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenQrModal}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-sage-300 bg-sage-50 px-3.5 py-2 text-xs font-bold text-sage-900 transition hover:bg-sage-100 dark:border-sage-700 dark:bg-sage-900/70 dark:text-sage-100 dark:hover:bg-sage-800"
          >
            <QrCode className="h-4 w-4" aria-hidden="true" />
            Mã QR Demo
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) playUrgentChime();
            }}
            aria-pressed={soundEnabled}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              soundEnabled
                ? 'border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200'
                : 'border-sage-300 bg-white text-slate-700 hover:bg-sage-100 dark:border-sage-700 dark:bg-[#101916] dark:text-slate-200 dark:hover:bg-sage-900'
            }`}
          >
            {soundEnabled ? (
              <Bell className="h-4 w-4" aria-hidden="true" />
            ) : (
              <BellOff className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{soundEnabled ? 'Âm báo Đỏ: Bật' : 'Âm báo Đỏ: Tắt'}</span>
          </button>

          <button
            type="button"
            onClick={() => exportAnonymizedCsv(cases)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-sage-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-sage-100 dark:border-sage-700 dark:bg-[#101916] dark:text-slate-200 dark:hover:bg-sage-900"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Xuất CSV ẩn danh
          </button>

          {storageMode === 'local' && (
            <button
              type="button"
              onClick={() => resetLocalDemoData()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-sage-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-sage-100 dark:border-sage-700 dark:bg-[#101916] dark:text-slate-200 dark:hover:bg-sage-900"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Nạp lại mẫu
            </button>
          )}

          <button
            type="button"
            onClick={onLockDashboard}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-200 dark:border-sage-700 dark:bg-sage-900 dark:text-slate-100 dark:hover:bg-sage-800"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            Khóa phiên
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="rounded-2xl border border-red-300 bg-red-50/90 p-4 shadow-sm dark:border-red-800 dark:bg-red-950/40">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-red-800 dark:text-red-300">
              Mức Đỏ (Khẩn)
            </span>
            <AlertOctagon className="h-5 w-5 text-red-600 dark:text-red-400" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums text-red-900 dark:text-red-100">
            {stats.red}
          </p>
          <p className="mt-0.5 text-xs text-red-800/80 dark:text-red-300">
            Tự động đẩy lên đầu bảng
          </p>
        </div>

        <div className="rounded-2xl border border-amber-300 bg-amber-50/90 p-4 shadow-sm dark:border-amber-800 dark:bg-amber-950/40">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-amber-900 dark:text-amber-300">
              Mức Vàng
            </span>
            <ShieldAlert
              className="h-5 w-5 text-amber-600 dark:text-amber-400"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums text-amber-950 dark:text-amber-100">
            {stats.yellow}
          </p>
          <p className="mt-0.5 text-xs text-amber-900/80 dark:text-amber-300">
            Cần đồng hành &amp; tư vấn
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-300 bg-emerald-50/90 p-4 shadow-sm dark:border-emerald-800 dark:bg-emerald-950/40">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-emerald-900 dark:text-emerald-300">
              Mức Xanh
            </span>
            <ShieldCheck
              className="h-5 w-5 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums text-emerald-950 dark:text-emerald-100">
            {stats.green}
          </p>
          <p className="mt-0.5 text-xs text-emerald-900/80 dark:text-emerald-300">
            Chống báo động giả: {stats.falsePositivesPrevented} ca
          </p>
        </div>

        <div className="rounded-2xl border border-sage-200 bg-white p-4 shadow-sm dark:border-sage-800 dark:bg-[#131f1a]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Tổng hồ sơ
            </span>
            <BarChart3 className="h-5 w-5 text-sage-600 dark:text-sage-400" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
            {stats.total}
          </p>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            100% PIN mã hóa SHA-256
          </p>
        </div>
      </div>

      {/* ==================== 2 BIỂU ĐỒ CỘT NỔI BẬT, SẮC NÉT ==================== */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Biểu đồ cột 1: Phân loại theo 3 mức độ nguy cơ */}
        <section className="min-w-0 rounded-3xl border border-sage-200 bg-white p-5 shadow-sm dark:border-sage-800 dark:bg-[#131f1a]">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-50">
                Thống kê theo Mức độ Nguy cơ
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Màu tương phản cao kèm nhãn số liệu trực tiếp trên đỉnh cột
              </p>
            </div>
          </div>
          <div className="mt-4 h-64 w-full overflow-hidden sm:h-72">
            <ResponsiveContainer width="100%" height="100%" debounce={50}>
              <BarChart
                data={stats.riskBarData}
                margin={{ top: 26, right: 16, left: -16, bottom: 8 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="4 4" stroke={gridColor} />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: axisTextColor, fontSize: 12, fontWeight: 600 }}
                />
                <YAxis
                  allowDecimals={false}
                  domain={[0, 'dataMax + 1']}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: axisTextColor, fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ fill: hoverCursorFill, radius: 8 }}
                  formatter={(value, _name, item) => [item?.payload?.labelText || `${value} ca`, 'Số lượng']}
                  contentStyle={{
                    backgroundColor: isDark ? '#131f1a' : '#ffffff',
                    borderColor: isDark ? '#2b4938' : '#cae0d0',
                    borderRadius: '12px',
                    boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)',
                    color: isDark ? '#f1f5f9' : '#0f172a',
                  }}
                />
                <Bar
                  dataKey="count"
                  isAnimationActive={false}
                  radius={[8, 8, 0, 0]}
                  maxBarSize={58}
                  activeBar={{ stroke: isDark ? '#ffffff' : '#0f172a', strokeWidth: 2 }}
                >
                  {stats.riskBarData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                  <LabelList
                    dataKey="labelText"
                    position="top"
                    fill={labelTextColor}
                    fontSize={11}
                    fontWeight={700}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Biểu đồ cột 2: Phân bố theo Nhóm vấn đề */}
        <section className="min-w-0 rounded-3xl border border-sage-200 bg-white p-5 shadow-sm dark:border-sage-800 dark:bg-[#131f1a]">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-50">
              Phân bố theo Nhóm Vấn đề Học đường
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Mỗi nhóm vấn đề mang một mã màu riêng biệt, dễ đọc trên mọi màn hình
            </p>
          </div>
          <div className="mt-4 h-64 w-full overflow-hidden sm:h-72">
            <ResponsiveContainer width="100%" height="100%" debounce={50}>
              <BarChart
                data={stats.categoryChartData}
                margin={{ top: 26, right: 12, left: -16, bottom: 8 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="4 4" stroke={gridColor} />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                  tick={{ fill: axisTextColor, fontSize: 11, fontWeight: 600 }}
                />
                <YAxis
                  allowDecimals={false}
                  domain={[0, 'dataMax + 1']}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: axisTextColor, fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ fill: hoverCursorFill, radius: 8 }}
                  formatter={(value) => [`${value} ca`, 'Số lượng']}
                  labelFormatter={(label, payload) => payload?.[0]?.payload?.fullName || label}
                  contentStyle={{
                    backgroundColor: isDark ? '#131f1a' : '#ffffff',
                    borderColor: isDark ? '#2b4938' : '#cae0d0',
                    borderRadius: '12px',
                    boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)',
                    color: isDark ? '#f1f5f9' : '#0f172a',
                  }}
                />
                <Bar
                  dataKey="count"
                  isAnimationActive={false}
                  radius={[8, 8, 0, 0]}
                  maxBarSize={46}
                  activeBar={{ stroke: isDark ? '#ffffff' : '#0f172a', strokeWidth: 2 }}
                >
                  {stats.categoryChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                  <LabelList
                    dataKey="labelText"
                    position="top"
                    fill={labelTextColor}
                    fontSize={11}
                    fontWeight={700}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Bộ lọc & Tìm kiếm */}
      <section className="rounded-3xl border border-sage-200 bg-white p-4 shadow-sm sm:p-6 dark:border-sage-800 dark:bg-[#131f1a]">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <label htmlFor="case-search" className="sr-only">
              Tìm kiếm theo mã hồ sơ hoặc nội dung
            </label>
            <input
              id="case-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo Mã hồ sơ (VD: AT-9104), tên hoặc từ khóa..."
              className="min-h-[44px] w-full rounded-xl border border-sage-300 bg-white pl-10 pr-4 text-base text-slate-900 placeholder:text-slate-400 focus:border-sage-600 focus:outline-none focus:ring-2 focus:ring-sage-500/30 dark:border-sage-700 dark:bg-[#0f1714] dark:text-slate-100"
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex items-center gap-1.5">
              <Filter className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
              <label htmlFor="filter-risk" className="sr-only">
                Lọc theo mức độ
              </label>
              <select
                id="filter-risk"
                value={riskFilter}
                onChange={(e) => setRiskFilter(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-sage-300 bg-white px-3 text-base text-slate-900 focus:border-sage-600 focus:outline-none sm:w-auto dark:border-sage-700 dark:bg-[#0f1714] dark:text-slate-100"
              >
                <option value="all">Tất cả mức độ</option>
                <option value="red">Mức Đỏ (Khẩn cấp)</option>
                <option value="yellow">Mức Vàng (Quan tâm)</option>
                <option value="green">Mức Xanh (Ổn định)</option>
              </select>
            </div>

            <div>
              <label htmlFor="filter-cat" className="sr-only">
                Lọc theo nhóm vấn đề
              </label>
              <select
                id="filter-cat"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-sage-300 bg-white px-3 text-base text-slate-900 focus:border-sage-600 focus:outline-none sm:w-auto dark:border-sage-700 dark:bg-[#0f1714] dark:text-slate-100"
              >
                <option value="all">Tất cả nhóm vấn đề</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* DANH SÁCH HỒ SƠ: CARD VIEW (< 768px) */}
        <div className="mt-4 space-y-3 md:hidden">
          {filteredCases.length === 0 ? (
            <p className="rounded-xl border border-dashed border-sage-200 py-8 text-center text-sm text-slate-500 dark:border-sage-800 dark:text-slate-400">
              Không tìm thấy hồ sơ nào khớp với bộ lọc hiện tại.
            </p>
          ) : (
            filteredCases.map((item) => {
              const rMeta = RISK_META[item.riskLevel] || RISK_META.green;
              const sMeta = STATUS_META[item.status] || STATUS_META.new;
              const msgCount = (item.messages || []).length;

              return (
                <article
                  key={item.id}
                  className={`rounded-2xl border p-4 transition ${
                    item.riskLevel === 'red'
                      ? 'border-red-300 bg-red-50/40 dark:border-red-800/80 dark:bg-red-950/20'
                      : 'border-sage-200 bg-sage-50/30 dark:border-sage-800 dark:bg-[#101916]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-base font-extrabold text-slate-900 dark:text-slate-50">
                        {item.id}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${rMeta.badgeClass}`}
                      >
                        <span className={`h-2 w-2 rounded-full ${rMeta.dotClass}`} aria-hidden="true" />
                        {rMeta.label}
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${sMeta.badgeClass}`}
                    >
                      {sMeta.label}
                    </span>
                  </div>

                  <p className="mt-2 text-xs font-semibold text-sage-800 dark:text-sage-300">
                    {item.category} · {formatDateTime(item.updatedAt || item.createdAt)}
                  </p>
                  <p className="mt-1.5 line-clamp-3 break-words text-sm text-slate-700 dark:text-slate-200">
                    {item.content}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    {item.layer1Log?.falsePositivePrevented && (
                      <span className="rounded-lg bg-emerald-100 px-2 py-1 font-semibold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
                        Chống báo động giả (Tiếng lóng)
                      </span>
                    )}
                    {item.evidenceImages?.length > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-sky-100 px-2 py-1 font-semibold text-sky-900 dark:bg-sky-950 dark:text-sky-200">
                        <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        {item.evidenceImages.length} ảnh
                      </span>
                    )}
                    {item.identityDisclosure?.consented ? (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-red-100 px-2 py-1 font-semibold text-red-900 dark:bg-red-950 dark:text-red-200">
                        <UserCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Định danh: {item.identityDisclosure.fullName} - Lớp{' '}
                        {item.identityDisclosure.className}
                        {item.identityDisclosure.phone
                          ? ` (${item.identityDisclosure.phone})`
                          : ''}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 px-2 py-1 font-medium text-slate-700 dark:bg-sage-900 dark:text-slate-300">
                        <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                        Ẩn danh
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 px-2 py-1 font-medium text-slate-700 dark:bg-sage-900 dark:text-slate-300">
                      <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                      {msgCount} tin
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedCaseId(item.id)}
                    className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-sage-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-sage-700 dark:bg-sage-500 dark:text-slate-950 dark:hover:bg-sage-400"
                  >
                    <Eye className="h-4 w-4" aria-hidden="true" />
                    Xem phân tích 3 lớp &amp; Phản hồi
                  </button>
                </article>
              );
            })
          )}
        </div>

        {/* DANH SÁCH HỒ SƠ: SEMANTIC TABLE VIEW (>= 768px) */}
        <div
          tabIndex={0}
          role="region"
          aria-label="Bảng danh sách hồ sơ tâm sự ẩn danh"
          className="mt-4 hidden overflow-x-auto rounded-2xl border border-sage-200 md:block dark:border-sage-800"
        >
          <table className="w-full border-collapse text-left text-sm">
            <caption className="sr-only">
              Danh sách hồ sơ tâm sự ẩn danh ưu tiên Mức Đỏ lên đầu
            </caption>
            <thead className="sticky top-0 z-10 bg-sage-50 text-xs uppercase tracking-wide text-slate-700 dark:bg-[#101916] dark:text-slate-300">
              <tr>
                <th scope="col" className="px-4 py-3.5 font-bold">
                  Mã &amp; Mức độ
                </th>
                <th scope="col" className="px-4 py-3.5 font-bold">
                  Nhóm vấn đề &amp; Tóm tắt
                </th>
                <th scope="col" className="px-4 py-3.5 font-bold">
                  Sàng lọc Lớp 1 &amp; 2
                </th>
                <th scope="col" className="px-4 py-3.5 font-bold">
                  Danh tính / Trạng thái
                </th>
                <th scope="col" className="px-4 py-3.5 text-right font-bold">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sage-100 dark:divide-sage-800/80">
              {filteredCases.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-slate-500 dark:text-slate-400"
                  >
                    Không tìm thấy hồ sơ nào khớp với bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                filteredCases.map((item) => {
                  const rMeta = RISK_META[item.riskLevel] || RISK_META.green;
                  const sMeta = STATUS_META[item.status] || STATUS_META.new;
                  const msgCount = (item.messages || []).length;

                  return (
                    <tr
                      key={item.id}
                      className={`transition hover:bg-sage-50/70 dark:hover:bg-sage-950/40 ${
                        item.riskLevel === 'red' ? 'bg-red-50/30 dark:bg-red-950/15' : ''
                      }`}
                    >
                      <th scope="row" className="whitespace-nowrap px-4 py-3.5 align-top font-normal">
                        <div className="font-mono text-sm font-extrabold text-slate-900 dark:text-slate-50">
                          {item.id}
                        </div>
                        <span
                          className={`mt-1 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${rMeta.badgeClass}`}
                        >
                          <span className={`h-2 w-2 rounded-full ${rMeta.dotClass}`} aria-hidden="true" />
                          {rMeta.label}
                        </span>
                        <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                          {formatDateTime(item.updatedAt || item.createdAt)}
                        </div>
                      </th>
                      <td className="max-w-xs px-4 py-3.5 align-top">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-sage-800 dark:text-sage-300">
                          <span>{item.category}</span>
                          {item.evidenceImages?.length > 0 && (
                            <span className="inline-flex items-center gap-1 rounded bg-sky-100 px-1.5 py-0.5 text-[11px] text-sky-900 dark:bg-sky-950 dark:text-sky-200">
                              <ImageIcon className="h-3 w-3" aria-hidden="true" />
                              {item.evidenceImages.length} ảnh
                            </span>
                          )}
                        </div>
                        <p className="mt-1 line-clamp-2 break-words text-sm text-slate-700 dark:text-slate-200">
                          {item.content}
                        </p>
                      </td>
                      <td className="max-w-[230px] px-4 py-3.5 align-top">
                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                          {item.layer1Log?.falsePositivePrevented
                            ? 'Lớp 1: Tiếng lóng (Chống báo động giả)'
                            : item.layer1Log?.contextLabel || 'Đã sàng lọc'}
                        </div>
                        <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                          {item.layer2Assessment?.completed
                            ? `Thang đo Lớp 2: ${item.layer2Assessment.totalScore}/${item.layer2Assessment.maxScore} điểm`
                            : 'Chưa cần mở thang đo Lớp 2'}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 align-top">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${sMeta.badgeClass}`}
                        >
                          {sMeta.label}
                        </span>
                        <div className="mt-1.5 text-xs">
                          {item.identityDisclosure?.consented ? (
                            <div className="space-y-0.5">
                              <span className="inline-flex items-center gap-1 font-semibold text-red-700 dark:text-red-300">
                                <UserCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                Định danh: {item.identityDisclosure.fullName} - Lớp{' '}
                                {item.identityDisclosure.className}
                              </span>
                              {item.identityDisclosure.phone && (
                                <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                                  SĐT/Zalo: {item.identityDisclosure.phone}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                              <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                              Ẩn danh · {msgCount} tin nhắn
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right align-top">
                        <button
                          type="button"
                          onClick={() => setSelectedCaseId(item.id)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-sage-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-sage-700 dark:bg-sage-500 dark:text-slate-950 dark:hover:bg-sage-400"
                        >
                          <Eye className="h-4 w-4" aria-hidden="true" />
                          Chi tiết &amp; Chat
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* MODAL CHI TIẾT HỒ SƠ & PHẢN HỒI 2 CHIỀU */}
      <ModalDialog
        open={Boolean(selectedCase)}
        onClose={() => {
          setSelectedCaseId(null);
          setReplyText('');
        }}
        title={selectedCase ? `Hồ sơ ${selectedCase.id} · ${selectedCase.category}` : 'Chi tiết hồ sơ'}
        subtitle={
          selectedCase
            ? `Tiếp nhận lúc ${formatDateTime(selectedCase.createdAt)} · Cập nhật ${formatDateTime(
                selectedCase.updatedAt
              )}`
            : ''
        }
        maxWidthClass="w-full max-w-3xl"
      >
        {selectedCase && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-sage-50 p-3.5 dark:bg-[#101916]">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
                    (RISK_META[selectedCase.riskLevel] || RISK_META.green).badgeClass
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      (RISK_META[selectedCase.riskLevel] || RISK_META.green).dotClass
                    }`}
                    aria-hidden="true"
                  />
                  {(RISK_META[selectedCase.riskLevel] || RISK_META.green).label}
                </span>
                {selectedCase.layer1Log?.falsePositivePrevented && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Đã lọc báo động giả (Tiếng lóng)
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="case-status-select"
                  className="text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  Trạng thái:
                </label>
                <select
                  id="case-status-select"
                  value={selectedCase.status || 'new'}
                  onChange={(e) => updateCaseStatus(selectedCase.id, e.target.value)}
                  className="min-h-[44px] rounded-xl border border-sage-300 bg-white px-3 text-base text-slate-900 dark:border-sage-700 dark:bg-[#141f1b] dark:text-slate-100"
                >
                  <option value="new">Mới tiếp nhận</option>
                  <option value="in_progress">Đang hỗ trợ</option>
                  <option value="resolved">Đã ổn định</option>
                </select>
              </div>
            </div>

            {/* Nội dung tâm sự & Kho minh chứng có lớp che mờ bảo vệ */}
            <div className="rounded-xl border border-sage-200 bg-white p-4 dark:border-sage-800 dark:bg-[#101916]">
              <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Nội dung tâm sự của học sinh
              </h2>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-900 dark:text-slate-100">
                {selectedCase.content}
              </p>

              {selectedCase.evidenceImages?.length > 0 && (
                <div className="mt-4 border-t border-sage-100 pt-3 dark:border-sage-800">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Kho minh chứng đính kèm ({selectedCase.evidenceImages.length} ảnh · Đã xóa
                      EXIF):
                    </p>
                    <button
                      type="button"
                      onClick={() => setRevealEvidence((v) => !v)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-sage-300 bg-sage-50 px-3 py-1 text-xs font-bold text-sage-800 transition hover:bg-sage-100 dark:border-sage-700 dark:bg-sage-900 dark:text-sage-200"
                    >
                      {revealEvidence ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          Che mờ bảo vệ
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Hiển thị ảnh minh chứng
                        </>
                      )}
                    </button>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-3">
                    {selectedCase.evidenceImages.map((rawItem, idx) => {
                      const item =
                        typeof rawItem === 'string'
                          ? { url: rawItem, type: 'image', name: `minh-chung-${idx + 1}.jpg` }
                          : rawItem;
                      const isVideo = item.type === 'video';
                      return (
                        <div
                          key={idx}
                          className="flex flex-col gap-1.5 rounded-xl border border-sage-300 bg-sage-50/60 p-2 dark:border-sage-700 dark:bg-[#141f1b]"
                        >
                          <div className="relative overflow-hidden rounded-lg">
                            {isVideo ? (
                              <video
                                src={getOptimizedCloudinaryUrl(item.url)}
                                controls={revealEvidence}
                                playsInline
                                preload="metadata"
                                className={`max-h-[60dvh] max-w-full rounded-lg object-contain transition duration-300 ${
                                  revealEvidence ? 'blur-0' : 'h-24 w-32 scale-105 blur-md'
                                }`}
                              />
                            ) : (
                              <button
                                type="button"
                                disabled={!revealEvidence}
                                onClick={() => setLightboxImage(item)}
                                className="block focus-visible:outline-none"
                              >
                                <img
                                  src={getOptimizedCloudinaryUrl(item.url)}
                                  alt={item.name || `Bằng chứng ${idx + 1}`}
                                  className={`h-24 w-24 rounded-lg object-cover transition duration-300 ${
                                    revealEvidence ? 'cursor-zoom-in blur-0' : 'scale-105 blur-md'
                                  }`}
                                />
                              </button>
                            )}
                            {!revealEvidence && (
                              <button
                                type="button"
                                onClick={() => setRevealEvidence(true)}
                                className="absolute inset-0 flex items-center justify-center bg-slate-950/45 text-[11px] font-bold text-white"
                              >
                                Chạm để xem
                              </button>
                            )}
                          </div>
                          {revealEvidence && (
                            <a
                              href={item.url}
                              download={item.name || `minh-chung-${idx + 1}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex min-h-[32px] items-center justify-center gap-1 rounded-lg border border-sage-300 bg-white px-2 text-[11px] font-bold text-sage-800 hover:bg-sage-100 dark:border-sage-700 dark:bg-[#101916] dark:text-sage-200"
                            >
                              <Download className="h-3 w-3" aria-hidden="true" />
                              Tải xuống
                            </a>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Log phân tích Lớp 1 & Điểm Lớp 2 */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-sage-200 bg-sage-50/60 p-3.5 dark:border-sage-800 dark:bg-[#101916]">
                <h2 className="text-xs font-bold uppercase tracking-wide text-sage-800 dark:text-sage-300">
                  Log Lớp 1 – Bộ lọc ngữ cảnh tuổi teen
                </h2>
                <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {selectedCase.layer1Log?.contextLabel}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {selectedCase.layer1Log?.explanation}
                </p>
                {selectedCase.layer1Log?.matchedSlang?.length > 0 && (
                  <p className="mt-2 text-xs text-emerald-800 dark:text-emerald-300">
                    <strong>Tiếng lóng nhận diện:</strong>{' '}
                    {selectedCase.layer1Log.matchedSlang.join(', ')}
                  </p>
                )}
                {selectedCase.layer1Log?.matchedSevereSignals?.length > 0 && (
                  <p className="mt-1.5 text-xs text-red-700 dark:text-red-300">
                    <strong>Tín hiệu nguy cơ cao:</strong>{' '}
                    {selectedCase.layer1Log.matchedSevereSignals.join(', ')}
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-sage-200 bg-sage-50/60 p-3.5 dark:border-sage-800 dark:bg-[#101916]">
                <h2 className="text-xs font-bold uppercase tracking-wide text-sage-800 dark:text-sage-300">
                  Lớp 2 – Thang đo DASS-21/SDQ &amp; AI
                </h2>
                <p className="mt-1.5 text-sm font-bold text-slate-900 dark:text-slate-100">
                  {selectedCase.layer2Assessment?.completed
                    ? `Điểm sàng lọc: ${selectedCase.layer2Assessment.totalScore} / ${selectedCase.layer2Assessment.maxScore} điểm`
                    : 'Không cần kích hoạt bảng hỏi Lớp 2'}
                </p>
                {selectedCase.layer2Assessment?.completed &&
                  selectedCase.layer2Assessment?.answers?.length === 4 && (
                    <ul className="mt-1.5 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                      {LAYER2_QUESTIONS.map((q, idx) => (
                        <li key={q.id} className="flex justify-between gap-2">
                          <span className="truncate">{q.dimension}</span>
                          <strong className="shrink-0 font-mono">
                            {selectedCase.layer2Assessment.answers[idx]}/3
                          </strong>
                        </li>
                      ))}
                    </ul>
                  )}
                <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {selectedCase.layer2Assessment?.aiSummary}
                </p>
              </div>
            </div>

            {/* Trạng thái mở danh tính */}
            <div
              className={`rounded-xl border p-3.5 ${
                selectedCase.identityDisclosure?.consented
                  ? 'border-red-300 bg-red-50/80 dark:border-red-800 dark:bg-red-950/40'
                  : 'border-slate-200 bg-slate-50 dark:border-sage-800 dark:bg-[#101916]'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide">
                {selectedCase.identityDisclosure?.consented ? (
                  <>
                    <UserCheck className="h-4 w-4 text-red-600 dark:text-red-400" aria-hidden="true" />
                    <span className="text-red-900 dark:text-red-200">
                      Học sinh ĐỊNH DANH kín với Tổ tư vấn
                    </span>
                  </>
                ) : (
                  <>
                    <UserX className="h-4 w-4 text-slate-500" aria-hidden="true" />
                    <span className="text-slate-700 dark:text-slate-300">
                      Trạng thái ẨN DANH hoàn toàn
                    </span>
                  </>
                )}
              </div>
              {selectedCase.identityDisclosure?.consented ? (
                <div className="mt-2 grid gap-2 text-sm text-slate-900 sm:grid-cols-3 dark:text-slate-100">
                  <div>
                    <span className="text-xs text-slate-500 dark:text-slate-400">Họ tên: </span>
                    <strong>{selectedCase.identityDisclosure.fullName}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 dark:text-slate-400">Lớp: </span>
                    <strong>{selectedCase.identityDisclosure.className}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 dark:text-slate-400">SĐT/Zalo: </span>
                    <strong>{selectedCase.identityDisclosure.phone || 'Không cung cấp'}</strong>
                  </div>
                </div>
              ) : (
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Học sinh chưa mở danh tính. Tổ tư vấn vẫn có thể trao đổi hỗ trợ 2 chiều qua khung
                  chat Mã bí mật {selectedCase.id} bên dưới.
                </p>
              )}
            </div>

            {/* Ghi chú nội bộ riêng của Tổ tư vấn */}
            <div className="rounded-xl border border-sage-200 bg-sage-50/50 p-3.5 dark:border-sage-800 dark:bg-[#101916]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="counselor-private-notes"
                  className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300"
                >
                  <FileText className="h-4 w-4 text-sage-700 dark:text-sage-300" aria-hidden="true" />
                  Ghi chú nội bộ Tổ tư vấn (Học sinh không nhìn thấy)
                </label>
                {notesSavedBanner && (
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    Đã lưu ghi chú!
                  </span>
                )}
              </div>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <input
                  id="counselor-private-notes"
                  type="text"
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder="Ghi nhận hướng phối hợp GVCN / phụ huynh / theo dõi..."
                  className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-sage-300 bg-white px-3 text-base text-slate-900 dark:border-sage-700 dark:bg-[#0f1714] dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={handleSaveNotes}
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl border border-sage-400 bg-white px-4 text-xs font-bold text-sage-900 hover:bg-sage-100 dark:border-sage-600 dark:bg-[#141f1b] dark:text-sage-200 dark:hover:bg-sage-900"
                >
                  Lưu ghi chú
                </button>
              </div>
            </div>

            {/* Khung chat phản hồi trực tiếp */}
            <div className="flex h-72 flex-col overflow-hidden rounded-xl border border-sage-200 bg-white dark:border-sage-800 dark:bg-[#0f1714]">
              <div className="border-b border-sage-100 bg-sage-50/70 px-3.5 py-2 text-xs font-bold text-sage-900 dark:border-sage-800 dark:bg-[#101916] dark:text-sage-200">
                Hộp thư phản hồi 2 chiều · Gửi trực tiếp tới Mã {selectedCase.id}
              </div>

              <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-3.5">
                {(selectedCase.messages || []).length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    Chưa có tin nhắn phản hồi. Hãy gửi lời động viên hoặc hướng dẫn đầu tiên cho học
                    sinh!
                  </p>
                ) : (
                  (selectedCase.messages || []).map((msg) => {
                    const isCounselor = msg.sender === 'counselor';
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isCounselor ? 'items-end' : 'items-start'}`}
                      >
                        <span className="mb-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {isCounselor ? 'Tổ tư vấn' : 'Học sinh'} · {formatDateTime(msg.createdAt)}
                        </span>
                        <div
                          className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm break-words ${
                            isCounselor
                              ? 'rounded-br-md bg-sage-600 text-white dark:bg-sage-500 dark:text-slate-950'
                              : 'rounded-bl-md border border-sage-200 bg-sage-50 text-slate-900 dark:border-sage-700 dark:bg-[#1a2822] dark:text-slate-100'
                          }`}
                        >
                          {msg.text && <p className="whitespace-pre-wrap break-words">{msg.text}</p>}
                          {msg.attachments?.length > 0 && (
                            <div className="mt-2 space-y-2">
                              {msg.attachments.map((att, idx) =>
                                att.type === 'video' ? (
                                  <video
                                    key={idx}
                                    src={att.url}
                                    controls
                                    playsInline
                                    preload="metadata"
                                    className="max-h-[60dvh] max-w-full rounded-lg object-contain"
                                  />
                                ) : (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() => setLightboxImage(att)}
                                    className="block overflow-hidden rounded-xl"
                                  >
                                    <img
                                      src={att.url}
                                      alt={att.name || 'Ảnh minh chứng'}
                                      className="max-h-44 rounded-xl object-cover transition hover:opacity-90"
                                    />
                                  </button>
                                )
                              )}
                            </div>
                          )}
                          {msg.imageUrl && !msg.attachments?.length && (
                            <button
                              type="button"
                              onClick={() =>
                                setLightboxImage({ url: msg.imageUrl, name: 'Ảnh minh chứng' })
                              }
                              className="mt-2 block overflow-hidden rounded-xl"
                            >
                              <img
                                src={msg.imageUrl}
                                alt="Ảnh bằng chứng"
                                className="max-h-44 rounded-xl object-cover"
                              />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form
                onSubmit={handleSendCounselorReply}
                className="flex shrink-0 items-center gap-2 border-t border-sage-200 bg-sage-50/60 p-2.5 dark:border-sage-800 dark:bg-[#101916]"
              >
                <label htmlFor="counselor-reply-input" className="sr-only">
                  Nhập phản hồi cho học sinh
                </label>
                <input
                  id="counselor-reply-input"
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={`Nhắn phản hồi về mã ${selectedCase.id}...`}
                  className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-sage-300 bg-white px-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-sage-600 focus:outline-none dark:border-sage-700 dark:bg-[#0f1714] dark:text-slate-100"
                />
                <button
                  type="submit"
                  disabled={sending || !replyText.trim()}
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-sage-600 px-4 text-sm font-bold text-white transition hover:bg-sage-700 disabled:opacity-50 dark:bg-sage-500 dark:text-slate-950 dark:hover:bg-sage-400"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Gửi</span>
                </button>
              </form>
            </div>
          </div>
        )}
      </ModalDialog>

      <ModalDialog
        open={Boolean(lightboxImage)}
        onClose={() => setLightboxImage(null)}
        title={lightboxImage?.name || 'Ảnh minh chứng'}
        maxWidthClass="max-w-3xl"
      >
        {lightboxImage && (
          <div className="flex flex-col items-center gap-3">
            <img
              src={getOptimizedCloudinaryUrl(lightboxImage.url)}
              alt={lightboxImage.name || 'Ảnh phóng to'}
              className="max-h-[75dvh] max-w-full rounded-xl object-contain"
            />
            <a
              href={lightboxImage.url}
              download={lightboxImage.name || 'minh-chung'}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-sage-600 px-4 py-2 text-xs font-bold text-white hover:bg-sage-700"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Tải ảnh gốc về máy
            </a>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
