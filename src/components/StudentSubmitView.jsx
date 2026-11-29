import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  HeartHandshake,
  ImagePlus,
  KeyRound,
  Layers,
  Lock,
  MessageSquareHeart,
  PhoneCall,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  CATEGORIES,
  COPING_GUIDES,
  LAYER2_OPTIONS,
  LAYER2_QUESTIONS,
  QUICK_SAMPLES,
  RISK_META,
  analyzeLayer1Context,
  evaluateLayer2Risk,
} from '../utils/riskAnalyzer';
import {
  allocateUniqueCaseCode,
  createCase,
  submitIdentityDisclosure,
} from '../services/db';
import { uploadEvidenceImage } from '../services/cloudinary';
import { SCHOOL_CONFIG } from '../services/firebaseConfig';
import BreathingExercise from './BreathingExercise';

export default function StudentSubmitView({ onOpenInboxWithCase, onGoToInbox }) {
  const [step, setStep] = useState('compose'); // 'compose' | 'layer2' | 'result'
  const [submitMode, setSubmitMode] = useState('anonymous'); // 'anonymous' | 'identified'
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [content, setContent] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Identified mode fields (Chế độ 2)
  const [identFullName, setIdentFullName] = useState('');
  const [identClassName, setIdentClassName] = useState('');
  const [identPhone, setIdentPhone] = useState('');

  // Cloudinary anonymous evidence images (EXIF stripped)
  const [evidenceImages, setEvidenceImages] = useState([]); // [{ url, source }]
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageError, setImageError] = useState('');

  // Layer 1 & 2 state
  const [layer1Log, setLayer1Log] = useState(null);
  const [answers, setAnswers] = useState([null, null, null, null]);

  // Result state
  const [createdCase, setCreatedCase] = useState(null);
  const [copied, setCopied] = useState(false);

  // Voluntary identity disclosure (Red level only)
  const [consentIdentity, setConsentIdentity] = useState(false);
  const [fullName, setFullName] = useState('');
  const [className, setClassName] = useState('');
  const [phone, setPhone] = useState('');
  const [disclosureSaved, setDisclosureSaved] = useState(false);
  const [disclosureError, setDisclosureError] = useState('');

  const handleApplySample = (sample) => {
    setCategory(sample.category);
    setContent(sample.content);
    if (!pin) setPin('1234');
    setError('');
  };

  const handleEvidenceSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (evidenceImages.length >= 3) {
      setImageError('Tối đa 3 ảnh bằng chứng cho mỗi lần gửi.');
      return;
    }

    setUploadingImage(true);
    setImageError('');
    try {
      const uploaded = await uploadEvidenceImage(file);
      setEvidenceImages((prev) => [...prev, uploaded]);
    } catch (err) {
      setImageError(err?.message || 'Không thể tải ảnh lên. Em thử chọn ảnh khác nhé.');
    } finally {
      setUploadingImage(false);
    }
  };

  const finalizeSubmission = async (l1, selectedAnswers = []) => {
    setSubmitting(true);
    setError('');
    try {
      const { riskLevel, layer2Assessment } = await evaluateLayer2Risk({
        text: content,
        category,
        layer1Log: l1,
        answers: selectedAnswers,
        hasEvidenceImage: evidenceImages.length > 0,
      });

      const code = await allocateUniqueCaseCode();
      const isIdentified = submitMode === 'identified';
      const saved = await createCase({
        id: code,
        pin: pin.trim(),
        category,
        content: content.trim(),
        evidenceImages: evidenceImages.map((img) => img.url),
        riskLevel,
        layer1Log: l1,
        layer2Assessment,
        identityDisclosure: isIdentified
          ? {
              consented: true,
              fullName: identFullName.trim(),
              className: identClassName.trim(),
              phone: identPhone.trim(),
              disclosedAt: new Date().toISOString(),
            }
          : undefined,
      });

      setCreatedCase({ ...saved, displayPin: pin.trim() });
      setStep('result');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError('Có lỗi nhỏ khi lưu tâm sự. Em hãy thử bấm gửi lại nhé.');
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStep1Continue = async (e) => {
    e.preventDefault();
    const cleanText = content.trim();
    const cleanPin = pin.trim();

    if (submitMode === 'identified') {
      if (!identFullName.trim() || !identClassName.trim()) {
        setError(
          'Ở chế độ Định danh, em vui lòng nhập đầy đủ Họ và tên cùng Lớp (ví dụ: 9A1) nhé.'
        );
        return;
      }
    }
    if (cleanText.length < 10) {
      setError('Em hãy viết ít nhất 10 ký tự để hệ thống và Tổ tư vấn hiểu rõ câu chuyện nhé.');
      return;
    }
    if (!/^\d{4}$/.test(cleanPin)) {
      setError('Vui lòng đặt mật khẩu phụ gồm đúng 4 chữ số (ví dụ: 1234) để mở lại Hộp thư.');
      return;
    }

    setError('');
    const l1 = analyzeLayer1Context(cleanText, category);
    setLayer1Log(l1);

    if (l1.needsLayer2) {
      setAnswers([null, null, null, null]);
      setStep('layer2');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      await finalizeSubmission(l1, []);
    }
  };

  const handleStep2Submit = async (e) => {
    e.preventDefault();
    if (answers.some((val) => val === null)) {
      setError('Em hãy chọn đủ cả 4 câu hỏi ngắn để hệ thống đánh giá chính xác nhất nhé.');
      return;
    }
    await finalizeSubmission(layer1Log, answers);
  };

  const handleCopyCode = async () => {
    if (!createdCase) return;
    try {
      await navigator.clipboard.writeText(createdCase.id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSaveDisclosure = async (e) => {
    e.preventDefault();
    if (!fullName.trim() || !className.trim()) {
      setDisclosureError('Vui lòng nhập ít nhất Họ tên và Lớp để Tổ tư vấn liên hệ kín đáo.');
      return;
    }
    setDisclosureError('');
    const disclosure = await submitIdentityDisclosure(createdCase.id, {
      fullName,
      className,
      phone,
    });
    setCreatedCase((prev) => (prev ? { ...prev, identityDisclosure: disclosure } : prev));
    setDisclosureSaved(true);
  };

  const handleResetAll = () => {
    setStep('compose');
    setSubmitMode('anonymous');
    setIdentFullName('');
    setIdentClassName('');
    setIdentPhone('');
    setContent('');
    setPin('');
    setError('');
    setEvidenceImages([]);
    setImageError('');
    setLayer1Log(null);
    setAnswers([null, null, null, null]);
    setCreatedCase(null);
    setConsentIdentity(false);
    setFullName('');
    setClassName('');
    setPhone('');
    setDisclosureSaved(false);
    setDisclosureError('');
  };

  const cleanHotlineTel = SCHOOL_CONFIG.hotline.replace(/[^\d+]/g, '') || '111';

  // ==================== BƯỚC 3: KẾT QUẢ & HỖ TRỢ TỨC THÌ ====================
  if (step === 'result' && createdCase) {
    const meta = RISK_META[createdCase.riskLevel] || RISK_META.green;
    const guide = COPING_GUIDES[createdCase.category] || COPING_GUIDES['Tâm sự khác'];
    const isRed = createdCase.riskLevel === 'red';

    return (
      <div className="space-y-6">
        {/* Thẻ Mã bí mật Lớp 3 */}
        <section className="rounded-3xl border border-sage-200 bg-white p-5 shadow-sm sm:p-7 dark:border-sage-800 dark:bg-[#131f1a]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-sage-100 px-3 py-1 text-xs font-bold text-sage-800 dark:bg-sage-900 dark:text-sage-200">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Đã tiếp nhận &amp; mã hóa PIN (SHA-256) thành công
              </div>
              <h2 className="mt-3 text-xl font-extrabold text-slate-900 sm:text-2xl dark:text-slate-50">
                Mã bí mật Hộp thư 2 chiều của em
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Hãy lưu lại mã này cùng mật khẩu phụ 4 số để xem phản hồi của Tổ tư vấn bất cứ lúc
                nào.
              </p>
            </div>
            <span
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-bold ${meta.badgeClass}`}
            >
              <span className={`h-2.5 w-2.5 rounded-full ${meta.dotClass}`} aria-hidden="true" />
              {meta.label} · {meta.shortLabel}
            </span>
          </div>

          <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-sage-200 bg-sage-50/80 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-sage-800 dark:bg-[#101916]">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Mã hồ sơ
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-3">
                <span className="font-mono text-2xl font-extrabold tracking-wider text-sage-800 sm:text-3xl dark:text-sage-200">
                  {createdCase.id}
                </span>
                <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 ring-1 ring-sage-200 dark:bg-[#141f1b] dark:text-slate-200 dark:ring-sage-700">
                  PIN 4 số: <strong className="font-mono">{createdCase.displayPin}</strong>
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-sage-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-sage-100 dark:border-sage-700 dark:bg-[#141f1b] dark:text-slate-100 dark:hover:bg-sage-900"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    Đã sao chép
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    Sao chép mã
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => onOpenInboxWithCase(createdCase.id, createdCase.displayPin)}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-sage-600 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-sage-700 dark:bg-sage-500 dark:text-slate-950 dark:hover:bg-sage-400"
              >
                <MessageSquareHeart className="h-4 w-4" aria-hidden="true" />
                Mở Hộp thư ngay
              </button>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 text-sm dark:border-sage-800/80 dark:bg-[#101916]">
            <p className="font-bold text-slate-900 dark:text-slate-100">
              Kết quả sàng lọc minh bạch (Lớp 1 + Lớp 2):
            </p>
            <p className="mt-1 text-slate-700 dark:text-slate-300">
              <span className="font-semibold text-sage-700 dark:text-sage-300">
                [{createdCase.layer1Log?.contextLabel}]
              </span>{' '}
              {createdCase.layer2Assessment?.levelReason}
            </p>
            {createdCase.layer1Log?.falsePositivePrevented && (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                Bộ lọc ngữ cảnh tuổi teen đã nhận diện cách nói quá/tiếng lóng và ngăn báo động giả.
              </p>
            )}
          </div>
        </section>

        {/* GIAO THỨC MỨC ĐỎ KHẨN CẤP */}
        {isRed ? (
          <section className="space-y-4 rounded-3xl border-2 border-red-400 bg-red-50/90 p-5 shadow-sm sm:p-7 dark:border-red-700 dark:bg-red-950/40">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-600 text-white">
                <ShieldAlert className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 className="text-lg font-extrabold text-red-900 dark:text-red-100">
                  Hỗ trợ khẩn cấp Mức Đỏ – Em không phải đối mặt một mình
                </h3>
                <p className="mt-1 text-sm text-red-900/90 dark:text-red-200">
                  Hệ thống nhận thấy em đang ở trong tình huống có nguy cơ ảnh hưởng đến an toàn
                  hoặc sức khỏe tinh thần. Hồ sơ đã được đẩy lên <strong>ưu tiên số 1</strong> của
                  Tổ tư vấn {SCHOOL_CONFIG.name}.
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <a
                href="tel:111"
                className="flex min-h-[56px] items-center justify-center gap-2.5 rounded-2xl bg-red-600 px-4 py-3 text-center text-base font-bold text-white shadow-md transition hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
              >
                <PhoneCall className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>Gọi ngay Tổng đài 111 (Miễn phí 24/7)</span>
              </a>
              <a
                href={`tel:${cleanHotlineTel}`}
                className="flex min-h-[56px] items-center justify-center gap-2.5 rounded-2xl border-2 border-red-600 bg-white px-4 py-3 text-center text-base font-bold text-red-700 transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 dark:bg-[#1a1112] dark:text-red-200 dark:hover:bg-red-950"
              >
                <PhoneCall className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>Hotline Tổ tư vấn: {SCHOOL_CONFIG.hotline}</span>
              </a>
            </div>

            {/* Tùy chọn tự nguyện mở khóa danh tính */}
            <div className="rounded-2xl border border-red-200 bg-white p-4 sm:p-5 dark:border-red-900 dark:bg-[#131f1a]">
              <h4 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-50">
                <UserCheck className="h-5 w-5 text-red-600 dark:text-red-400" aria-hidden="true" />
                {createdCase.identityDisclosure?.consented
                  ? 'Thông tin định danh đã gửi kín cho Tổ tư vấn'
                  : 'Tùy chọn tự nguyện mở khóa danh tính (Không bắt buộc)'}
              </h4>
              {createdCase.identityDisclosure?.consented || disclosureSaved ? (
                <div className="mt-3 rounded-xl bg-emerald-50 p-3.5 text-sm font-medium text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200">
                  Đã gửi thông tin liên hệ kín đáo tới Tổ tư vấn (
                  {createdCase.identityDisclosure?.fullName || fullName} – Lớp{' '}
                  {createdCase.identityDisclosure?.className || className}
                  {(createdCase.identityDisclosure?.phone || phone) &&
                    ` – SĐT/Zalo: ${createdCase.identityDisclosure?.phone || phone}`}
                  ). Thầy cô sẽ bảo mật tuyệt đối thông tin này.
                </div>
              ) : (
                <>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    Mặc định em vẫn hoàn toàn ẩn danh. Chỉ khi em <strong>chủ động đồng ý</strong>{' '}
                    bên dưới, Tổ tư vấn mới biết thông tin để hỗ trợ trực tiếp và bảo mật kín đáo
                    cho em.
                  </p>
                  <label className="mt-3 flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-sage-800 dark:bg-[#101916]">
                    <input
                      type="checkbox"
                      checked={consentIdentity}
                      onChange={(e) => setConsentIdentity(e.target.checked)}
                      className="mt-1 h-5 w-5 shrink-0 rounded border-slate-400 accent-red-600"
                    />
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                      Em tự nguyện đồng ý chia sẻ tên/lớp cho thầy cô Tổ tư vấn để được hỗ trợ trực
                      tiếp, an toàn.
                    </span>
                  </label>

                  {consentIdentity && (
                    <form onSubmit={handleSaveDisclosure} className="mt-4 space-y-3">
                      <div className="grid gap-3 sm:grid-cols-3">
                        <div>
                          <label
                            htmlFor="vol-name"
                            className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                          >
                            Họ và tên *
                          </label>
                          <input
                            id="vol-name"
                            type="text"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="VD: Nguyễn Minh Anh"
                            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base text-slate-900 focus:border-sage-600 focus:outline-none focus:ring-2 focus:ring-sage-500/30 dark:border-sage-700 dark:bg-[#0f1714] dark:text-slate-100"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="vol-class"
                            className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                          >
                            Lớp *
                          </label>
                          <input
                            id="vol-class"
                            type="text"
                            value={className}
                            onChange={(e) => setClassName(e.target.value)}
                            placeholder="VD: 8A3"
                            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base text-slate-900 focus:border-sage-600 focus:outline-none focus:ring-2 focus:ring-sage-500/30 dark:border-sage-700 dark:bg-[#0f1714] dark:text-slate-100"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="vol-phone"
                            className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                          >
                            SĐT (nếu có)
                          </label>
                          <input
                            id="vol-phone"
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="VD: 09xx xxx xxx"
                            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base text-slate-900 focus:border-sage-600 focus:outline-none focus:ring-2 focus:ring-sage-500/30 dark:border-sage-700 dark:bg-[#0f1714] dark:text-slate-100"
                          />
                        </div>
                      </div>
                      {disclosureError && (
                        <p className="text-sm font-medium text-red-700 dark:text-red-300">
                          {disclosureError}
                        </p>
                      )}
                      <button
                        type="submit"
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-red-700"
                      >
                        <UserCheck className="h-4 w-4" aria-hidden="true" />
                        Gửi thông tin liên hệ kín đáo
                      </button>
                    </form>
                  )}
                </>
              )}
            </div>
          </section>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            <section className="rounded-3xl border border-sage-200 bg-white p-5 shadow-sm sm:p-6 dark:border-sage-800 dark:bg-[#131f1a]">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sage-100 text-sage-700 dark:bg-sage-900 dark:text-sage-200">
                  <HeartHandshake className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
                    {guide.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Gợi ý kỹ năng ứng xử cho nhóm: {createdCase.category}
                  </p>
                </div>
              </div>
              <ul className="mt-4 space-y-2.5">
                {guide.tips.map((tip, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 rounded-xl bg-sage-50/80 p-3 text-sm text-slate-800 dark:bg-[#101916] dark:text-slate-200"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sage-600 text-xs font-bold text-white dark:bg-sage-500 dark:text-slate-950">
                      {idx + 1}
                    </span>
                    <span className="min-w-0 break-words">{tip}</span>
                  </li>
                ))}
              </ul>
            </section>

            <BreathingExercise />
          </div>
        )}

        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={handleResetAll}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-sage-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-sage-100 dark:border-sage-700 dark:bg-[#131f1a] dark:text-slate-200 dark:hover:bg-sage-900"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Gửi một tâm sự ẩn danh mới
          </button>
        </div>
      </div>
    );
  }

  // ==================== BƯỚC 2: SÀNG LỌC LỚP 2 (4 CÂU HỎI DASS-21/SDQ) ====================
  if (step === 'layer2' && layer1Log) {
    return (
      <form onSubmit={handleStep2Submit} className="space-y-5">
        <div className="rounded-3xl border border-amber-300 bg-amber-50/90 p-5 sm:p-6 dark:border-amber-800 dark:bg-amber-950/40">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-200/80 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200">
              <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                Bước 2/3 · Sàng lọc Lớp 2 (Thang đo DASS-21 / SDQ rút gọn)
              </p>
              <h2 className="mt-1 text-lg font-extrabold text-slate-900 sm:text-xl dark:text-slate-50">
                Trả lời nhanh 4 câu hỏi để nhận hỗ trợ đúng mức độ của em
              </h2>
              <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                {layer1Log.explanation}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {LAYER2_QUESTIONS.map((q, qIdx) => (
            <fieldset
              key={q.id}
              className="rounded-2xl border border-sage-200 bg-white p-4 shadow-sm sm:p-5 dark:border-sage-800 dark:bg-[#131f1a]"
            >
              <legend className="sr-only">{q.text}</legend>
              <p className="text-xs font-bold text-sage-700 dark:text-sage-300">
                Câu {qIdx + 1}/4 · {q.dimension}
              </p>
              <p className="mt-1 text-base font-bold text-slate-900 dark:text-slate-50">{q.text}</p>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {LAYER2_OPTIONS.map((opt) => {
                  const selected = answers[qIdx] === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={`flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition ${
                        selected
                          ? 'border-sage-600 bg-sage-100 text-sage-900 ring-2 ring-sage-500/30 dark:border-sage-400 dark:bg-sage-900/70 dark:text-sage-100'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-sage-50 dark:border-sage-800 dark:bg-[#101916] dark:text-slate-200 dark:hover:bg-sage-900/40'
                      }`}
                    >
                      <input
                        type="radio"
                        name={q.id}
                        value={opt.value}
                        checked={selected}
                        onChange={() => {
                          setAnswers((prev) => {
                            const next = [...prev];
                            next[qIdx] = opt.value;
                            return next;
                          });
                          setError('');
                        }}
                        className="h-4 w-4 shrink-0 accent-sage-600"
                      />
                      <span>{opt.label}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setStep('compose');
              setError('');
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-sage-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-sage-100 dark:border-sage-700 dark:bg-[#131f1a] dark:text-slate-200 dark:hover:bg-sage-900"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Quay lại sửa nội dung
          </button>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-sage-600 px-6 py-3 text-base font-bold text-white shadow-sm transition hover:bg-sage-700 disabled:opacity-60 dark:bg-sage-500 dark:text-slate-950 dark:hover:bg-sage-400"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            {submitting ? 'Đang phân tích & mã hóa...' : 'Hoàn tất & Nhận Mã bí mật'}
          </button>
        </div>
      </form>
    );
  }

  // ==================== BƯỚC 1: HERO 2 CỘT + FORM GỬI TÂM SỰ ====================
  return (
    <div className="space-y-6">
      {/* HERO SECTION 2 CỘT CÂN ĐỐI */}
      <section className="rounded-3xl border border-sage-200 bg-gradient-to-br from-sage-100/80 via-white to-emerald-50/70 p-5 shadow-sm sm:p-8 dark:border-sage-800 dark:from-[#13221a] dark:via-[#111c17] dark:to-[#0f1915]">
        <div className="grid items-center gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Cột trái: Thông điệp & 2 nút hành động chính */}
          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-600 px-3 py-1 text-xs font-bold text-white dark:bg-sage-500 dark:text-slate-950">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Không lưu IP · {SCHOOL_CONFIG.name}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-sage-300 bg-white/90 px-3 py-1 text-xs font-semibold text-sage-800 dark:border-sage-700 dark:bg-[#141f1b] dark:text-sage-200">
                Sàng lọc 3 lớp thông minh
              </span>
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl lg:text-4xl dark:text-slate-50">
              Không gian an toàn để em sẻ chia mọi nỗi lòng tuổi học trò
            </h1>

            <p className="text-sm leading-relaxed text-slate-700 sm:text-base dark:text-slate-300">
              Mọi tâm sự về áp lực học tập, bạn bè, gia đình hay bạo lực học đường đều được bảo vệ
              riêng tư và kết nối 2 chiều với Tổ tư vấn tâm lý nhà trường qua Mã bí mật.
            </p>

            {/* 2 nút hành động chính */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#confession-form"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-sage-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-sage-700 sm:text-base dark:bg-sage-500 dark:text-slate-950 dark:hover:bg-sage-400"
              >
                <span>Gửi tâm sự / Tố giác</span>
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={onGoToInbox}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-sage-300 bg-white px-5 py-3 text-sm font-bold text-sage-900 transition hover:bg-sage-100 sm:text-base dark:border-sage-700 dark:bg-[#141f1b] dark:text-sage-100 dark:hover:bg-sage-900"
              >
                <MessageSquareHeart className="h-4 w-4 text-sage-600 dark:text-sage-400" aria-hidden="true" />
                <span>Hộp thư của tôi</span>
              </button>
            </div>
          </div>

          {/* Cột phải: Thẻ tóm tắt quy trình 3 lớp & hỗ trợ */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-sage-200/90 bg-white/95 p-4 shadow-sm sm:p-5 dark:border-sage-800 dark:bg-[#141f1b]">
              <div className="flex items-center justify-between border-b border-sage-100 pb-2.5 dark:border-sage-800">
                <span className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-sage-800 dark:text-sage-300">
                  <Layers className="h-4 w-4" aria-hidden="true" />
                  Cơ chế bảo vệ 3 lớp
                </span>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                  2 Chế độ gửi
                </span>
              </div>

              <div className="mt-3 space-y-2.5 text-xs">
                <div className="flex items-start gap-2.5 rounded-xl bg-sage-50/80 p-2.5 dark:bg-[#101916]">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-600 font-bold text-white">
                    1
                  </span>
                  <div>
                    <p className="font-bold text-slate-900 dark:text-slate-100">
                      Lọc ngữ cảnh tuổi teen
                    </p>
                    <p className="text-slate-600 dark:text-slate-300">
                      Nhận diện tiếng lóng nói quá, tránh báo động giả.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 rounded-xl bg-sage-50/80 p-2.5 dark:bg-[#101916]">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-amber-500 font-bold text-slate-950">
                    2
                  </span>
                  <div>
                    <p className="font-bold text-slate-900 dark:text-slate-100">
                      Sàng lọc DASS-21/SDQ + AI
                    </p>
                    <p className="text-slate-600 dark:text-slate-300">
                      Phân loại chính xác Mức Xanh / Vàng / Đỏ.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 rounded-xl bg-sage-50/80 p-2.5 dark:bg-[#101916]">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-red-600 font-bold text-white">
                    3
                  </span>
                  <div>
                    <p className="font-bold text-slate-900 dark:text-slate-100">
                      Hộp thư 2 chiều &amp; Tổng đài 111
                    </p>
                    <p className="text-slate-600 dark:text-slate-300">
                      Cấp mã <code className="font-mono font-bold">AT-XXXX</code> kết nối Tổ tư
                      vấn tức thì.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FORM GỬI TÂM SỰ */}
      <form
        id="confession-form"
        onSubmit={handleStep1Continue}
        className="space-y-5 rounded-3xl border border-sage-200 bg-white p-4 shadow-sm sm:p-7 dark:border-sage-800 dark:bg-[#131f1a]"
      >
        {/* Bộ chọn 2 chế độ gửi */}
        <div>
          <span className="block text-sm font-extrabold text-slate-900 dark:text-slate-100">
            Chọn chế độ gửi tâm sự / tố giác
          </span>
          <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setSubmitMode('anonymous');
                if (error) setError('');
              }}
              aria-pressed={submitMode === 'anonymous'}
              className={`flex min-h-[60px] items-start gap-3 rounded-2xl border p-4 text-left transition ${
                submitMode === 'anonymous'
                  ? 'border-sage-600 bg-sage-50 ring-2 ring-sage-500/30 dark:border-sage-400 dark:bg-sage-900/60'
                  : 'border-sage-200 bg-white hover:bg-sage-50/70 dark:border-sage-800 dark:bg-[#101916] dark:hover:bg-sage-900/30'
              }`}
            >
              <div
                className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  submitMode === 'anonymous'
                    ? 'bg-sage-600 text-white dark:bg-sage-500 dark:text-slate-950'
                    : 'bg-sage-100 text-sage-700 dark:bg-sage-900 dark:text-sage-300'
                }`}
              >
                <Lock className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-slate-50">
                  Chế độ 1 – Gửi Ẩn danh (Mặc định)
                </p>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  Không cần tên tuổi. Nhận Mã bí mật + PIN 4 số để chat 2 chiều.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setSubmitMode('identified');
                if (error) setError('');
              }}
              aria-pressed={submitMode === 'identified'}
              className={`flex min-h-[60px] items-start gap-3 rounded-2xl border p-4 text-left transition ${
                submitMode === 'identified'
                  ? 'border-sage-600 bg-sage-50 ring-2 ring-sage-500/30 dark:border-sage-400 dark:bg-sage-900/60'
                  : 'border-sage-200 bg-white hover:bg-sage-50/70 dark:border-sage-800 dark:bg-[#101916] dark:hover:bg-sage-900/30'
              }`}
            >
              <div
                className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  submitMode === 'identified'
                    ? 'bg-sage-600 text-white dark:bg-sage-500 dark:text-slate-950'
                    : 'bg-sage-100 text-sage-700 dark:bg-sage-900 dark:text-sage-300'
                }`}
              >
                <UserCheck className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-slate-50">
                  Chế độ 2 – Định danh với Tổ tư vấn
                </p>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  Cần hỗ trợ trực tiếp. Thầy cô liên hệ kín đáo, vẫn cấp Mã theo dõi.
                </p>
              </div>
            </button>
          </div>

          {submitMode === 'identified' && (
            <div className="mt-3 space-y-3 rounded-2xl border border-sage-300 bg-sage-50/70 p-4 dark:border-sage-700 dark:bg-[#101916]">
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="ident-fullname"
                    className="mb-1 block text-xs font-bold text-slate-800 dark:text-slate-200"
                  >
                    Họ và tên *
                  </label>
                  <input
                    id="ident-fullname"
                    type="text"
                    value={identFullName}
                    onChange={(e) => {
                      setIdentFullName(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="VD: Nguyễn Văn A"
                    className="min-h-[44px] w-full rounded-xl border border-sage-300 bg-white px-3.5 text-base text-slate-900 focus:border-sage-600 focus:outline-none focus:ring-2 focus:ring-sage-500/30 dark:border-sage-700 dark:bg-[#0f1714] dark:text-slate-100"
                  />
                </div>
                <div>
                  <label
                    htmlFor="ident-class"
                    className="mb-1 block text-xs font-bold text-slate-800 dark:text-slate-200"
                  >
                    Lớp *
                  </label>
                  <input
                    id="ident-class"
                    type="text"
                    value={identClassName}
                    onChange={(e) => {
                      setIdentClassName(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="VD: 9A1"
                    className="min-h-[44px] w-full rounded-xl border border-sage-300 bg-white px-3.5 text-base text-slate-900 focus:border-sage-600 focus:outline-none focus:ring-2 focus:ring-sage-500/30 dark:border-sage-700 dark:bg-[#0f1714] dark:text-slate-100"
                  />
                </div>
                <div>
                  <label
                    htmlFor="ident-phone"
                    className="mb-1 block text-xs font-bold text-slate-800 dark:text-slate-200"
                  >
                    Số điện thoại / Zalo (tùy chọn)
                  </label>
                  <input
                    id="ident-phone"
                    type="tel"
                    value={identPhone}
                    onChange={(e) => setIdentPhone(e.target.value)}
                    placeholder="VD: 09xx xxx xxx"
                    className="min-h-[44px] w-full rounded-xl border border-sage-300 bg-white px-3.5 text-base text-slate-900 focus:border-sage-600 focus:outline-none focus:ring-2 focus:ring-sage-500/30 dark:border-sage-700 dark:bg-[#0f1714] dark:text-slate-100"
                  />
                </div>
              </div>
              <p className="flex items-start gap-2 text-xs font-medium text-sage-900 dark:text-sage-200">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-sage-700 dark:text-sage-300"
                  aria-hidden="true"
                />
                <span>
                  Thông tin danh tính chỉ hiển thị riêng cho thầy/cô Tổ tư vấn tâm lý để hỗ trợ
                  trực tiếp, tuyệt đối không công khai.
                </span>
              </p>
            </div>
          )}
        </div>

        {/* Nhóm vấn đề */}
        <div>
          <label className="block text-sm font-extrabold text-slate-900 dark:text-slate-100">
            1. Em đang muốn chia sẻ về nhóm vấn đề nào?
          </label>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`inline-flex min-h-[44px] items-center rounded-xl border px-3.5 py-2 text-left text-sm font-semibold transition ${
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
        </div>

        {/* 3 tình huống mẫu thử nhanh */}
        <div className="rounded-2xl border border-dashed border-sage-300 bg-sage-50/60 p-4 dark:border-sage-700 dark:bg-sage-950/40">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-sage-800 dark:text-sage-300">
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
            Tình huống mẫu thử nhanh (Dành cho trải nghiệm &amp; Ban giám khảo)
          </div>
          <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
            {QUICK_SAMPLES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => handleApplySample(sample)}
                className="flex min-h-[52px] flex-col items-start justify-center rounded-xl border border-sage-200 bg-white px-3.5 py-2.5 text-left transition hover:border-sage-500 hover:bg-sage-50 dark:border-sage-800 dark:bg-[#131f1a] dark:hover:border-sage-500 dark:hover:bg-sage-900/50"
              >
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {sample.label}
                </span>
                <span className="mt-0.5 text-[11px] font-medium text-sage-700 dark:text-sage-300">
                  {sample.badge}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Nội dung tâm sự + Minh chứng */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="confession-input"
              className="block text-sm font-extrabold text-slate-900 dark:text-slate-100"
            >
              2. Viết điều em đang trăn trở
            </label>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {content.trim().length} ký tự
            </span>
          </div>
          <textarea
            id="confession-input"
            rows={5}
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              if (error) setError('');
            }}
            placeholder="Hãy kể lại điều khiến em lo lắng, buồn bã hoặc khó xử..."
            className="mt-2 w-full rounded-2xl border border-sage-300 bg-white p-4 text-base leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-sage-600 focus:outline-none focus:ring-2 focus:ring-sage-500/30 dark:border-sage-700 dark:bg-[#0f1714] dark:text-slate-100 dark:placeholder:text-slate-500"
          />

          {/* Khu vực đính kèm ảnh minh chứng */}
          <div className="mt-3 rounded-2xl border border-dashed border-sage-300 bg-sage-50/50 p-4 dark:border-sage-700 dark:bg-[#101916]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Kho minh chứng đính kèm (không bắt buộc, tối đa 3 ảnh)
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Tự động xóa dữ liệu vị trí/thiết bị (EXIF) trước khi lưu trữ an toàn qua
                  Cloudinary.
                </p>
              </div>

              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-sage-300 bg-white px-4 py-2 text-xs font-bold text-sage-800 shadow-sm transition hover:bg-sage-100 dark:border-sage-700 dark:bg-[#141f1b] dark:text-sage-200 dark:hover:bg-sage-900">
                <ImagePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{uploadingImage ? 'Đang xử lý ảnh...' : 'Chọn ảnh bằng chứng'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploadingImage || evidenceImages.length >= 3}
                  onChange={handleEvidenceSelect}
                  className="sr-only"
                />
              </label>
            </div>

            {imageError && (
              <p className="mt-2 text-xs font-medium text-red-700 dark:text-red-300">
                {imageError}
              </p>
            )}

            {evidenceImages.length > 0 && (
              <div className="mt-3 grid grid-cols-3 gap-2.5 sm:flex sm:flex-wrap">
                {evidenceImages.map((img, idx) => (
                  <div
                    key={idx}
                    className="group relative overflow-hidden rounded-xl border border-sage-300 bg-white shadow-sm dark:border-sage-700"
                  >
                    <img
                      src={img.url}
                      alt={`Ảnh bằng chứng ${idx + 1}`}
                      className="h-24 w-full object-cover sm:w-24"
                    />
                    <button
                      type="button"
                      aria-label={`Xóa ảnh ${idx + 1}`}
                      onClick={() =>
                        setEvidenceImages((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900/80 text-white transition hover:bg-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Mật khẩu phụ 4 số cho Hộp thư 2 chiều */}
        <div className="rounded-2xl border border-sage-200 bg-sage-50/70 p-4 dark:border-sage-800 dark:bg-[#101916]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0 flex-1">
              <label
                htmlFor="student-pin"
                className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900 dark:text-slate-100"
              >
                <KeyRound className="h-4 w-4 text-sage-700 dark:text-sage-300" aria-hidden="true" />
                3. Đặt mật khẩu phụ 4 số (để mở lại Hộp thư 2 chiều)
              </label>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                Mã PIN được băm một chiều SHA-256 trước khi lưu; chỉ em biết để đọc phản hồi.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                id="student-pin"
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={4}
                value={pin}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                  setPin(digits);
                  if (error) setError('');
                }}
                placeholder="VD: 1234"
                className="min-h-[44px] w-32 rounded-xl border border-sage-300 bg-white px-3.5 py-2 text-center font-mono text-base font-bold tracking-[0.25em] text-slate-900 focus:border-sage-600 focus:outline-none focus:ring-2 focus:ring-sage-500/30 dark:border-sage-700 dark:bg-[#0f1714] dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => {
                  setPin('1234');
                  if (error) setError('');
                }}
                className="inline-flex min-h-[44px] items-center rounded-xl border border-sage-300 bg-white px-3 py-2 text-xs font-semibold text-sage-800 transition hover:bg-sage-100 dark:border-sage-700 dark:bg-[#141f1b] dark:text-sage-200 dark:hover:bg-sage-900"
              >
                Dùng nhanh 1234
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Hệ thống sàng lọc hỗ trợ định hướng tâm lý học đường, không thay thế chẩn đoán y khoa.
          </p>
          <button
            type="submit"
            disabled={submitting || uploadingImage}
            className="inline-flex min-h-[48px] w-full shrink-0 items-center justify-center gap-2 rounded-2xl bg-sage-600 px-6 py-3 text-base font-bold text-white shadow-sm transition hover:bg-sage-700 disabled:opacity-60 sm:w-auto dark:bg-sage-500 dark:text-slate-950 dark:hover:bg-sage-400"
          >
            <span>{submitting ? 'Đang xử lý...' : 'Gửi tâm sự ẩn danh'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </form>
    </div>
  );
}
