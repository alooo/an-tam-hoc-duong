import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  setDoc,
  updateDoc,
  arrayUnion,
} from 'firebase/firestore';
import { getFirestoreDb, isFirebaseConfigured } from './firebaseConfig';
import { RISK_META, generateSecretCode } from '../utils/riskAnalyzer';
import {
  checkPinRateLimit,
  generateSalt,
  hashCasePin,
  recordPinFailure,
  resetPinFailure,
  verifyPinMatch,
} from '../utils/security';

const COLLECTION_NAME = 'antam_cases';
const LOCAL_STORAGE_KEY = 'antam_hoc_duong_cases_v1';
const LOCAL_SYNC_EVENT = 'antam_local_cases_updated';

/**
 * 5 hồ sơ mẫu thực tế nạp sẵn khi khởi tạo lần đầu
 * (Đủ Mức Xanh có tiếng lóng chống báo động giả, Mức Vàng áp lực thi cử & gia đình, Mức Đỏ bạo lực học đường)
 */
export function buildSeedCases() {
  const now = Date.now();
  const minsAgo = (m) => new Date(now - m * 60 * 1000).toISOString();

  return [
    {
      id: 'AT-9104',
      pin: '1234',
      category: 'Bạo lực học đường',
      content:
        'Mấy tuần nay một nhóm bạn khối trên hay chặn đường em ở cổng phụ sau giờ tan học, giật cặp và đe dọa nếu em mách thầy cô sẽ đánh em. Em rất sợ đến trường, cảm thấy tuyệt vọng và không dám nói với bố mẹ.',
      evidenceImages: [],
      riskLevel: 'red',
      status: 'in_progress',
      counselorNotes: 'Đã trao đổi kín với GVCN lớp 8A3 sắp xếp cô trực ban đón em ở cổng chính.',
      createdAt: minsAgo(42),
      updatedAt: minsAgo(15),
      layer1Log: {
        triggered: true,
        matchedSlang: [],
        matchedSevereSignals: [
          'bạo lực thể chất / đe dọa trực tiếp',
          'trạng thái bế tắc sâu',
        ],
        matchedModerateSignals: ['né tránh trường học', 'dấu hiệu cô lập / bắt nạt'],
        falsePositivePrevented: false,
        contextLabel: 'Cảnh báo nguy cơ cao – Cần sàng lọc Lớp 2 & Hỗ trợ khẩn',
        explanation:
          'Phát hiện 2 tín hiệu nguy cơ nghiêm trọng (bạo lực thể chất / đe dọa trực tiếp, trạng thái bế tắc sâu). Hệ thống kích hoạt ngay sàng lọc Lớp 2 và giao thức ưu tiên bảo vệ học sinh.',
        needsLayer2: true,
      },
      layer2Assessment: {
        completed: true,
        answers: [3, 2, 3, 3],
        totalScore: 11,
        maxScore: 12,
        aiSource: 'local-heuristic',
        aiSummary:
          'Nguy cơ bạo lực học đường có hành vi chặn đường và đe dọa trực tiếp. Học sinh đã tự nguyện mở khóa danh tính để Tổ tư vấn phối hợp bảo vệ kín đáo.',
        levelReason:
          'Phát hiện dấu hiệu nguy cơ cao kết hợp điểm sàng lọc 11/12. Cần ưu tiên kết nối Tổ tư vấn và bảo vệ an toàn ngay.',
      },
      identityDisclosure: {
        consented: true,
        fullName: 'Nguyễn Minh Anh',
        className: '8A3',
        phone: '0912 345 678',
        disclosedAt: minsAgo(38),
      },
      messages: [
        {
          id: 'm-9104-1',
          sender: 'counselor',
          text: 'Chào Minh Anh, cô Hoa ở Tổ tư vấn đã nhận được chia sẻ của em. Em rất dũng cảm khi lên tiếng. Chiều nay tan học em hãy đi cổng chính cùng cô trực ban, cô sẽ sắp xếp gặp riêng em 10 phút ở phòng Tư vấn một cách hoàn toàn kín đáo nhé.',
          createdAt: minsAgo(20),
        },
        {
          id: 'm-9104-2',
          sender: 'student',
          text: 'Dạ em cảm ơn cô nhiều ạ. Em đang đỡ run hơn rồi, chiều nay tan tiết 5 em sẽ đi về phía văn phòng Đoàn ạ.',
          createdAt: minsAgo(15),
        },
      ],
    },
    {
      id: 'AT-8421',
      pin: '1234',
      category: 'Bạo lực học đường',
      content:
        'Có nhóm lập group chat chụp ảnh chế bêu xấu em trên mạng rồi nhắn tin đe dọa bắt em phải nghỉ trực nhật thay họ. Mấy hôm nay em thấy bế tắc quá, sáng nào cũng không dám đi học.',
      evidenceImages: [],
      riskLevel: 'red',
      status: 'new',
      counselorNotes: '',
      createdAt: minsAgo(18),
      updatedAt: minsAgo(18),
      layer1Log: {
        triggered: true,
        matchedSlang: [],
        matchedSevereSignals: [
          'bạo lực thể chất / đe dọa trực tiếp',
          'bạo lực mạng / cô lập có hệ thống',
        ],
        matchedModerateSignals: ['né tránh trường học', 'khí sắc trầm / tự ti'],
        falsePositivePrevented: false,
        contextLabel: 'Cảnh báo nguy cơ cao – Cần sàng lọc Lớp 2 & Hỗ trợ khẩn',
        explanation:
          'Phát hiện tín hiệu bạo lực mạng kết hợp đe dọa trực tiếp và né tránh trường học. Ưu tiên đẩy lên đầu bảng điều khiển.',
        needsLayer2: true,
      },
      layer2Assessment: {
        completed: true,
        answers: [3, 2, 3, 2],
        totalScore: 10,
        maxScore: 12,
        aiSource: 'local-heuristic',
        aiSummary:
          'Bạo lực mạng đi kèm đe dọa và ép buộc. Học sinh hiện giữ ẩn danh, cần tư vấn viên phản hồi trấn an và hướng dẫn lưu bằng chứng ngay.',
        levelReason: 'Phát hiện dấu hiệu nguy cơ cao kết hợp điểm sàng lọc 10/12.',
      },
      identityDisclosure: {
        consented: false,
        fullName: '',
        className: '',
        phone: '',
        disclosedAt: null,
      },
      messages: [],
    },
    {
      id: 'AT-5208',
      pin: '1234',
      category: 'Áp lực học tập/Thi chuyển cấp',
      content:
        'Gần đến kỳ thi tuyển sinh lớp 10 rồi mà điểm thi thử Toán của em tụt liền 2 lần. Hai tuần nay đêm nào em cũng mất ngủ, tim đập nhanh và sợ làm bố mẹ thất vọng lắm ạ.',
      evidenceImages: [],
      riskLevel: 'yellow',
      status: 'in_progress',
      counselorNotes: 'Theo dõi thêm tuần tới trước đợt khảo sát chất lượng.',
      createdAt: minsAgo(130),
      updatedAt: minsAgo(65),
      layer1Log: {
        triggered: true,
        matchedSlang: [],
        matchedSevereSignals: [],
        matchedModerateSignals: [
          'rối loạn giấc ngủ',
          'triệu chứng lo âu cơ thể',
          'áp lực gia đình / kỳ vọng',
          'áp lực thi chuyển cấp',
        ],
        falsePositivePrevented: false,
        contextLabel: 'Phát hiện dấu hiệu căng thẳng / mâu thuẫn – Kích hoạt Lớp 2',
        explanation:
          'Ghi nhận 4 tín hiệu căng thẳng học tập và giấc ngủ. Đã sàng lọc qua bộ 4 câu hỏi DASS-21/SDQ rút gọn.',
        needsLayer2: true,
      },
      layer2Assessment: {
        completed: true,
        answers: [2, 2, 1, 2],
        totalScore: 7,
        maxScore: 12,
        aiSource: 'local-heuristic',
        aiSummary:
          'Căng thẳng thi chuyển cấp mức trung bình cao kèm rối loạn giấc ngủ. Cần hỗ trợ lập kế hoạch ôn tập và kỹ thuật thư giãn trước khi ngủ.',
        levelReason: 'Điểm thang đo rút gọn đạt 7/12 kèm dấu hiệu lo âu và mất ngủ.',
      },
      identityDisclosure: {
        consented: true,
        fullName: 'Trần Bảo Ngọc',
        className: '9A1',
        phone: '0987 654 321',
        disclosedAt: minsAgo(125),
      },
      messages: [
        {
          id: 'm-5208-1',
          sender: 'counselor',
          text: 'Thầy hiểu áp lực ôn thi lớp 10 giai đoạn nước rút rất nặng nề. Em thử tập bài thở 4-7-8 trong 3 phút trước khi ngủ và chia mục tiêu Toán thành từng chuyên đề nhỏ xem sao. Nếu muốn, em nhắn cho thầy phần kiến thức em đang lo nhất nhé!',
          createdAt: minsAgo(65),
        },
      ],
    },
    {
      id: 'AT-3815',
      pin: '1234',
      category: 'Gia đình',
      content:
        'Dạo này bố mẹ hay cãi nhau và liên tục so sánh điểm số của em với chị họ. Em hay ngồi một mình trong phòng thấy buồn và chán nản, không muốn nói chuyện với ai.',
      evidenceImages: [],
      riskLevel: 'yellow',
      status: 'new',
      counselorNotes: '',
      createdAt: minsAgo(240),
      updatedAt: minsAgo(240),
      layer1Log: {
        triggered: true,
        matchedSlang: [],
        matchedSevereSignals: [],
        matchedModerateSignals: ['áp lực gia đình / kỳ vọng', 'khí sắc trầm / tự ti'],
        falsePositivePrevented: false,
        contextLabel: 'Phát hiện dấu hiệu căng thẳng / mâu thuẫn – Kích hoạt Lớp 2',
        explanation:
          'Ghi nhận căng thẳng từ môi trường gia đình và khí sắc trầm. Đã hoàn tất sàng lọc Lớp 2.',
        needsLayer2: true,
      },
      layer2Assessment: {
        completed: true,
        answers: [1, 2, 1, 2],
        totalScore: 6,
        maxScore: 12,
        aiSource: 'local-heuristic',
        aiSummary:
          'Học sinh chịu tác động cảm xúc từ mâu thuẫn gia đình và sự so sánh. Khuyến nghị lắng nghe đồng cảm và gợi ý cách bộc bạch ranh giới lành mạnh.',
        levelReason: 'Điểm thang đo rút gọn đạt 6/12.',
      },
      identityDisclosure: {
        consented: false,
        fullName: '',
        className: '',
        phone: '',
        disclosedAt: null,
      },
      messages: [],
    },
    {
      id: 'AT-2049',
      pin: '1234',
      category: 'Áp lực học tập/Thi chuyển cấp',
      content:
        'Hôm nay kiểm tra 1 tiết Toán khó muốn chết mất, làm xong câu hình chắc nhảy lầu vì bài kiểm tra mất thôi haha! Mà nói thật thì em chỉ hơi lo phần hình học không gian tuần sau thôi ạ.',
      evidenceImages: [],
      riskLevel: 'green',
      status: 'resolved',
      counselorNotes: 'Lớp 1 lọc chính xác nói quá học đường, không cần can thiệp.',
      createdAt: minsAgo(390),
      updatedAt: minsAgo(360),
      layer1Log: {
        triggered: true,
        matchedSlang: [
          'chết mất vì đề/bài học',
          'nhảy lầu vì bài kiểm tra (ẩn dụ)',
          'ngữ điệu bông đùa/cảm thán',
        ],
        matchedSevereSignals: [],
        matchedModerateSignals: [],
        falsePositivePrevented: true,
        contextLabel: 'Tiếng lóng / Nói quá học đường (Đã chống báo động giả)',
        explanation:
          'Nhận diện cách diễn đạt cường điệu quen thuộc của tuổi teen (chết mất vì đề/bài học, nhảy lầu vì bài kiểm tra) trong ngữ cảnh học tập thông thường. Đã ngăn chặn báo động giả thành công.',
        needsLayer2: false,
      },
      layer2Assessment: {
        completed: false,
        answers: [],
        totalScore: 0,
        maxScore: 12,
        aiSource: 'local-heuristic',
        aiSummary:
          'Ngữ cảnh nói quá học đường đã được Lớp 1 lọc an toàn. Không cần can thiệp khẩn cấp, đã cung cấp gợi ý lập kế hoạch ôn tập.',
        levelReason:
          'Bộ lọc Lớp 1 xác định đây là cách nói quá/tiếng lóng học đường (chống báo động giả), mức độ an toàn.',
      },
      identityDisclosure: {
        consented: false,
        fullName: '',
        className: '',
        phone: '',
        disclosedAt: null,
      },
      messages: [],
    },
  ];
}

