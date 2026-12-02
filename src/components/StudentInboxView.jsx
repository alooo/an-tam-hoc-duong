import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ImagePlus,
  KeyRound,
  LockOpen,
  LogOut,
  MessageCircle,
  PhoneCall,
  Play,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import {
  sendMessage,
  submitIdentityDisclosure,
  subscribeCaseByCode,
  verifyCaseAccess,
} from '../services/db';
import {
  getOptimizedCloudinaryUrl,
  normalizeAttachments,
  uploadMediaEvidence,
} from '../services/storage';
import { RISK_META } from '../utils/riskAnalyzer';
import ModalDialog from './ModalDialog';
import ErrorBoundary from './ErrorBoundary';

function formatTime(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export default function StudentInboxView({ prefillCredentials, onClearPrefill }) {
  const [codeInput, setCodeInput] = useState(prefillCredentials?.code || '');
  const [pinInput, setPinInput] = useState(prefillCredentials?.pin || '');
  const [authError, setAuthError] = useState('');
  const [lockedSeconds, setLockedSeconds] = useState(0);
  const [verifying, setVerifying] = useState(false);

  const [activeCode, setActiveCode] = useState('');
  const [caseData, setCaseData] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [pendingFiles, setPendingFiles] = useState([]); // [{ file, previewUrl, type, name }]
  const [uploadError, setUploadError] = useState('');
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [sending, setSending] = useState(false);
  const [lightboxImage, setLightboxImage] = useState(null);

  // Chuyển từ Ẩn danh sang Định danh
  const [showDisclosureForm, setShowDisclosureForm] = useState(false);
  const [fullName, setFullName] = useState('');
  const [className, setClassName] = useState('');
  const [phone, setPhone] = useState('');
  const [disclosureError, setDisclosureError] = useState('');

  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (!prefillCredentials?.code || !prefillCredentials?.pin) return;
    let cancelled = false;
    (async () => {
      const res = await verifyCaseAccess(prefillCredentials.code, prefillCredentials.pin);
      if (!cancelled && res.ok) {
        setActiveCode(res.caseData.id);
        setCaseData(res.caseData);
        setCodeInput(res.caseData.id);
        setPinInput(prefillCredentials.pin);
        if (onClearPrefill) onClearPrefill();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [prefillCredentials, onClearPrefill]);

  useEffect(() => {
    if (!activeCode) return undefined;
    const unsub = subscribeCaseByCode(activeCode, (updated) => {
      if (updated) setCaseData(updated);
    });
    return unsub;
  }, [activeCode]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [caseData?.messages?.length]);

  useEffect(() => {
    if (lockedSeconds <= 0) return undefined;
    const timer = setInterval(() => {
      setLockedSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [lockedSeconds]);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (lockedSeconds > 0) return;
    setVerifying(true);
    setAuthError('');
    try {
      const res = await verifyCaseAccess(codeInput, pinInput);
      if (!res.ok) {
        if (res.remainingSeconds > 0) {
          setLockedSeconds(res.remainingSeconds);
        }
        setAuthError(res.error);
      } else {
        setLockedSeconds(0);
        setActiveCode(res.caseData.id);
        setCaseData(res.caseData);
      }
    } finally {
      setVerifying(false);
    }
  };

  const handlePickChatMedia = (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setUploadError('');
    const next = [...pendingFiles];
    for (const file of files) {
      if (next.length >= 3) {
        setUploadError('Tối đa 3 tệp ảnh/video cho mỗi tin nhắn.');
        break;
      }
      const isImage = file.type.startsWith('image/');
      const isVideo = file.type.startsWith('video/');
      if (!isImage && !isVideo) {
        setUploadError('Chỉ hỗ trợ chọn tệp hình ảnh hoặc video.');
        continue;
      }
      if (isImage && file.size > 5 * 1024 * 1024) {
        setUploadError(`Ảnh "${file.name}" vượt quá 5MB.`);
        continue;
      }
      if (isVideo && file.size > 25 * 1024 * 1024) {
        setUploadError(`Video "${file.name}" vượt quá 25MB.`);
        continue;
      }
      next.push({
        file,
        previewUrl: URL.createObjectURL(file),
        type: isImage ? 'image' : 'video',
        name: file.name,
      });
    }
    setPendingFiles(next);
  };

  const handleRemovePendingFile = (idx) => {
    setPendingFiles((prev) => {
      const target = prev[idx];
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if ((!replyText.trim() && pendingFiles.length === 0) || !activeCode || sending) return;
    setSending(true);
    setUploadError('');
    try {
      let uploadedAttachments = [];
      if (pendingFiles.length > 0) {
        setUploadingMedia(true);
        uploadedAttachments = await Promise.all(
          pendingFiles.map((item) => uploadMediaEvidence(item.file))
        );
        pendingFiles.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      }
      await sendMessage(
        activeCode,
        'student',
        replyText || (uploadedAttachments.length > 0 ? 'Gửi minh chứng đính kèm' : ''),
        uploadedAttachments
      );
      setReplyText('');
      setPendingFiles([]);
    } catch (err) {
      setUploadError(err?.message || 'Không thể tải tệp lên. Em thử lại nhé.');
    } finally {
      setUploadingMedia(false);
      setSending(false);
    }
  };

  const handleSaveDisclosure = async (e) => {
    e.preventDefault();
    if (!fullName.trim() || !className.trim()) {
      setDisclosureError('Vui lòng điền Họ tên và Lớp để Tổ tư vấn hỗ trợ trực tiếp.');
      return;
    }
    setDisclosureError('');
    await submitIdentityDisclosure(activeCode, { fullName, className, phone });
    setShowDisclosureForm(false);
  };

  // ==================== MÀN HÌNH ĐĂNG NHẬP HỘP THƯ ====================
  if (!activeCode || !caseData) {
    return (
      <div className="mx-auto max-w-xl space-y-5">
        <section className="rounded-3xl border border-sage-200 bg-white p-6 shadow-sm sm:p-8 dark:border-sage-800 dark:bg-[#131f1a]">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sage-100 text-sage-700 dark:bg-sage-900 dark:text-sage-200">
              <KeyRound className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-50">
                Hộp thư 2 chiều của em
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Nhập Mã hồ sơ (VD: <code className="font-mono font-bold">AT-5208</code>) và mật
                khẩu phụ 4 số để đọc phản hồi từ Tổ tư vấn.
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="inbox-code"
                className="block text-sm font-bold text-slate-800 dark:text-slate-200"
              >
                Mã bí mật hồ sơ
              </label>
              <input
                id="inbox-code"
                type="text"
                value={codeInput}
                onChange={(e) => {
                  setCodeInput(e.target.value.toUpperCase());
                  if (authError) setAuthError('');
                }}
                placeholder="VD: AT-5208"
                autoComplete="off"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-sage-300 bg-white px-4 py-2.5 font-mono text-base font-bold uppercase tracking-wider text-slate-900 focus:border-sage-600 focus:outline-none focus:ring-2 focus:ring-sage-500/30 dark:border-sage-700 dark:bg-[#0f1714] dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="inbox-pin"
                className="block text-sm font-bold text-slate-800 dark:text-slate-200"
              >
                Mật khẩu phụ 4 số
              </label>
              <input
                id="inbox-pin"
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                  if (authError) setAuthError('');
                }}
                placeholder="••••"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-sage-300 bg-white px-4 py-2.5 font-mono text-base font-bold tracking-[0.3em] text-slate-900 focus:border-sage-600 focus:outline-none focus:ring-2 focus:ring-sage-500/30 dark:border-sage-700 dark:bg-[#0f1714] dark:text-slate-100"
              />
            </div>

            {authError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200"
              >
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={verifying || lockedSeconds > 0}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-sage-600 px-5 py-3 text-base font-bold text-white shadow-sm transition hover:bg-sage-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-sage-500 dark:text-slate-950 dark:hover:bg-sage-400"
            >
              <LockOpen className="h-4 w-4" aria-hidden="true" />
              {lockedSeconds > 0
                ? `Tạm khóa (${String(Math.floor(lockedSeconds / 60)).padStart(2, '0')}:${String(
                    lockedSeconds % 60
                  ).padStart(2, '0')})`
                : verifying
                  ? 'Đang mở hộp thư...'
                  : 'Mở Hộp thư ẩn danh'}
            </button>
          </form>

          <div className="mt-5 rounded-2xl border border-dashed border-sage-300 bg-sage-50/70 p-4 dark:border-sage-700 dark:bg-sage-950/40">
            <p className="flex items-center gap-1.5 text-xs font-bold text-sage-800 dark:text-sage-300">
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
              Mở nhanh hồ sơ mẫu có sẵn tin nhắn phản hồi:
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setCodeInput('AT-5208');
                  setPinInput('1234');
                  setAuthError('');
                }}
                className="inline-flex min-h-[44px] items-center rounded-xl border border-sage-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition hover:bg-sage-100 dark:border-sage-700 dark:bg-[#141f1b] dark:text-slate-200 dark:hover:bg-sage-900"
              >
                AT-5208 · PIN 1234 (Mức Vàng)
              </button>
              <button
                type="button"
                onClick={() => {
                  setCodeInput('AT-9104');
                  setPinInput('1234');
                  setAuthError('');
                }}
                className="inline-flex min-h-[44px] items-center rounded-xl border border-sage-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition hover:bg-sage-100 dark:border-sage-700 dark:bg-[#141f1b] dark:text-slate-200 dark:hover:bg-sage-900"
              >
                AT-9104 · PIN 1234 (Mức Đỏ)
              </button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  // ==================== KHUNG CHAT 2 CHIỀU ĐÃ MỞ KHÓA ====================
  const meta = RISK_META[caseData.riskLevel] || RISK_META.green;
  const messages = caseData.messages || [];

  return (
    <div className="space-y-3.5 sm:space-y-4">
      {/* Header hồ sơ */}
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-sage-200 bg-white p-3.5 shadow-sm sm:p-4 dark:border-sage-800 dark:bg-[#131f1a]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="font-mono text-base font-extrabold text-sage-800 sm:text-lg dark:text-sage-200">
              {caseData.id}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${meta.badgeClass}`}
            >
              <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} aria-hidden="true" />
              {meta.label}
            </span>
            <span className="hidden rounded-full bg-sage-100 px-2.5 py-0.5 text-xs font-semibold text-sage-800 sm:inline-flex dark:bg-sage-900 dark:text-sage-200">
              {caseData.category}
            </span>
          </div>
          <p className="mt-0.5 truncate text-xs text-slate-600 sm:hidden dark:text-slate-300">
            {caseData.category}
          </p>
          <p className="mt-1 hidden text-xs text-slate-600 sm:block dark:text-slate-300">
            Đồng bộ thời gian thực · Phản hồi mới từ Tổ tư vấn hiển thị tức thì.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setActiveCode('');
            setCaseData(null);
          }}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-sage-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-sage-100 sm:px-3.5 sm:text-sm dark:border-sage-700 dark:bg-[#101916] dark:text-slate-200 dark:hover:bg-sage-900"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span className="sm:hidden">Đóng</span>
          <span className="hidden sm:inline">Đóng hộp thư</span>
        </button>
      </div>

      {/* Thanh khẩn cấp 111 nếu Mức Đỏ */}
      {caseData.riskLevel === 'red' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-300 bg-red-50 p-3.5 dark:border-red-800 dark:bg-red-950/50">
          <div className="min-w-0">
            <p className="text-sm font-bold text-red-900 dark:text-red-100">
              Hồ sơ ưu tiên Mức Đỏ · Hỗ trợ khẩn cấp 24/7
            </p>
            <p className="text-xs text-red-800 dark:text-red-200">
              Nếu đang gặp nguy hiểm ngay lúc này, hãy bấm gọi Tổng đài Quốc gia 111.
            </p>
          </div>
          <a
            href="tel:111"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-red-700"
          >
            <PhoneCall className="h-4 w-4" aria-hidden="true" />
            Gọi 111
          </a>
        </div>
      )}

      {/* Chuyển từ Ẩn danh sang Định danh */}
      <div className="rounded-2xl border border-sage-200 bg-white p-3.5 shadow-sm dark:border-sage-800 dark:bg-[#131f1a]">
        {caseData.identityDisclosure?.consented ? (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300">
              <UserCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              Đã định danh kín với Tổ tư vấn: {caseData.identityDisclosure.fullName} – Lớp{' '}
              {caseData.identityDisclosure.className}
              {caseData.identityDisclosure.phone ? ` (${caseData.identityDisclosure.phone})` : ''}
            </span>
          </div>
        ) : (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Hồ sơ này đang ở chế độ <strong>Ẩn danh</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowDisclosureForm((v) => !v)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-sage-400 bg-sage-50 px-3.5 py-2 text-xs font-bold text-sage-900 transition hover:bg-sage-100 dark:border-sage-600 dark:bg-sage-900/60 dark:text-sage-100 dark:hover:bg-sage-900"
              >
                <UserCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                Chia sẻ danh tính với Tổ tư vấn để được hỗ trợ trực tiếp
              </button>
            </div>

            {showDisclosureForm && (
              <form
                onSubmit={handleSaveDisclosure}
                className="mt-3 space-y-3 border-t border-sage-100 pt-3 dark:border-sage-800"
              >
                <div className="grid gap-2.5 sm:grid-cols-3">
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Họ và tên *"
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 dark:border-sage-700 dark:bg-[#0f1714] dark:text-slate-100"
                  />
                  <input
                    type="text"
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    placeholder="Lớp (VD: 9A1) *"
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 dark:border-sage-700 dark:bg-[#0f1714] dark:text-slate-100"
                  />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="SĐT / Zalo (tùy chọn)"
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 dark:border-sage-700 dark:bg-[#0f1714] dark:text-slate-100"
                  />
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  Thông tin danh tính chỉ hiển thị riêng cho thầy/cô Tổ tư vấn tâm lý để hỗ trợ
                  trực tiếp, tuyệt đối không công khai.
                </p>
                {disclosureError && (
                  <p className="text-xs font-semibold text-red-700 dark:text-red-300">
                    {disclosureError}
                  </p>
                )}
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-sage-600 px-4 py-2 text-xs font-bold text-white hover:bg-sage-700 dark:bg-sage-500 dark:text-slate-950"
                >
                  Xác nhận gửi kín cho Tổ tư vấn
                </button>
              </form>
            )}
          </div>
        )}
      </div>

      {/* Khung chat 2 chiều chuẩn Flex */}
      <section className="flex h-[calc(100dvh-19rem)] min-h-[280px] max-h-[540px] flex-col overflow-hidden rounded-3xl border border-sage-200 bg-white shadow-sm md:h-[58dvh] md:min-h-[400px] md:max-h-[620px] dark:border-sage-800 dark:bg-[#131f1a]">
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
          <div className="rounded-2xl border border-sage-200 bg-sage-50/80 p-3.5 dark:border-sage-800 dark:bg-[#101916]">
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-sage-800 dark:text-sage-300">
              <span>Tâm sự ban đầu của em</span>
              <span>{formatTime(caseData.createdAt)}</span>
            </div>
            <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-800 dark:text-slate-100">
              {caseData.content}
            </p>
            {caseData.evidenceImages?.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-2">
                {caseData.evidenceImages.map((url, idx) => (
                  <a
                    key={idx}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="block overflow-hidden rounded-lg border border-sage-300 dark:border-sage-700"
                  >
                    <img
                      src={url}
                      alt={`Ảnh bằng chứng ${idx + 1}`}
                      className="h-20 w-20 object-cover"
                    />
                  </a>
                ))}
              </div>
            )}
          </div>

          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-sage-200 px-4 py-8 text-center dark:border-sage-800">
              <MessageCircle
                className="h-8 w-8 text-sage-500 dark:text-sage-400"
                aria-hidden="true"
              />
              <p className="mt-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                Tổ tư vấn đang xem xét chia sẻ của em
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                Em có thể nhắn thêm thông tin hoặc ảnh bằng chứng bên dưới bất cứ lúc nào.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isStudent = msg.sender === 'student';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isStudent ? 'items-end' : 'items-start'}`}
                >
                  <span className="mb-1 px-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {isStudent ? 'Em' : 'Thầy/Cô Tổ tư vấn'} · {formatTime(msg.createdAt)}
                  </span>
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed break-words sm:max-w-[75%] ${
                      isStudent
                        ? 'rounded-br-md bg-sage-600 text-white dark:bg-sage-500 dark:text-slate-950'
                        : 'rounded-bl-md border border-sage-200 bg-sage-50 text-slate-900 dark:border-sage-700 dark:bg-[#1a2922] dark:text-slate-100'
                    }`}
                  >
                    {msg.text && <p className="whitespace-pre-wrap break-words">{msg.text}</p>}
                    {(() => {
                      const msgAttachments = normalizeAttachments(
                        msg.attachments,
                        msg.media,
                        msg.files
                      );
                      if (msgAttachments.length === 0) return null;
                      return (
                      <div className="mt-2 space-y-2">
                        {msgAttachments.map((att, idx) =>
                          att.type === 'video' ? (
                            <video
                              key={idx}
                              src={getOptimizedCloudinaryUrl(att.url)}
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
                              className="block overflow-hidden rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400"
                            >
                              <img
                                src={getOptimizedCloudinaryUrl(att.url)}
                                alt={att.name || 'Ảnh đính kèm'}
                                className="max-h-48 rounded-xl object-cover transition hover:opacity-90"
                              />
                            </button>
                          )
                        )}
                      </div>
                      );
                    })()}
                    {msg.imageUrl && !msg.attachments?.length && (
                      <button
                        type="button"
                        onClick={() => setLightboxImage({ url: msg.imageUrl, name: 'Ảnh đính kèm' })}
                        className="mt-2 block overflow-hidden rounded-xl"
                      >
                        <img
                          src={msg.imageUrl}
                          alt="Ảnh đính kèm trong tin nhắn"
                          className="max-h-48 rounded-xl object-cover"
                        />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {uploadError && (
          <div className="shrink-0 border-t border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
            {uploadError}
          </div>
        )}

        {pendingFiles.length > 0 && (
          <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-sage-200 bg-sage-50 px-3 py-2 dark:border-sage-800 dark:bg-[#101916]">
            {pendingFiles.map((item, idx) => (
              <div
                key={idx}
                className="relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl border border-sage-300 bg-slate-900 dark:border-sage-700"
              >
                {item.type === 'video' ? (
                  <>
                    <video
                      src={item.previewUrl}
                      preload="metadata"
                      className="h-full w-full object-cover opacity-80"
                    />
                    <Play
                      className="pointer-events-none absolute h-5 w-5 text-white drop-shadow"
                      aria-hidden="true"
                    />
                  </>
                ) : (
                  <img
                    src={item.previewUrl}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                )}
                <button
                  type="button"
                  aria-label={`Gỡ ${item.name}`}
                  onClick={() => handleRemovePendingFile(idx)}
                  className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-950/80 text-white hover:bg-red-600"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            ))}
            <span className="text-xs font-medium text-sage-800 dark:text-sage-200">
              {pendingFiles.length}/3 tệp sẵn sàng gửi
            </span>
          </div>
        )}

        <form
          onSubmit={handleSendReply}
          className="flex shrink-0 items-center gap-2 border-t border-sage-200 bg-sage-50/70 p-3 dark:border-sage-800 dark:bg-[#101916]"
        >
          <label
            title="Đính kèm Ảnh (<=5MB) hoặc Video (<=25MB)"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-sage-300 bg-white text-sage-700 transition hover:bg-sage-100 dark:border-sage-700 dark:bg-[#141f1b] dark:text-sage-200 dark:hover:bg-sage-900"
          >
            <ImagePlus className="h-5 w-5" aria-hidden="true" />
            <input
              type="file"
              accept="image/*,video/*"
              multiple
              disabled={uploadingMedia || pendingFiles.length >= 3}
              onChange={handlePickChatMedia}
              className="sr-only"
            />
          </label>
          <label htmlFor="student-chat-input" className="sr-only">
            Nhập tin nhắn gửi Tổ tư vấn
          </label>
          <input
            id="student-chat-input"
            type="text"
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder={uploadingMedia ? 'Đang tải tệp lên...' : 'Nhắn tin với Tổ tư vấn...'}
            className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-sage-300 bg-white px-3.5 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:border-sage-600 focus:outline-none focus:ring-2 focus:ring-sage-500/30 dark:border-sage-700 dark:bg-[#0f1714] dark:text-slate-100 dark:placeholder:text-slate-500"
          />
          <button
            type="submit"
            disabled={sending || uploadingMedia || (!replyText.trim() && pendingFiles.length === 0)}
            aria-label="Gửi tin nhắn"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-sage-600 px-4 text-sm font-bold text-white transition hover:bg-sage-700 disabled:opacity-50 dark:bg-sage-500 dark:text-slate-950 dark:hover:bg-sage-400"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Gửi</span>
          </button>
        </form>
      </section>

      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <ShieldCheck className="h-4 w-4 shrink-0 text-sage-600 dark:text-sage-400" aria-hidden="true" />
        <span>Cuộc trò chuyện được gắn riêng với Mã hồ sơ {caseData.id}.</span>
      </div>

      <ModalDialog
        open={Boolean(lightboxImage)}
        onClose={() => setLightboxImage(null)}
        title={lightboxImage?.name || 'Ảnh minh chứng'}
        maxWidthClass="max-w-3xl"
      >
        {lightboxImage && (
          <div className="flex justify-center">
            <img
              src={getOptimizedCloudinaryUrl(lightboxImage.url)}
              alt={lightboxImage.name || 'Ảnh phóng to'}
              className="max-h-[75dvh] max-w-full rounded-xl object-contain"
            />
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
