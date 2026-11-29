import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronDown,
  Cloud,
  Cpu,
  EyeOff,
  FileCheck2,
  HeartHandshake,
  Image,
  KeyRound,
  Layers,
  Lock,
  MessageSquareHeart,
  Moon,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Wind,
} from 'lucide-react';

const APP_URL = import.meta.env.VITE_APP_URL?.trim() || 'http://localhost:5173/';

const DEMO_SCENARIOS = [
  {
    id: 'slang',
    tabLabel: 'Mẫu 1: Tiếng lóng tuổi teen',
    input:
      '“Đề kiểm tra 1 tiết Toán hôm nay khó muốn chết mất, làm xong câu hình chắc nhảy lầu vì bài kiểm tra quá haha! Em chỉ hơi lo phần hàm số tuần sau thôi ạ.”',
    layer1: 'Nhận diện nói quá học đường (“chết mất vì đề”, “nhảy lầu vì bài kiểm tra”) → Chống báo động giả.',
    layer2: 'Không cần kích hoạt bảng hỏi DASS-21/SDQ.',
    level: 'Mức Xanh · Ổn định',
    badgeClass:
      'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-800',
    action: 'Cấp Mã bí mật + Gợi ý kỹ năng ôn tập & bài tập thở 4-7-8.',
  },
  {
    id: 'exam',
    tabLabel: 'Mẫu 2: Áp lực thi lớp 10',
    input:
      '“Sắp thi chuyển cấp lớp 10 mà điểm thi thử cứ tụt. Hai tuần nay đêm nào em cũng mất ngủ, tim đập nhanh và sợ làm bố mẹ thất vọng.”',
    layer1: 'Phát hiện 4 tín hiệu căng thẳng (rối loạn giấc ngủ, lo âu cơ thể, áp lực thi cử).',
    layer2: 'Kích hoạt 4 câu hỏi DASS-21/SDQ → Tổng điểm 7/12 + Phân tích Hybrid AI.',
    level: 'Mức Vàng · Cần quan tâm',
    badgeClass:
      'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-800',
    action: 'Mở Hộp thư 2 chiều với Tổ tư vấn + Hướng dẫn Pomodoro & Thở 4-7-8.',
  },
  {
    id: 'bullying',
    tabLabel: 'Mẫu 3: Bạo lực học đường',
    input:
      '“Một nhóm bạn liên tục chặn đường giật cặp, lập group chat bêu xấu và đe dọa nếu mách thầy cô sẽ đánh em. Em rất sợ đến trường.”',
    layer1: 'Phát hiện tín hiệu nguy cơ cao (đe dọa trực tiếp + bạo lực mạng có hệ thống).',
    layer2: 'Điểm sàng lọc 11/12 + Kèm ảnh bằng chứng đã xóa EXIF.',
    level: 'Mức Đỏ · Khẩn cấp',
    badgeClass:
      'bg-red-100 text-red-900 border-red-300 dark:bg-red-950/70 dark:text-red-200 dark:border-red-800',
    action: 'Đẩy lên đầu Dashboard Tổ tư vấn + Hiện nút gọi Tổng đài 111 & Tự nguyện mở danh tính.',
  },
];