export function sortCasesByPriority(cases) {
  return [...cases].sort((a, b) => {
    const pA = RISK_META[a.riskLevel]?.priority ?? 9;
    const pB = RISK_META[b.riskLevel]?.priority ?? 9;
    if (pA !== pB) return pA - pB;
    return (
      new Date(b.updatedAt || b.createdAt).getTime() -
      new Date(a.updatedAt || a.createdAt).getTime()
    );
  });
}

function readLocalCases() {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      const seeded = buildSeedCases();
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : buildSeedCases();
  } catch {
    return buildSeedCases();
  }
}

function writeLocalCases(cases) {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(cases));
    window.dispatchEvent(new CustomEvent(LOCAL_SYNC_EVENT));
  } catch (err) {
    console.warn('[An Tâm Học Đường] Không thể lưu localStorage:', err);
  }
}

let seededRemoteOnce = false;

async function ensureRemoteSeeded(db) {
  if (seededRemoteOnce) return;
  seededRemoteOnce = true;
  try {
    const snap = await getDocs(collection(db, COLLECTION_NAME));
    if (snap.empty) {
      const seeds = buildSeedCases();
      await Promise.all(
        seeds.map((item) => setDoc(doc(db, COLLECTION_NAME, item.id), item))
      );
    }
  } catch (err) {
    console.warn('[An Tâm Học Đường] Bỏ qua nạp mẫu Firestore:', err);
  }
}

