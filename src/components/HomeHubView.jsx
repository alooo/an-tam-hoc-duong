import React from 'react';
import {
  ArrowRight,
  FileCheck2,
  LayoutDashboard,
  Lock,
  MessageSquareHeart,
  PenLine,
  ShieldCheck,
  Wind,
} from 'lucide-react';
import { SCHOOL_CONFIG } from '../services/firebaseConfig';

export default function HomeHubView({ onNavigate, onOpenCounselor }) {
  const cards = [
    {
      id: 'submit',
      title: 'Gửi Tâm sự & Tố giác',
      desc: 'Chia sẻ áp lực học tập, bạo lực học đường (chọn Ẩn danh hoặc Định danh, đính kèm ảnh).',
      icon: PenLine,
      iconBg: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300',
      borderHover: 'hover:border-emerald-400 dark:hover:border-emerald-600',
      onClick: () => onNavigate('submit'),
    },
    {
      id: 'inbox',
      title: 'Hộp thư 2 chiều',
      desc: 'Nhập mã hồ sơ để xem phản hồi và trò chuyện kín với Tổ tư vấn.',
      icon: MessageSquareHeart,
      iconBg: 'bg-sky-100 text-sky-700 dark:bg-sky-950/80 dark:text-sky-300',
      borderHover: 'hover:border-sky-400 dark:hover:border-sky-600',
      onClick: () => onNavigate('inbox'),
    },
    {
      id: 'skills',
      title: 'Thư viện Kỹ năng & Thư giãn',
      desc: 'Bài tập thở 4-7-8 giảm căng thẳng tức thì và cẩm nang ứng phó bạo lực, công kích mạng.',
      icon: Wind,
      iconBg: 'bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300',
      borderHover: 'hover:border-amber-400 dark:hover:border-amber-600',
      onClick: () => onNavigate('skills'),
    },
    {
      id: 'counselor',
      title: 'Góc Tổ Tư vấn (Dành cho Giáo viên)',
      desc: 'Bảng điều khiển tiếp nhận, sàng lọc mức độ nguy cơ và biểu đồ thống kê (mã PIN 1234).',
      icon: LayoutDashboard,
      iconBg: 'bg-violet-100 text-violet-700 dark:bg-violet-950/80 dark:text-violet-300',
      borderHover: 'hover:border-violet-400 dark:hover:border-violet-600',
      onClick: onOpenCounselor,
    },
  ];

  return (
    <div className="mx-auto flex max-w-4xl flex-col justify-center space-y-5 py-2 sm:py-4">
      {/* Phần 1: Compact Calm Hero */}
      <section className="rounded-3xl border border-sage-200/90 bg-white/95 p-5 text-center shadow-sm sm:p-7 dark:border-sage-800/80 dark:bg-[#131f1a]">
        <div className="inline-flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-700 px-3 py-1 text-xs font-semibold text-white dark:bg-sage-500 dark:text-slate-950">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            Ẩn danh hoặc Định danh kín
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sage-200 bg-sage-50/80 px-3 py-1 text-xs font-semibold text-sage-800 dark:border-sage-700 dark:bg-[#101916] dark:text-sage-200">
            <ShieldCheck className="h-3.5 w-3.5 text-sage-600 dark:text-sage-400" aria-hidden="true" />
            {SCHOOL_CONFIG.name}
          </span>
        </div>

        <h1 className="mt-3.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-slate-50">
          An Tâm Học Đường
        </h1>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
          Không gian lắng nghe an toàn, tôn trọng quyền riêng tư giúp học sinh THCS sẻ chia áp lực
          và kết nối kịp thời với Tổ tư vấn tâm lý nhà trường.
        </p>
      </section>

      {/* Phần 2: Lưới 4 Thẻ lớn */}
      <section aria-label="Các chức năng chính" className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={card.onClick}
              className={`group flex min-h-[144px] w-full flex-col justify-between rounded-3xl border border-sage-200/90 bg-white p-5 text-left shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-500 sm:p-6 dark:border-sage-800/80 dark:bg-[#131f1a] ${card.borderHover}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${card.iconBg}`}
                >
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </div>
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-sage-50 text-sage-700 transition group-hover:translate-x-0.5 group-hover:bg-sage-100 dark:bg-[#101916] dark:text-sage-300 dark:group-hover:bg-sage-900">
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>

              <div className="mt-3.5 min-w-0">
                <h2 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg dark:text-slate-50">
                  {card.title}
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {card.desc}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Đường dẫn nhỏ tinh tế tới Minh bạch AI & Bảo mật */}
      <div className="flex justify-center pt-1">
        <button
          type="button"
          onClick={() => onNavigate('transparency')}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-sage-100 hover:text-sage-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-500 dark:text-slate-400 dark:hover:bg-sage-900/50 dark:hover:text-sage-200"
        >
          <FileCheck2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Minh bạch AI &amp; Bảo mật (Phụ lục VI)</span>
        </button>
      </div>
    </div>
  );
}
