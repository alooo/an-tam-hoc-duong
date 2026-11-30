import React, { useState } from 'react';
import { BookOpen, HeartHandshake, PhoneCall, ShieldAlert } from 'lucide-react';
import { CATEGORIES, COPING_GUIDES } from '../utils/riskAnalyzer';
import { SCHOOL_CONFIG } from '../services/firebaseConfig';
import BreathingExercise from './BreathingExercise';

export default function SkillsLibraryView() {
  const [selectedCategory, setSelectedCategory] = useState(CATEGORIES[1]); // Mặc định Bạo lực học đường / công kích mạng
  const activeGuide = COPING_GUIDES[selectedCategory] || COPING_GUIDES['Tâm sự khác'];
  const cleanHotlineTel = SCHOOL_CONFIG.hotline.replace(/[^\d+]/g, '') || '111';

  return (
    <div className="space-y-6">
      {/* Header trang Thư viện Kỹ năng */}
      <section className="rounded-3xl border border-sage-200 bg-gradient-to-br from-amber-50/70 via-white to-sage-50 p-5 shadow-sm sm:p-6 dark:border-sage-800 dark:from-[#17211b] dark:via-[#131f1a] dark:to-[#101916]">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-sage-800 dark:text-sage-300">
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          Thư viện Kỹ năng &amp; Thư giãn tức thì
        </div>
        <h1 className="mt-2 text-xl font-extrabold text-slate-900 sm:text-2xl dark:text-slate-50">
          Chăm sóc cảm xúc &amp; Cẩm nang ứng phó học đường
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Thực hành bài tập thở 4-7-8 giúp hạ nhịp tim ngay lập tức và xem hướng dẫn ứng phó theo
          từng tình huống.
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Cột 1: Bài tập thở 4-7-8 */}
        <div className="lg:col-span-5">
          <BreathingExercise />
        </div>

        {/* Cột 2: Cẩm nang ứng phó theo chủ đề */}
        <section className="rounded-3xl border border-sage-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-7 dark:border-sage-800 dark:bg-[#131f1a]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sage-100 text-sage-700 dark:bg-sage-900 dark:text-sage-200">
              <HeartHandshake className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-50">
                Cẩm nang kỹ năng ứng phó
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Chọn chủ đề em đang quan tâm
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`inline-flex min-h-[44px] items-center rounded-xl border px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                    active
                      ? 'border-sage-600 bg-sage-600 text-white shadow-sm dark:border-sage-400 dark:bg-sage-500 dark:text-slate-950'
                      : 'border-sage-200 bg-sage-50/70 text-slate-800 hover:bg-sage-100 dark:border-sage-800 dark:bg-[#101916] dark:text-slate-200 dark:hover:bg-sage-900/60'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="mt-5 rounded-2xl border border-sage-200 bg-sage-50/60 p-4 sm:p-5 dark:border-sage-800 dark:bg-[#101916]">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
              {activeGuide.title}
            </h3>
            <ul className="mt-3 space-y-2.5">
              {activeGuide.tips.map((tip, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 rounded-xl bg-white p-3 text-sm text-slate-800 shadow-sm dark:bg-[#131f1a] dark:text-slate-200"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sage-600 text-xs font-bold text-white dark:bg-sage-500 dark:text-slate-950">
                    {idx + 1}
                  </span>
                  <span className="min-w-0 break-words">{tip}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Kênh hỗ trợ khẩn cấp 111 */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50/80 p-4 dark:border-red-900 dark:bg-red-950/30">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="h-5 w-5 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
              <p className="text-xs font-semibold text-red-900 dark:text-red-200">
                Cần hỗ trợ khẩn cấp? Gọi miễn phí 24/7:
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href="tel:111"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-red-700"
              >
                <PhoneCall className="h-4 w-4" aria-hidden="true" />
                Tổng đài 111
              </a>
              <a
                href={`tel:${cleanHotlineTel}`}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-500 bg-white px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-50 dark:bg-[#141f1b] dark:text-red-200"
              >
                <PhoneCall className="h-4 w-4" aria-hidden="true" />
                {SCHOOL_CONFIG.hotline}
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