export function getStorageMode() {
  return isFirebaseConfigured && Boolean(getFirestoreDb()) ? 'firebase' : 'local';
}

/**
 * Sinh Mã bí mật không trùng lặp mà KHÔNG cần tải danh sách toàn bộ hồ sơ về máy học sinh
 * (Privacy-by-Design).
 */
export async function allocateUniqueCaseCode() {
  const db = getFirestoreDb();
  if (db) {
    for (let i = 0; i < 8; i += 1) {
      const candidate = generateSecretCode();
      try {
        const snap = await getDoc(doc(db, COLLECTION_NAME, candidate));
        if (!snap.exists()) return candidate;
      } catch {
        return candidate;
      }
    }
  }
  const localIds = readLocalCases().map((c) => c.id);
  return generateSecretCode(localIds);
}

/**
 * Lắng nghe danh sách toàn bộ hồ sơ theo thời gian thực (CHỈ gọi khi Tổ tư vấn đã mở khóa PIN)
 */
export function subscribeCases(onUpdate, onError) {
  const db = getFirestoreDb();

  if (db) {
    ensureRemoteSeeded(db);
    const colRef = collection(db, COLLECTION_NAME);
    const unsub = onSnapshot(
      colRef,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        onUpdate(sortCasesByPriority(list));
      },
      (err) => {
        console.warn('[An Tâm Học Đường] Lỗi onSnapshot, dùng dữ liệu cục bộ:', err);
        if (onError) onError(err);
        onUpdate(sortCasesByPriority(readLocalCases()));
      }
    );
    return unsub;
  }

  const emitLocal = () => onUpdate(sortCasesByPriority(readLocalCases()));
  emitLocal();

  const handleStorage = (event) => {
    if (!event.key || event.key === LOCAL_STORAGE_KEY) {
      emitLocal();
    }
  };
  window.addEventListener('storage', handleStorage);
  window.addEventListener(LOCAL_SYNC_EVENT, emitLocal);

  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(LOCAL_SYNC_EVENT, emitLocal);
  };
}

