import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

/**
 * Native <dialog> modal theo chuẩn modern-web-guidance:
 * - Dùng showModal() để hưởng top-layer, focus containment, Esc/back gesture, và inert tự động
 * - Hỗ trợ closedby="any" + pointer-position fallback cho trình duyệt chưa hỗ trợ closedBy
 * - Không đặt role="dialog" hay aria-modal thủ công, không khóa overflow trên html/body
 */
export default function ModalDialog({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'w-full max-w-2xl',
  children,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      try {
        dialog.showModal();
      } catch {
        dialog.setAttribute('open', '');
      }
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      if (onClose) onClose();
    };
    dialog.addEventListener('close', handleClose);

    if ('closedBy' in HTMLDialogElement.prototype) {
      return () => dialog.removeEventListener('close', handleClose);
    }

    let pressedOutside = false;
    const isOutside = (e) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    const onPointerDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e) => {
      if (pressedOutside && isOutside(e) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);

    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      className={`app-modal ${maxWidthClass}`}
    >
      <div className="flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white text-stone-900 shadow-lg dark:border-white/10 dark:bg-[#181b19] dark:text-[#ededec]">
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-stone-200/80 px-4 py-4 sm:px-6 dark:border-white/10">
          <div className="min-w-0">
            <h1 id={titleId} className="text-lg font-semibold text-stone-900 dark:text-[#ededec]">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-0.5 text-sm text-stone-600 dark:text-[#a3a8a4]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Đóng hộp thoại"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-stone-500 transition-colors duration-150 hover:bg-[#f3f1ec] hover:text-stone-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-600 dark:text-[#a3a8a4] dark:hover:bg-[#212523] dark:hover:text-[#ededec]"
          >
            <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
          {children}
        </div>
      </div>
    </dialog>
  );
}
