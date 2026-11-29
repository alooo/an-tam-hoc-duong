import React from 'react';
import {
  AlertCircle,
  BookOpenCheck,
  Cpu,
  Database,
  EyeOff,
  FileCheck2,
  Image,
  KeyRound,
  Layers,
  Lock,
  Scale,
  ShieldCheck,
} from 'lucide-react';

export default function TransparencyView() {
  return (
    <div className="space-y-6">
      {/* Hero Banner Phụ lục VI */}
      <section className="rounded-3xl border border-sage-200 bg-gradient-to-br from-sage-100/90 via-white to-emerald-50/70 p-6 shadow-sm sm:p-8 dark:border-sage-800 dark:from-sage-950/80 dark:via-[#131f1a] dark:to-[#101916]">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-600 px-3.5 py-1 text-xs font-bold text-white dark:bg-sage-500 dark:text-slate-950">
          <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
          Phụ lục VI – Báo cáo Minh bạch AI &amp; Đạo đức Nghiên cứu KHKT
        </span>
        <h1 className="mt-3.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
          Minh bạch Thuật toán Sàng lọc 3 Lớp &amp; Bảo mật Quyền riêng tư
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-700 sm:text-base dark:text-slate-300">
          Công bố đầy đủ nguyên lý xử lý dữ liệu 2 chế độ (Ẩn danh &amp; Định danh kín), cơ chế
          chống báo động giả tiếng lóng tuổi teen, mã hóa PIN SHA-256, xử lý ảnh xóa EXIF và giới
          hạn trách nhiệm khoa học.
        </p>
      </section>

      {/* Tuyên bố giới hạn y khoa nổi bật */}
      <section className="rounded-2xl border-2 border-amber-300 bg-amber-50/95 p-5 shadow-sm dark:border-amber-800 dark:bg-amber-950/40">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-200/80 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200">
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-extrabold text-amber-950 dark:text-amber-100">
              Tuyên bố giới hạn trách nhiệm khoa học (Không thay thế chẩn đoán y khoa)
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-amber-900 dark:text-amber-200">
              Hệ thống <strong>An Tâm Học Đường</strong> chỉ đóng vai trò công cụ{' '}
              <strong>hỗ trợ sàng lọc sớm nguy cơ tâm lý – bạo lực học đường</strong> và làm cầu
              nối an toàn tới Tổ tư vấn tâm lý nhà trường / Tổng đài Quốc gia 111. Kết quả phân loại
              (Mức Xanh / Vàng / Đỏ) <strong>không phải là chẩn đoán y khoa</strong> và không thay
              thế bác sĩ chuyên khoa tâm thần hay chuyên gia tâm lý lâm sàng.
            </p>
          </div>
        </div>
      </section>

      {/* Kiến trúc 3 lớp */}
      <section className="rounded-3xl border border-sage-200 bg-white p-5 shadow-sm sm:p-6 dark:border-sage-800 dark:bg-[#131f1a]">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-100 text-sage-700 dark:bg-sage-900 dark:text-sage-300">
            <Layers className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-50">
            1. Nguyên lý hoạt động của Thuật toán Sàng lọc 3 Lớp
          </h2>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <article className="rounded-2xl border border-sage-200 bg-sage-50/70 p-5 dark:border-sage-800 dark:bg-[#101916]">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 text-sm font-extrabold text-white">
              1
            </span>
            <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-slate-50">
              Lớp 1: Bộ lọc Ngữ cảnh Tuổi teen
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              Phân biệt cách nói quá quen thuộc của học sinh THCS (
              <em>&ldquo;chết mất vì đề Toán&rdquo;</em>,{' '}
              <em>&ldquo;nhảy lầu vì bài kiểm tra&rdquo;</em>) với tín hiệu tự hại/viết tắt (
              <code>44</code>, <code>t.t</code>) hoặc bạo lực thực sự. Mọi quyết định đều ghi Log
              giải thích cho Tổ tư vấn.
            </p>
          </article>

          <article className="rounded-2xl border border-sage-200 bg-sage-50/70 p-5 dark:border-sage-800 dark:bg-[#101916]">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500 text-sm font-extrabold text-slate-950">
              2
            </span>
            <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-slate-50">
              Lớp 2: Thang đo Tâm lý + Hybrid AI
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              Khi Lớp 1 phát hiện dấu hiệu căng thẳng hoặc bạo lực, hệ thống mở 4 câu hỏi nhanh rút
              gọn từ thang đo <strong>DASS-21 &amp; SDQ</strong> (0–3 điểm/câu), kết hợp Hybrid AI (
              <code>/api/analyze</code>) và bộ chấm điểm nội bộ dự phòng offline.
            </p>
          </article>

          <article className="rounded-2xl border border-sage-200 bg-sage-50/70 p-5 dark:border-sage-800 dark:bg-[#101916]">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-red-600 text-sm font-extrabold text-white">
              3
            </span>
            <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-slate-50">
              Lớp 3: Hộp thư 2 Chiều &amp; Giao thức 111
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              Cấp Mã bí mật (<code>AT-XXXX</code>) kèm PIN 4 số băm SHA-256. Học sinh Mức Xanh/Vàng
              nhận kỹ năng ứng xử &amp; bài thở 4-7-8; Mức Đỏ hiển thị nút gọi Tổng đài 111 và đẩy
              cảnh báo realtime lên Dashboard Tổ tư vấn.
            </p>
          </article>
        </div>
      </section>

      {/* Cam kết Quyền riêng tư & Bảo mật */}
      <section className="rounded-3xl border border-sage-200 bg-white p-5 shadow-sm sm:p-6 dark:border-sage-800 dark:bg-[#131f1a]">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-100 text-sage-700 dark:bg-sage-900 dark:text-sage-300">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-50">
            2. Cơ chế Bảo vệ Quyền riêng tư &amp; Bảo mật Dữ liệu (Privacy by Design)
          </h2>
        </div>

        <div className="mt-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: EyeOff,
              title: 'Cô lập dữ liệu phía Học sinh',
              desc: 'Trình duyệt học sinh không tải danh sách hồ sơ của bạn khác; chỉ Tổ tư vấn sau khi xác thực PIN mới đồng bộ bảng điều khiển.',
            },
            {
              icon: KeyRound,
              title: 'Băm PIN SHA-256 & Chống dò mã',
              desc: 'Mật khẩu phụ 4 số được băm một chiều SHA-256 kèm muối theo Mã hồ sơ; giới hạn tối đa 5 lần thử sai trước khi tạm khóa 30 giây.',
            },
            {
              icon: Image,
              title: 'Kho minh chứng xóa EXIF & Che mờ',
              desc: 'Ảnh đính kèm được vẽ lại qua Canvas để xóa GPS/tên máy trước khi lưu Cloudinary, đồng thời được che mờ mặc định trên Dashboard.',
            },
            {
              icon: Lock,
              title: '2 Chế độ Ẩn danh / Định danh kín',
              desc: 'Học sinh có thể giữ ẩn danh 100% hoặc chủ động chia sẻ Họ tên/Lớp/SĐT riêng cho thầy cô Tổ tư vấn hỗ trợ trực tiếp.',
            },
            {
              icon: Cpu,
              title: 'AI Giải thích được (Explainable AI)',
              desc: 'Mọi hồ sơ đều lưu lý do phân loại minh bạch (từ khóa ngữ cảnh, điểm thang đo) và giữ khóa AI phía server (/api/analyze).',
            },
            {
              icon: Database,
              title: 'Đồng bộ Thời gian thực & Zero-Crash',
              desc: 'Sử dụng Firebase Firestore (onSnapshot) cập nhật tức thì và tự động chuyển sang Local Demo Mode khi ngoại tuyến.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-2xl border border-sage-100 bg-sage-50/60 p-4 dark:border-sage-800/80 dark:bg-[#101916]"
              >
                <Icon
                  className="mt-0.5 h-5 w-5 shrink-0 text-sage-700 dark:text-sage-300"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Cơ sở khoa học & pháp lý */}
      <section className="rounded-3xl border border-sage-200 bg-white p-5 shadow-sm sm:p-6 dark:border-sage-800 dark:bg-[#131f1a]">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-100 text-sage-700 dark:bg-sage-900 dark:text-sage-300">
            <BookOpenCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-50">
            3. Cơ sở Khoa học &amp; Văn bản Tham chiếu
          </h2>
        </div>
        <ul className="mt-4 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
          <li className="flex items-start gap-2.5">
            <Scale className="mt-1 h-4 w-4 shrink-0 text-sage-600 dark:text-sage-400" aria-hidden="true" />
            <span>
              <strong>Thang đo DASS-21 &amp; SDQ (Strengths and Difficulties Questionnaire):</strong>{' '}
              Cơ sở xây dựng 4 câu hỏi sàng lọc ngắn gọn về lo âu, khí sắc, an toàn học đường và mức
              độ bế tắc ở lứa tuổi THCS.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <Scale className="mt-1 h-4 w-4 shrink-0 text-sage-600 dark:text-sage-400" aria-hidden="true" />
            <span>
              <strong>Thông tư 31/2017/TT-BGDĐT:</strong> Hướng dẫn thực hiện công tác tư vấn tâm lý
              cho học sinh trong trường phổ thông, bảo đảm nguyên tắc bí mật thông tin và báo cáo
              thống kê ẩn danh.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <Scale className="mt-1 h-4 w-4 shrink-0 text-sage-600 dark:text-sage-400" aria-hidden="true" />
            <span>
              <strong>Luật Trẻ em 2016 &amp; Tổng đài Quốc gia Bảo vệ Trẻ em 111:</strong> Kênh
              tiếp nhận thông tin, thông báo, tố giác nguy cơ, hành vi xâm hại và bạo lực trẻ em miễn
              phí 24/7 trên toàn quốc.
            </span>
          </li>
        </ul>
      </section>
    </div>
  );
}