const FEATURES = [
  {
    icon: KeyRound,
    title: 'Hộp thư Ẩn danh 2 Chiều & PIN SHA-256',
    desc: 'Học sinh không cần tài khoản hay email. Hệ thống cấp Mã bí mật (AT-XXXX) kèm mật khẩu 4 số băm SHA-256 và giới hạn thử sai 5 lần.',
  },
  {
    icon: Layers,
    title: 'Sàng lọc 3 Lớp Chống Báo động Giả',
    desc: 'Lớp 1 lọc tiếng lóng tuổi teen, Lớp 2 kết hợp thang đo DASS-21/SDQ với Hybrid AI (/api/analyze), Lớp 3 định tuyến hỗ trợ chính xác.',
  },
  {
    icon: Cloud,
    title: 'Đồng bộ Realtime Đa thiết bị',
    desc: 'Tích hợp Firebase Firestore onSnapshot: học sinh gửi tâm sự trên điện thoại, cảnh báo Mức Đỏ nổi ngay trên máy chiếu Tổ tư vấn.',
  },
  {
    icon: Image,
    title: 'Ảnh Bằng chứng Tự động Xóa EXIF',
    desc: 'Ảnh chụp tin nhắn bắt nạt được vẽ lại qua Canvas để xóa sạch GPS và thông tin thiết bị trước khi tải lên Cloudinary.',
  },
  {
    icon: BarChart3,
    title: 'Dashboard Tổ tư vấn & Xuất CSV Thông tư 31',
    desc: 'Tự động đẩy Mức Đỏ lên đầu, ghi chú nội bộ riêng tư, biểu đồ trực quan và xuất báo cáo thống kê ẩn danh phục vụ Ban giám hiệu.',
  },
  {
    icon: Wind,
    title: 'Hỗ trợ Tức thì & Giao thức Tổng đài 111',
    desc: 'Mức Xanh/Vàng nhận bài tập thở 4-7-8 mượt mà và kỹ năng ứng xử; Mức Đỏ kích hoạt nút gọi khẩn Tổng đài 111 và hotline nhà trường.',
  },
];

const PLANS = [
  {
    name: 'Trường THCS Cơ bản',
    price: 'Miễn phí',
    period: 'Mã nguồn mở KHKT',
    desc: 'Phù hợp trình diễn KHKT và triển khai nhanh tại 1 trường THCS.',
    features: [
      'Đầy đủ Hộp thư ẩn danh 2 chiều (AT-XXXX)',
      'Bộ lọc 3 lớp Offline Heuristic (Zero-Crash)',
      'Đồng bộ Firebase Firestore & Cloudinary',
      'Bài tập thở 4-7-8 & Giao thức 111',
    ],
    cta: 'Dùng thử ngay',
    highlighted: false,
  },
  {
    name: 'Triển khai Toàn trường',
    price: 'Tùy chỉnh',
    period: 'Theo Thông tư 31/2017',
    desc: 'Tối ưu cho Tổ tư vấn tâm lý trường học vận hành xuyên suốt năm học.',
    features: [
      'Toàn bộ tính năng gói Cơ bản',
      'Hybrid AI Lớp 2 (Gemini 2.5 Flash Serverless)',
      'Cá nhân hóa Tên trường & Hotline Tổ tư vấn',
      'Xuất báo cáo thống kê ẩn danh CSV hàng tháng',
      'Ghi chú nội bộ & Âm báo ca Mức Đỏ realtime',
    ],
    cta: 'Đăng ký tư vấn triển khai',
    highlighted: true,
  },
  {
    name: 'Cụm trường / Phòng GD&ĐT',
    price: 'Liên hệ',
    period: 'Quản trị liên thông',
    desc: 'Dành cho Phòng GD&ĐT theo dõi xu hướng sức khỏe tâm lý học đường diện rộng.',
    features: [
      'Tổng hợp biểu đồ ẩn danh đa trường',
      'Phân quyền Tổ tư vấn theo từng đơn vị',
      'Tập huấn quy trình ứng phó Mức Đỏ',
      'Hỗ trợ hạ tầng & Security Rules chuyên sâu',
    ],
    cta: 'Liên hệ Phòng Dự án',
    highlighted: false,
  },
];

const FAQS = [
  {
    q: 'Học sinh có bị lộ danh tính hay địa chỉ IP khi gửi tâm sự không?',
    a: 'Không. Ứng dụng không yêu cầu đăng nhập, không thu thập IP/GPS. Trình duyệt học sinh cũng bị cô lập hoàn toàn, không tải danh sách hồ sơ của bạn khác. Ngay cả ở Mức Đỏ, thông tin Tên/Lớp chỉ hiển thị nếu học sinh chủ động tick đồng ý tự nguyện.',
  },
  {
    q: 'Hệ thống có thay thế bác sĩ hoặc chẩn đoán y khoa không?',
    a: 'Không. Như đã công bố rõ tại trang Minh bạch AI (Phụ lục VI), An Tâm Học Đường chỉ là công cụ sàng lọc sớm nguy cơ và kết nối hỗ trợ tâm lý học đường, không thay thế chẩn đoán y khoa hay chuyên gia lâm sàng.',
  },
  {
    q: 'Nếu trường mất mạng hoặc chưa gắn khóa AI thì ứng dụng có bị lỗi không?',
    a: 'Không. Hệ thống áp dụng kiến trúc Zero-Crash Fallback: tự động chuyển về bộ chấm điểm nội bộ offline ở Lớp 2 và Local Demo Mode khi không có kết nối Firebase.',
  },
  {
    q: 'Làm sao Ban giám khảo hoặc giáo viên kiểm thử nhanh đa thiết bị?',
    a: 'Trong ứng dụng chính có nút “Mã QR Demo” tạo mã QR SVG trực tiếp để quét từ điện thoại, cùng 3 tình huống mẫu thử nhanh và mã PIN Tổ tư vấn mặc định 1234.',
  },
];