/**
 * Lắng nghe riêng 1 hồ sơ theo Mã bí mật (cho Hộp thư ẩn danh 2 chiều của học sinh)
 */
export function subscribeCaseByCode(rawCode, onUpdate) {
  const code = rawCode.trim().toUpperCase();
  if (!code) return () => {};

  const db = getFirestoreDb();
  if (db) {
    const docRef = doc(db, COLLECTION_NAME, code);
    return onSnapshot(
      docRef,
      (snap) => {
        onUpdate(snap.exists() ? { id: snap.id, ...snap.data() } : null);
      },
      () => {
        const found = readLocalCases().find((c) => c.id.toUpperCase() === code) || null;
        onUpdate(found);
      }
    );
  }

  const emitLocal = () => {
    const found = readLocalCases().find((c) => c.id.toUpperCase() === code) || null;
    onUpdate(found);
  };
  emitLocal();

  const handleStorage = (event) => {
    if (!event.key || event.key === LOCAL_STORAGE_KEY) emitLocal();
  };
  window.addEventListener('storage', handleStorage);
  window.addEventListener(LOCAL_SYNC_EVENT, emitLocal);

  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(LOCAL_SYNC_EVENT, emitLocal);
  };
}

/**
 * Tạo hồ sơ mới: tự động băm PIN 4 số bằng SHA-256 (không lưu plaintext PIN lên database)
 */
