import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, QrCode, Smartphone } from 'lucide-react';
import ModalDialog from './ModalDialog';

export default function QrDemoModal({ open, onClose }) {
  const [targetUrl, setTargetUrl] = useState(() =>
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173'
  );
  const [qrSvg, setQrSvg] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || !targetUrl.trim()) return undefined;
    let active = true;
    QRCode.toString(targetUrl.trim(), {
      type: 'svg',
      width: 240,
      margin: 2,
      color: {
        dark: '#13221a',
        light: '#ffffff',
      },
    })
      .then((svg) => {
        if (active) setQrSvg(svg);
      })
      .catch(() => {
        if (active) setQrSvg('');
      });
    return () => {
      active = false;
    };
  }, [open, targetUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(targetUrl.trim());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const isLocalhost = /localhost|127\.0\.0\.1/.test(targetUrl);

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Mã QR Trình diễn Đa thiết bị (Dành cho BGK)"
      subtitle="Quét bằng camera điện thoại để gửi tâm sự thử nghiệm & đồng bộ về màn hình Tổ tư vấn"
      maxWidthClass="w-full max-w-md"
    >
      <div className="space-y-4">
        <div className="flex flex-col items-center justify-center rounded-2xl border border-sage-200 bg-sage-50/70 p-5 dark:border-sage-800 dark:bg-[#101916]">
          <div className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-sage-200">
            {qrSvg ? (
              <div
                aria-label={`Mã QR truy cập ${targetUrl}`}
                className="h-52 w-52 [&>svg]:h-full [&>svg]:w-full"
                dangerouslySetInnerHTML={{ __html: qrSvg }}
              />
            ) : (
              <div className="flex h-52 w-52 items-center justify-center text-slate-400">
                <QrCode className="h-12 w-12" aria-hidden="true" />
              </div>
            )}
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-center text-xs font-semibold text-sage-800 dark:text-sage-200">
            <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
            Mở Camera điện thoại hoặc Zalo để quét mã
          </p>
        </div>

        {isLocalhost && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
            Đang mở bằng <code>localhost</code>. Khi quét từ điện thoại thật qua cùng Wi-Fi, hãy đổi
            đường dẫn bên dưới thành IP mạng LAN (ví dụ <code>http://192.168.1.11:5173</code>) hoặc
            dùng URL đã deploy lên Vercel.
          </div>
        )}

        <div>
          <label
            htmlFor="qr-url-input"
            className="block text-xs font-bold text-slate-700 dark:text-slate-300"
          >
            Đường dẫn đích của mã QR
          </label>
          <div className="mt-1.5 flex items-center gap-2">
            <input
              id="qr-url-input"
              type="url"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-sage-300 bg-white px-3 text-base text-slate-900 focus:border-sage-600 focus:outline-none dark:border-sage-700 dark:bg-[#0f1714] dark:text-slate-100"
            />
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Sao chép liên kết"
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-sage-300 bg-white px-3 text-xs font-bold text-slate-800 hover:bg-sage-100 dark:border-sage-700 dark:bg-[#141f1b] dark:text-slate-100 dark:hover:bg-sage-900"
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{copied ? 'Đã chép' : 'Chép'}</span>
            </button>
          </div>
        </div>
      </div>
    </ModalDialog>
  );
}
