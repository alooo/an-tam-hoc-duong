import React from 'react';
import { Cloud, CheckCircle2, FileCode2, Image, Laptop, Smartphone } from 'lucide-react';
import ModalDialog from './ModalDialog';
import { isCloudinaryConfigured } from '../services/firebaseConfig';

export default function FirebaseGuideModal({ open, onClose, storageMode }) {
  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Trạng thái Kết nối Firebase Realtime & Cloudinary"
      subtitle="Đồng bộ tức thì giữa Điện thoại học sinh và Laptop/Máy chiếu Tổ tư vấn"
      maxWidthClass="w-full max-w-2xl"
    >
      <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300">
        <div
          className={`flex items-start gap-3 rounded-xl border p-3.5 ${
            storageMode === 'firebase'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
              : 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
          }`}
        >
          <Cloud className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-bold">
              {storageMode === 'firebase'
                ? 'Đã kết nối Firebase Firestore Realtime!'
                : 'Đang hoạt động ở Local Demo Mode (Zero-Crash Fallback)'}
            </p>
            <p className="mt-1 text-xs leading-relaxed">
              {storageMode === 'firebase'
                ? 'Mọi tâm sự và tin nhắn 2 chiều đang được đồng bộ thời gian thực qua onSnapshot giữa mọi thiết bị.'
                : 'Do chưa điền khóa VITE_FIREBASE_* hoặc mất kết nối, ứng dụng tự động dùng localStorage trên máy này để thuyết trình mượt mà không lỗi.'}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-sage-200 bg-sage-50/70 p-3.5 dark:border-sage-800 dark:bg-[#101916]">
          <Image className="mt-0.5 h-5 w-5 shrink-0 text-sage-700 dark:text-sage-300" aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-bold text-slate-900 dark:text-slate-100">
              Cloudinary Upload ảnh bằng chứng:{' '}
              {isCloudinaryConfigured ? 'Đã cấu hình sẵn sàng' : 'Chưa cấu hình (Dùng fallback nội bộ)'}
            </p>
            <p className="mt-1 text-xs leading-relaxed">
              Ảnh học sinh đính kèm được tự động xóa metadata EXIF (vị trí GPS, thông tin máy) bằng
              Canvas trước khi gửi lên Cloudinary unsigned preset.
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-sage-200 bg-sage-50/70 p-3.5 dark:border-sage-800 dark:bg-[#101916]">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100">
              <Smartphone className="h-4 w-4 text-sage-600 dark:text-sage-400" aria-hidden="true" />
              Trên điện thoại học sinh
            </div>
            <p className="mt-1 text-xs leading-relaxed">
              Quét Mã QR Demo, gửi tâm sự hoặc nhắn tin ẩn danh qua Mã bí mật → Dữ liệu đẩy lên
              Firestore trong chưa đầy 1 giây.
            </p>
          </div>
          <div className="rounded-xl border border-sage-200 bg-sage-50/70 p-3.5 dark:border-sage-800 dark:bg-[#101916]">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100">
              <Laptop className="h-4 w-4 text-sage-600 dark:text-sage-400" aria-hidden="true" />
              Trên laptop/máy chiếu Tổ tư vấn
            </div>
            <p className="mt-1 text-xs leading-relaxed">
              Cảnh báo Mức Đỏ và tin nhắn mới lập tức nổi lên đầu bảng nhờ{' '}
              <code className="font-mono font-semibold">onSnapshot</code> mà không cần tải lại trang.
            </p>
          </div>
        </div>

        <div className="space-y-2 rounded-xl border border-sage-200 bg-white p-4 dark:border-sage-800 dark:bg-[#101916]">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-slate-100">
            <FileCode2 className="h-4 w-4 text-sage-600 dark:text-sage-400" aria-hidden="true" />
            Lưu ý khi Deploy lên Vercel / Netlify (xem HUONG_DAN_FIREBASE.md):
          </h2>
          <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed">
            <li>
              Thêm toàn bộ biến <code>VITE_FIREBASE_*</code> và <code>VITE_CLOUDINARY_*</code> vào
              Environment Variables trên Vercel/Netlify.
            </li>
            <li>
              (Tùy chọn) Thêm <code>GEMINI_API_KEY</code> trên Vercel để bật phân tích ngữ nghĩa AI
              Lớp 2 qua serverless endpoint <code>/api/analyze</code>.
            </li>
          </ul>
        </div>

        <div className="flex items-center justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-sage-600 px-5 py-2 text-sm font-bold text-white hover:bg-sage-700 dark:bg-sage-500 dark:text-slate-950 dark:hover:bg-sage-400"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Đã hiểu
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