export async function createCase(caseRecord) {
  const nowIso = new Date().toISOString();
  const code = caseRecord.id.toUpperCase();
  const salt = generateSalt(16);
  const pinHash = await hashCasePin(code, caseRecord.pin, salt);

  const { pin: _omittedPlainPin, ...rest } = caseRecord;

  const payload = {
    ...rest,
    id: code,
    salt,
    pinHash,
    status: caseRecord.status || 'new',
    counselorNotes: caseRecord.counselorNotes || '',
    evidenceImages: caseRecord.evidenceImages || [],
    createdAt: caseRecord.createdAt || nowIso,
    updatedAt: nowIso,
    identityDisclosure: caseRecord.identityDisclosure || {
      consented: false,
      fullName: '',
      className: '',
      phone: '',
      disclosedAt: null,
    },
    messages: caseRecord.messages || [],
  };

  const db = getFirestoreDb();
  if (db) {
    try {
      await setDoc(doc(db, COLLECTION_NAME, payload.id), payload);
      return payload;
    } catch (err) {
      console.warn('[An Tâm Học Đường] Lưu Firestore lỗi, fallback sang Local:', err);
    }
  }

  const existing = readLocalCases().filter((c) => c.id.toUpperCase() !== payload.id);
  writeLocalCases([payload, ...existing]);
  return payload;
}