function getSystemPrefersDark() {
  return Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
}

function getEffectiveDark() {
  try {
    const stored = localStorage.getItem('color-scheme');
    if (stored === 'dark') return true;
    if (stored === 'light') return false;
  } catch {}
  return getSystemPrefersDark();
}

export default function App() {
  const [isDark, setIsDark] = useState(() => getEffectiveDark());
  const [activeScenarioId, setActiveScenarioId] = useState('slang');
  const [schoolName, setSchoolName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [submittedDemo, setSubmittedDemo] = useState(false);

  useEffect(() => {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.content = isDark ? 'dark' : 'light';
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const toggleDark = () => {
    const next = !isDark;
    setIsDark(next);
    try {
      localStorage.setItem('color-scheme', next ? 'dark' : 'light');
    } catch {}
  };

  const activeScenario =
    DEMO_SCENARIOS.find((s) => s.id === activeScenarioId) || DEMO_SCENARIOS[0];

  const handleRequestSubmit = (e) => {
    e.preventDefault();
    if (!schoolName.trim() || !contactEmail.trim()) return;
    setSubmittedDemo(true);
  };

  return (
    <div className="min-h-[100dvh] w-full overflow-x-clip bg-sage-50 text-slate-900 dark:bg-[#0f1714] dark:text-slate-100">
      {/* ==================== STICKY NAVBAR ==================== */}
      <header className="sticky top-0 z-30 border-b border-sage-200/80 bg-white/90 backdrop-blur-md dark:border-sage-800/80 dark:bg-[#121c18]/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <a href="#" className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sage-600 text-white shadow-sm dark:bg-sage-500 dark:text-slate-950">
              <HeartHandshake className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <span className="block truncate text-base font-extrabold text-slate-900 dark:text-slate-50">
                An Tâm Học Đường
              </span>
              <span className="hidden truncate text-[11px] font-medium text-sage-700 sm:block dark:text-sage-300">
                Dự án KHKT Cấp THCS
              </span>
            </div>
          </a>

          <nav aria-label="Điều hướng landing page" className="hidden items-center gap-6 md:flex">
            <a
              href="#three-layer"
              className="text-sm font-semibold text-slate-700 transition hover:text-sage-700 dark:text-slate-300 dark:hover:text-sage-300"
            >
              Công nghệ 3 Lớp
            </a>
            <a
              href="#features"
              className="text-sm font-semibold text-slate-700 transition hover:text-sage-700 dark:text-slate-300 dark:hover:text-sage-300"
            >
              Tính năng
            </a>
            <a
              href="#plans"
              className="text-sm font-semibold text-slate-700 transition hover:text-sage-700 dark:text-slate-300 dark:hover:text-sage-300"
            >
              Triển khai
            </a>
            <a
              href="#faq"
              className="text-sm font-semibold text-slate-700 transition hover:text-sage-700 dark:text-slate-300 dark:hover:text-sage-300"
            >
              Hỏi đáp
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={toggleDark}
              aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-sage-200 bg-sage-50 text-slate-700 transition hover:bg-sage-100 dark:border-sage-700 dark:bg-sage-950 dark:text-amber-300 dark:hover:bg-sage-900"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <a
              href={APP_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-sage-600 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-sage-700 dark:bg-sage-500 dark:text-slate-950 dark:hover:bg-sage-400"
            >
              <span>Mở Web App</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </header>

      <main>
        {/* ==================== HERO SECTION ==================== */}
        <section className="mx-auto max-w-6xl px-4 pb-14 pt-10 sm:px-6 sm:pt-16 lg:pb-20">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-sage-300 bg-white px-3.5 py-1.5 text-xs font-bold text-sage-800 shadow-sm dark:border-sage-700 dark:bg-[#141f1b] dark:text-sage-200">
                <ShieldCheck className="h-4 w-4 text-sage-600 dark:text-sage-400" aria-hidden="true" />
                Sổ tay Tâm lý &amp; Phòng chống Bạo lực học đường Ẩn danh 2 Chiều
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl dark:text-slate-50">
                Lắng nghe ẩn danh, sàng lọc thông minh, bảo vệ học sinh{' '}
                <span className="text-sage-600 dark:text-sage-400">kịp thời</span>
              </h1>

              <p className="text-base leading-relaxed text-slate-700 sm:text-lg dark:text-slate-300">
                Giải pháp SaaS học đường kết hợp <strong>thuật toán sàng lọc 3 lớp</strong> (lọc
                tiếng lóng tuổi teen + thang đo DASS-21/SDQ + Hybrid AI) và{' '}
                <strong>hộp thư ẩn danh 2 chiều</strong> đồng bộ thời gian thực cho trường THCS.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={APP_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-sage-600 px-6 py-3 text-base font-bold text-white shadow-md transition hover:bg-sage-700 dark:bg-sage-500 dark:text-slate-950 dark:hover:bg-sage-400"
                >
                  <span>Trải nghiệm Web App ngay</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="#three-layer"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-sage-300 bg-white px-5 py-3 text-base font-semibold text-slate-800 transition hover:bg-sage-100 dark:border-sage-700 dark:bg-[#141f1b] dark:text-slate-100 dark:hover:bg-sage-900"
                >
                  Xem mô phỏng 3 lớp
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Lock className="h-4 w-4 text-sage-600 dark:text-sage-400" aria-hidden="true" />
                  100% không lưu IP
                </span>
                <span className="flex items-center gap-1.5">
                  <KeyRound className="h-4 w-4 text-sage-600 dark:text-sage-400" aria-hidden="true" />
                  Mã hóa PIN SHA-256
                </span>
                <span className="flex items-center gap-1.5">
                  <PhoneCall className="h-4 w-4 text-red-600 dark:text-red-400" aria-hidden="true" />
                  Kết nối Tổng đài 111
                </span>
              </div>
            </div>

            {/* Product Preview Card */}
            <div className="lg:col-span-6">
              <div className="rounded-3xl border border-sage-200 bg-white p-5 shadow-xl sm:p-6 dark:border-sage-800 dark:bg-[#141f1b]">
                <div className="flex items-center justify-between border-b border-sage-100 pb-3 dark:border-sage-800">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Đồng bộ Realtime · Firebase Firestore
                    </span>
                  </div>
                  <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-bold text-red-800 dark:bg-red-950 dark:text-red-200">
                    Ưu tiên Mức Đỏ
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  <div className="rounded-2xl border border-red-200 bg-red-50/70 p-3.5 dark:border-red-900 dark:bg-red-950/30">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-extrabold text-red-900 dark:text-red-200">
                        AT-9104 · Bạo lực học đường
                      </span>
                      <span className="font-semibold text-red-700 dark:text-red-300">
                        Điểm Lớp 2: 11/12
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                      “Nhóm bạn khối trên hay chặn đường giật cặp sau giờ tan học và đe dọa...”
                    </p>
                  </div>

                  <div className="rounded-2xl border border-sage-200 bg-sage-50/70 p-3.5 dark:border-sage-800 dark:bg-[#101916]">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-sage-800 dark:text-sage-300">
                      <MessageSquareHeart className="h-4 w-4" aria-hidden="true" />
                      Phản hồi kín đáo 2 chiều từ Tổ tư vấn
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                      “Cô đã nhận được chia sẻ của em. Chiều nay tan học em đi cổng chính cùng cô
                      trực ban nhé, mọi thông tin đều được giữ bí mật tuyệt đối.”
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                    <div className="rounded-xl bg-sage-50 p-2.5 dark:bg-[#101916]">
                      <p className="text-lg font-extrabold text-sage-700 dark:text-sage-300">3 Lớp</p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">Sàng lọc chuẩn</p>
                    </div>
                    <div className="rounded-xl bg-sage-50 p-2.5 dark:bg-[#101916]">
                      <p className="text-lg font-extrabold text-emerald-700 dark:text-emerald-300">
                        0đ
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">Chi phí cho HS</p>
                    </div>
                    <div className="rounded-xl bg-sage-50 p-2.5 dark:bg-[#101916]">
                      <p className="text-lg font-extrabold text-red-600 dark:text-red-400">24/7</p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">Nút gọi 111</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== INTERACTIVE 3-LAYER DEMO ==================== */}
        <section
          id="three-layer"
          className="border-y border-sage-200/80 bg-white py-14 sm:py-16 dark:border-sage-800 dark:bg-[#121c18]"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sage-700 dark:text-sage-300">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Trải nghiệm tương tác
              </span>
              <h2 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-slate-50">
                Thuật toán Sàng lọc 3 Lớp hoạt động như thế nào?
              </h2>
              <p className="mt-2 text-sm text-slate-600 sm:text-base dark:text-slate-300">
                Chọn một tình huống thực tế của học sinh THCS bên dưới để xem cách hệ thống phân
                biệt tiếng lóng và kích hoạt cảnh báo đúng mức độ.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              {DEMO_SCENARIOS.map((s) => {
                const active = s.id === activeScenarioId;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveScenarioId(s.id)}
                    className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-bold transition ${
                      active
                        ? 'border-sage-600 bg-sage-600 text-white shadow-sm dark:border-sage-400 dark:bg-sage-500 dark:text-slate-950'
                        : 'border-sage-200 bg-sage-50 text-slate-800 hover:bg-sage-100 dark:border-sage-800 dark:bg-[#101916] dark:text-slate-200 dark:hover:bg-sage-900'
                    }`}
                  >
                    {s.tabLabel}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 rounded-2xl border border-sage-200 bg-sage-50/60 p-5 sm:p-6 dark:border-sage-800 dark:bg-[#101916]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Tâm sự đầu vào của học sinh
                </span>
                <span
                  className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${activeScenario.badgeClass}`}
                >
                  {activeScenario.level}
                </span>
              </div>
              <p className="mt-2 text-base font-medium italic text-slate-900 dark:text-slate-100">
                {activeScenario.input}
              </p>

              <div className="mt-5 grid gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-sage-200 bg-white p-4 dark:border-sage-800 dark:bg-[#141f1b]">
                  <p className="text-xs font-bold text-sage-700 dark:text-sage-300">
                    Lớp 1 · Ngữ cảnh tuổi teen
                  </p>
                  <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300">
                    {activeScenario.layer1}
                  </p>
                </div>
                <div className="rounded-xl border border-sage-200 bg-white p-4 dark:border-sage-800 dark:bg-[#141f1b]">
                  <p className="text-xs font-bold text-sage-700 dark:text-sage-300">
                    Lớp 2 · DASS-21/SDQ + AI
                  </p>
                  <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300">
                    {activeScenario.layer2}
                  </p>
                </div>
                <div className="rounded-xl border border-sage-200 bg-white p-4 dark:border-sage-800 dark:bg-[#141f1b]">
                  <p className="text-xs font-bold text-sage-700 dark:text-sage-300">
                    Lớp 3 · Phản hồi &amp; Bảo vệ
                  </p>
                  <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300">
                    {activeScenario.action}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== FEATURES GRID ==================== */}
        <section id="features" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-sage-700 dark:text-sage-300">
              Kiến trúc toàn diện
            </span>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-slate-50">
              Thiết kế riêng cho môi trường THCS &amp; Tổ tư vấn học đường
            </h2>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <article
                  key={feat.title}
                  className="rounded-2xl border border-sage-200 bg-white p-5 shadow-sm transition hover:border-sage-400 dark:border-sage-800 dark:bg-[#141f1b] dark:hover:border-sage-600"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sage-100 text-sage-700 dark:bg-sage-900 dark:text-sage-200">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-slate-50">
                    {feat.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {feat.desc}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* ==================== PRIVACY & ETHICS BANNER ==================== */}
        <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
          <div className="rounded-3xl border border-sage-200 bg-gradient-to-br from-sage-100/80 via-white to-emerald-50/70 p-6 sm:p-8 dark:border-sage-800 dark:from-sage-950/70 dark:via-[#141f1b] dark:to-[#101916]">
            <div className="grid items-center gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-600 px-3 py-1 text-xs font-bold text-white dark:bg-sage-500 dark:text-slate-950">
                  <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Tuân thủ Phụ lục VI KHKT &amp; Thông tư 31/2017/TT-BGDĐT
                </span>
                <h2 className="mt-3 text-2xl font-extrabold text-slate-900 dark:text-slate-50">
                  Minh bạch AI &amp; Bảo vệ Quyền riêng tư từ gốc
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  Hệ thống chỉ đóng vai trò hỗ trợ sàng lọc sớm — <strong>không thay thế chẩn đoán y khoa</strong>.
                  Mọi quyết định phân loại đều kèm giải thích minh bạch, dữ liệu giữa học sinh được
                  cô lập hoàn toàn và ảnh bằng chứng luôn được xóa EXIF trước khi lưu.
                </p>
              </div>
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center gap-2 rounded-xl bg-white p-3 text-xs font-bold text-slate-800 ring-1 ring-sage-200 dark:bg-[#101916] dark:text-slate-200 dark:ring-sage-800">
                  <EyeOff className="h-4 w-4 text-sage-600 dark:text-sage-400" aria-hidden="true" />
                  Cô lập dữ liệu phía Học sinh
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-white p-3 text-xs font-bold text-slate-800 ring-1 ring-sage-200 dark:bg-[#101916] dark:text-slate-200 dark:ring-sage-800">
                  <Cpu className="h-4 w-4 text-sage-600 dark:text-sage-400" aria-hidden="true" />
                  Explainable AI + Fallback Offline
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-white p-3 text-xs font-bold text-slate-800 ring-1 ring-sage-200 dark:bg-[#101916] dark:text-slate-200 dark:ring-sage-800">
                  <ShieldAlert className="h-4 w-4 text-red-600 dark:text-red-400" aria-hidden="true" />
                  Tự nguyện mở danh tính (Opt-in)
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== PRICING / DEPLOYMENT TIERS ==================== */}
        <section
          id="plans"
          className="border-t border-sage-200/80 bg-white py-14 sm:py-16 dark:border-sage-800 dark:bg-[#121c18]"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-sage-700 dark:text-sage-300">
                Mô hình triển khai cho Nhà trường
              </span>
              <h2 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-slate-50">
                Sẵn sàng từ phòng thi KHKT đến triển khai thực tế
              </h2>
            </div>

            <div className="mt-10 grid gap-6 lg:grid-cols-3">
              {PLANS.map((plan) => (
                <div
                  key={plan.name}
                  className={`flex flex-col justify-between rounded-2xl border p-6 ${
                    plan.highlighted
                      ? 'border-sage-600 bg-sage-50/70 shadow-lg ring-2 ring-sage-500/20 dark:border-sage-400 dark:bg-[#14231c]'
                      : 'border-sage-200 bg-white dark:border-sage-800 dark:bg-[#141f1b]'
                  }`}
                >
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-50">
                      {plan.name}
                    </h3>
                    <div className="mt-3 flex items-baseline gap-2">
                      <span className="text-3xl font-extrabold text-sage-700 dark:text-sage-300">
                        {plan.price}
                      </span>
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        / {plan.period}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{plan.desc}</p>

                    <ul className="mt-5 space-y-2.5 text-sm text-slate-700 dark:text-slate-200">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <Check
                            className="mt-0.5 h-4 w-4 shrink-0 text-sage-600 dark:text-sage-400"
                            aria-hidden="true"
                          />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <a
                    href={plan.highlighted ? '#contact' : APP_URL}
                    target={plan.highlighted ? undefined : '_blank'}
                    rel={plan.highlighted ? undefined : 'noreferrer'}
                    className={`mt-6 inline-flex min-h-[46px] w-full items-center justify-center rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                      plan.highlighted
                        ? 'bg-sage-600 text-white hover:bg-sage-700 dark:bg-sage-500 dark:text-slate-950 dark:hover:bg-sage-400'
                        : 'border border-sage-300 bg-white text-slate-800 hover:bg-sage-100 dark:border-sage-700 dark:bg-[#101916] dark:text-slate-100 dark:hover:bg-sage-900'
                    }`}
                  >
                    {plan.cta}
                  </a>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ==================== FAQ ==================== */}
        <section id="faq" className="mx-auto max-w-4xl px-4 py-14 sm:px-6 sm:py-16">
          <h2 className="text-center text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-slate-50">
            Câu hỏi thường gặp
          </h2>
          <div className="mt-8 space-y-3">
            {FAQS.map((item) => (
              <details
                key={item.q}
                className="group rounded-2xl border border-sage-200 bg-white p-4 shadow-sm dark:border-sage-800 dark:bg-[#141f1b]"
              >
                <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 text-base font-bold text-slate-900 dark:text-slate-50">
                  <span>{item.q}</span>
                  <ChevronDown
                    className="h-5 w-5 shrink-0 text-sage-600 transition group-open:rotate-180 dark:text-sage-400"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* ==================== DEMO / SCHOOL CONTACT CTA ==================== */}
        <section id="contact" className="mx-auto max-w-4xl px-4 pb-16 sm:px-6">
          <div className="rounded-3xl border border-sage-200 bg-white p-6 shadow-md sm:p-8 dark:border-sage-800 dark:bg-[#141f1b]">
            <div className="text-center">
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-slate-50">
                Đăng ký dùng thử cho Trường học của bạn
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                Để lại thông tin để nhận bộ cấu hình tên trường, hotline riêng và hướng dẫn triển
                khai cho Tổ tư vấn.
              </p>
            </div>

            {submittedDemo ? (
              <div className="mt-6 flex flex-col items-center rounded-2xl bg-emerald-50 p-6 text-center dark:bg-emerald-950/50">
                <CheckCircle2
                  className="h-10 w-10 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <p className="mt-3 text-base font-bold text-emerald-900 dark:text-emerald-100">
                  Đã ghi nhận yêu cầu của {schoolName}!
                </p>
                <p className="mt-1 text-sm text-emerald-800 dark:text-emerald-200">
                  Trong thời gian chờ, bạn có thể trải nghiệm trực tiếp Web App ngay bây giờ.
                </p>
                <a
                  href={APP_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-sage-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-sage-700"
                >
                  Mở Web App ngay
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            ) : (
              <form
                onSubmit={handleRequestSubmit}
                className="mt-6 grid gap-3 sm:grid-cols-3"
              >
                <input
                  type="text"
                  required
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder="Tên trường THCS *"
                  className="min-h-[46px] rounded-xl border border-sage-300 bg-white px-4 text-base text-slate-900 focus:border-sage-600 focus:outline-none dark:border-sage-700 dark:bg-[#0f1714] dark:text-slate-100"
                />
                <input
                  type="email"
                  required
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="Email thầy/cô phụ trách *"
                  className="min-h-[46px] rounded-xl border border-sage-300 bg-white px-4 text-base text-slate-900 focus:border-sage-600 focus:outline-none dark:border-sage-700 dark:bg-[#0f1714] dark:text-slate-100"
                />
                <button
                  type="submit"
                  className="min-h-[46px] rounded-xl bg-sage-600 px-5 text-sm font-bold text-white transition hover:bg-sage-700 dark:bg-sage-500 dark:text-slate-950 dark:hover:bg-sage-400"
                >
                  Nhận bản triển khai
                </button>
              </form>
            )}
          </div>
        </section>
      </main>

      {/* ==================== FOOTER ==================== */}
      <footer className="border-t border-sage-200 bg-white py-8 text-xs text-slate-600 dark:border-sage-800 dark:bg-[#121c18] dark:text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-center sm:flex-row sm:px-6 sm:text-left">
          <p>
            <strong className="text-slate-900 dark:text-slate-100">An Tâm Học Đường</strong> · Dự án
            KHKT cấp THCS. Hỗ trợ sàng lọc sớm, không thay thế chẩn đoán y khoa.
          </p>
          <p className="font-semibold text-red-700 dark:text-red-300">
            Khẩn cấp 24/7: Tổng đài Quốc gia Bảo vệ Trẻ em 111
          </p>
        </div>
      </footer>
    </div>
  );
}