export async function verifyCaseAccess(rawCode, rawPin) {
  const code = rawCode.trim().toUpperCase();
  const pin = rawPin.trim();
  if (!code || !pin) {
    return { ok: false, error: 'Vui lòng nhập đầy đủ Mã bí mật và Mật khẩu phụ 4 số.' };
  }

  const rateKey = `inbox:${code}`;
  const limit = checkPinRateLimit(rateKey);
  if (limit.blocked) {
    return {
      ok: false,
      remainingSeconds: limit.remainingSeconds,
      error: `Em đã thử sai quá 5 lần. Vui lòng đợi ${Math.ceil(limit.remainingSeconds / 60)} phút rồi thử lại nhé.`,
    };
  }

  const db = getFirestoreDb();
  let found = null;

  if (db) {
    try {
      const snap = await getDoc(doc(db, COLLECTION_NAME, code));
      if (snap.exists()) {
        found = { id: snap.id, ...snap.data() };
      }
    } catch {
      found = readLocalCases().find((c) => c.id.toUpperCase() === code) || null;
    }
  } else {
    found = readLocalCases().find((c) => c.id.toUpperCase() === code) || null;
  }

  if (!found) {
    return {
      ok: false,
      error: `Không tìm thấy hồ sơ mang mã "${code}". Em kiểm tra lại định dạng (ví dụ: AT-5208) nhé.`,
    };
  }

  const isMatch = await verifyPinMatch(found, pin);
  if (!isMatch) {
    const failure = recordPinFailure(rateKey);
    if (failure.locked) {
      return {
        ok: false,
        error: `Mật khẩu phụ sai quá 5 lần. Tạm khóa tra cứu mã ${code} trong ${failure.remainingSeconds} giây.`,
      };
    }
    return {
      ok: false,
      error: `Mật khẩu phụ 4 số chưa đúng (còn ${failure.attemptsLeft} lần thử).`,
    };
  }

  resetPinFailure(rateKey);
  return { ok: true, caseData: found };
}

export async function sendMessage(rawCode, sender, text, attachments = []) {
  const code = rawCode.trim().toUpperCase();
  const cleanText = String(text || '').trim();
  const cleanAttachments = Array.isArray(attachments)
    ? attachments
        .filter((a) => a && a.url)
        .map((a) => ({
          url: a.url,
          type: a.type === 'video' ? 'video' : 'image',
          name: a.name || 'minh-chung',
        }))
    : [];
  if (!code || (!cleanText && cleanAttachments.length === 0)) return null;

  const message = {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    sender, // 'student' | 'counselor'
    text: cleanText,
    ...(cleanAttachments.length > 0 ? { attachments: cleanAttachments } : {}),
    createdAt: new Date().toISOString(),
  };

  const nowIso = message.createdAt;
  const db = getFirestoreDb();

  if (db) {
    try {
      const docRef = doc(db, COLLECTION_NAME, code);
      const updates = {
        messages: arrayUnion(message),
        updatedAt: nowIso,
      };
      if (sender === 'counselor') {
        updates.status = 'in_progress';
      }
      await updateDoc(docRef, updates);
      return message;
    } catch (err) {
      console.warn('[An Tâm Học Đường] Gửi tin Firestore lỗi, fallback Local:', err);
    }
  }

  const cases = readLocalCases();
  const updated = cases.map((c) => {
    if (c.id.toUpperCase() !== code) return c;
    return {
      ...c,
      status: sender === 'counselor' && c.status === 'new' ? 'in_progress' : c.status,
      updatedAt: nowIso,
      messages: [...(c.messages || []), message],
    };
  });
  writeLocalCases(updated);
  return message;
}

export async function updateCaseStatus(rawCode, status) {
  const code = rawCode.trim().toUpperCase();
  const nowIso = new Date().toISOString();
  const db = getFirestoreDb();

  if (db) {
    try {
      await updateDoc(doc(db, COLLECTION_NAME, code), { status, updatedAt: nowIso });
      return;
    } catch (err) {
      console.warn('[An Tâm Học Đường] Cập nhật trạng thái Firestore lỗi:', err);
    }
  }

  const cases = readLocalCases().map((c) =>
    c.id.toUpperCase() === code ? { ...c, status, updatedAt: nowIso } : c
  );
  writeLocalCases(cases);
}

/**
 * Lưu ghi chú nội bộ riêng của Tổ tư vấn (không hiển thị ở giao diện Học sinh)
 */
export async function updateCounselorNotes(rawCode, counselorNotes) {
  const code = rawCode.trim().toUpperCase();
  const nowIso = new Date().toISOString();
  const db = getFirestoreDb();

  if (db) {
    try {
      await updateDoc(doc(db, COLLECTION_NAME, code), {
        counselorNotes: counselorNotes.trim(),
        updatedAt: nowIso,
      });
      return;
    } catch (err) {
      console.warn('[An Tâm Học Đường] Cập nhật ghi chú nội bộ Firestore lỗi:', err);
    }
  }

  const cases = readLocalCases().map((c) =>
    c.id.toUpperCase() === code
      ? { ...c, counselorNotes: counselorNotes.trim(), updatedAt: nowIso }
      : c
  );
  writeLocalCases(cases);
}

export async function submitIdentityDisclosure(rawCode, { fullName, className, phone }) {
  const code = rawCode.trim().toUpperCase();
  const nowIso = new Date().toISOString();
  const disclosure = {
    consented: true,
    fullName: fullName.trim(),
    className: className.trim(),
    phone: phone.trim(),
    disclosedAt: nowIso,
  };

  const db = getFirestoreDb();
  if (db) {
    try {
      await updateDoc(doc(db, COLLECTION_NAME, code), {
        identityDisclosure: disclosure,
        updatedAt: nowIso,
      });
      return disclosure;
    } catch (err) {
      console.warn('[An Tâm Học Đường] Cập nhật danh tính Firestore lỗi:', err);
    }
  }

  const cases = readLocalCases().map((c) =>
    c.id.toUpperCase() === code
      ? { ...c, identityDisclosure: disclosure, updatedAt: nowIso }
      : c
  );
  writeLocalCases(cases);
  return disclosure;
}

export function resetLocalDemoData() {
  const seeded = buildSeedCases();
  writeLocalCases(seeded);
  return seeded;
}

/**
 * Xuất báo cáo thống kê ẩn danh dạng CSV (phục vụ tổng hợp theo Thông tư 31/2017/TT-BGDĐT).
 * Tuyệt đối KHÔNG xuất nội dung tâm sự thô, ảnh bằng chứng hay họ tên/SĐT học sinh.
 */
export function exportAnonymizedCsv(cases) {
  const riskLabel = { red: 'Mức Đỏ', yellow: 'Mức Vàng', green: 'Mức Xanh' };
  const statusLabel = {
    new: 'Mới tiếp nhận',
    in_progress: 'Đang hỗ trợ',
    resolved: 'Đã ổn định',
  };

  const headers = [
    'Mã hồ sơ',
    'Thời gian tiếp nhận',
    'Nhóm vấn đề',
    'Phân loại nguy cơ',
    'Chống báo động giả (Lớp 1)',
    'Điểm thang đo Lớp 2',
    'Trạng thái xử lý',
    'Tự nguyện mở danh tính',
    'Số tin nhắn trao đổi',
  ];

  const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

  const rows = cases.map((c) => [
    c.id,
    c.createdAt ? new Date(c.createdAt).toLocaleString('vi-VN') : '',
    c.category,
    riskLabel[c.riskLevel] || c.riskLevel,
    c.layer1Log?.falsePositivePrevented ? 'Có' : 'Không',
    c.layer2Assessment?.completed
      ? `${c.layer2Assessment.totalScore}/${c.layer2Assessment.maxScore}`
      : 'Không kích hoạt',
    statusLabel[c.status] || 'Mới tiếp nhận',
    c.identityDisclosure?.consented ? 'Có (Bảo mật tại Tổ TV)' : 'Ẩn danh hoàn toàn',
    (c.messages || []).length,
  ]);

  const csvContent =
    '\uFEFF' + [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `bao-cao-thong-ke-an-danh-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
