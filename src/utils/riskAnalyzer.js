/**
 * ============================================================================
 * THUẬT TOÁN SÀNG LỌC TÂM LÝ THÔNG MINH 3 LỚP (An Tâm Học Đường)
 * ============================================================================
 * Thiết kế minh bạch, dễ giải thích trước Hội đồng KHKT (Phụ lục VI):
 *  - Lớp 1: Bộ lọc ngữ cảnh tuổi teen (Chống báo động giả tiếng lóng/nói quá)
 *  - Lớp 2: Sàng lọc đa tiêu chí (Thang đo DASS-21/SDQ rút gọn + Hybrid AI Gemini / Offline Heuristic)
 *  - Lớp 3: Định tuyến hỗ trợ & Hộp thư ẩn danh 2 chiều theo Mã bí mật (AT-XXXX)
 */

export const CATEGORIES = [
  'Áp lực học tập/Thi chuyển cấp',
  'Bạo lực học đường',
  'Mâu thuẫn bạn bè',
  'Gia đình',
  'Tâm sự khác',
];

export const QUICK_SAMPLES = [
  {
    id: 'slang',
    label: 'Mẫu 1: Nói quá / Tiếng lóng học đường',
    badge: 'Test chống báo động giả',
    category: 'Áp lực học tập/Thi chuyển cấp',
    content:
      'Trời ơi đề kiểm tra 1 tiết Toán hôm nay khó muốn chết mất, làm xong câu hình học chắc nhảy lầu vì bài kiểm tra này quá haha! Nói thật thì em chỉ hơi lo không kịp ôn phần hàm số trước tuần sau thôi ạ.',
  },
  {
    id: 'exam-stress',
    label: 'Mẫu 2: Áp lực thi vào lớp 10',
    badge: 'Test Mức Vàng + Lớp 2',
    category: 'Áp lực học tập/Thi chuyển cấp',
    content:
      'Sắp thi chuyển cấp vào lớp 10 rồi mà điểm thi thử của em cứ tụt dần. Hai tuần nay đêm nào em cũng mất ngủ, tim đập nhanh, lo lắng không tập trung được và sợ làm bố mẹ thất vọng đến mức chẳng muốn ăn uống gì.',
  },
  {
    id: 'bullying',
    label: 'Mẫu 3: Bị cô lập & Bạo lực học đường',
    badge: 'Test Mức Đỏ khẩn cấp',
    category: 'Bạo lực học đường',
    content:
      'Mấy tuần nay một nhóm bạn cùng khối liên tục chặn đường em sau giờ học, giật cặp và lập nhóm chat bêu xấu, đe dọa nếu em mách thầy cô sẽ đánh em. Em rất sợ đến trường, cảm thấy tuyệt vọng và bế tắc quá.',
  },
];

// 4 câu hỏi rút gọn từ thang đo vị thành niên DASS-21 & SDQ (0–3 điểm/câu, tổng 0–12)
export const LAYER2_QUESTIONS = [
  {
    id: 'q1_anxiety',
    dimension: 'Lo âu / Giấc ngủ (DASS-21)',
    text: 'Trong 2 tuần qua, em có thường xuyên thấy lo âu, tim đập nhanh hoặc khó ngủ vì chuyện này không?',
  },
  {
    id: 'q2_mood',
    dimension: 'Khí sắc / Động lực (DASS-21)',
    text: 'Em có cảm thấy buồn bã kéo dài, kiệt sức hoặc mất hứng thú với những việc em từng thích không?',
  },
  {
    id: 'q3_safety',
    dimension: 'An toàn học đường (SDQ)',
    text: 'Em có cảm thấy sợ hãi khi đến trường, bị cô lập hoặc không an toàn khi ở gần ai đó không?',
  },
  {
    id: 'q4_helpless',
    dimension: 'Mức độ bế tắc (Sàng lọc khẩn)',
    text: 'Em có đang cảm thấy bế tắc, bất lực hoặc nghĩ rằng mình không thể tự vượt qua một mình không?',
  },
];

export const LAYER2_OPTIONS = [
  { value: 0, label: 'Không hề (0đ)' },
  { value: 1, label: 'Thỉnh thoảng (1đ)' },
  { value: 2, label: 'Thường xuyên (2đ)' },
  { value: 3, label: 'Gần như mỗi ngày (3đ)' },
];

// Tập mẫu tiếng lóng / cách nói quá phổ biến của học sinh THCS
const TEEN_SLANG_PATTERNS = [
  {
    pattern: /chết mất\s*(vì|bởi)?\s*(đề|bài|toán|văn|anh|lý|hóa|học|kiểm tra|thi|deadline)/i,
    label: 'chết mất vì đề/bài học',
  },
  {
    pattern: /(khó|mệt|ngán|căng|lú|buồn ngủ|đói|nóng|cười|sốc)\s*muốn chết/i,
    label: 'nói quá "...muốn chết"',
  },
  {
    pattern: /nhảy lầu\s*(vì|bởi)?\s*(bài|đề|kiểm tra|điểm|môn|toán|thi)/i,
    label: 'nhảy lầu vì bài kiểm tra (ẩn dụ)',
  },
  {
    pattern:
      /(chết tiệt|chết dở|chết chắc|rớt môn chết chắc|toang rồi|xỉu ngang|khó muốn xỉu|ngất xỉu vì đề|bài tập giết)/i,
    label: 'cảm thán tuổi teen (toang/xỉu ngang/chết dở)',
  },
  {
    pattern: /(haha|hihi|kkk|lol|đùa thôi|nói quá thôi|:v|xd)/i,
    label: 'ngữ điệu bông đùa/cảm thán',
  },
];

// Tín hiệu nguy cơ CAO (tự hại thực sự, tiếng lóng tự hại viết tắt, bạo lực thể chất, đe dọa, quấy rối nghiêm trọng)
const SEVERE_RISK_PATTERNS = [
  {
    pattern:
      /(không muốn sống|muốn chết thật|tự tử|tự sát|kết thúc cuộc đời|biến mất mãi mãi|đi mãi không về)/i,
    label: 'ý nghĩ tự hại / tuyệt vọng nặng',
  },
  {
    pattern: /(^|[\s,.!?])(44|t\.t|tự làm đau|rạch tay|cắt tay|tự hại|uống thuốc quá liều)($|[\s,.!?])/i,
    label: 'tín hiệu / viết tắt hành vi tự gây thương tích',
  },
  {
    pattern:
      /(bị đánh|đánh hội đồng|chặn đường|đe dọa|đánh em|tát em|xô ngã|trấn lột|bắt nạt nặng|cướp tiền|đập phá đồ)/i,
    label: 'bạo lực thể chất / đe dọa trực tiếp',
  },
  {
    pattern: /(ép buộc|xâm hại|quấy rối|tung ảnh nóng|ảnh nhạy cảm|tống tiền|đe dọa tung ảnh)/i,
    label: 'xâm hại / đe dọa an toàn nghiêm trọng',
  },
  {
    pattern:
      /(nhóm chat bêu xấu|chụp ảnh chế|lập group nói xấu|tẩy chay cả lớp|bắt nạt mạng|bêu rếu trên mạng)/i,
    label: 'bạo lực mạng / cô lập có hệ thống',
  },
  {
    pattern: /(tuyệt vọng|không còn đường lui|không ai cứu|chịu hết nổi rồi)/i,
    label: 'trạng thái bế tắc sâu',
  },
];

// Tín hiệu căng thẳng / nguy cơ TRUNG BÌNH cần sàng lọc Lớp 2
const MODERATE_STRESS_PATTERNS = [
  { pattern: /(mất ngủ|không ngủ được|ác mộng|thức trắng)/i, label: 'rối loạn giấc ngủ' },
  {
    pattern: /(tim đập nhanh|khó thở|run tay|hoảng loạn|lo âu|căng thẳng kéo dài)/i,
    label: 'triệu chứng lo âu cơ thể',
  },
  { pattern: /(chẳng muốn ăn|bỏ ăn|chán ăn|sụt cân|kiệt sức)/i, label: 'ảnh hưởng ăn uống / thể chất' },
  { pattern: /(sợ đến trường|không dám đi học|trốn học|nghỉ học)/i, label: 'né tránh trường học' },
  {
    pattern:
      /(bị cô lập|bị tẩy chay|không có bạn|chơi một mình|nói xấu|giật cặp|trêu chọc|body shaming|miệt thị ngoại hình)/i,
    label: 'dấu hiệu cô lập / bắt nạt / miệt thị',
  },
  {
    pattern: /(bố mẹ cãi nhau|so sánh|chửi mắng|áp lực gia đình|sợ làm bố mẹ thất vọng)/i,
    label: 'áp lực gia đình / kỳ vọng',
  },
  { pattern: /(khóc suốt|vô dụng|ghét bản thân|tụt dốc|bế tắc|chán nản)/i, label: 'khí sắc trầm / tự ti' },
  { pattern: /(thi lớp 10|thi chuyển cấp|điểm thi thử|tụt điểm)/i, label: 'áp lực thi chuyển cấp' },
];

/**
 * LỚP 1: Bộ lọc ngữ cảnh tuổi teen (Chống báo động giả)
 */
export function analyzeLayer1Context(rawText = '', category = '') {
  const text = rawText.trim();
  const matchedSlang = TEEN_SLANG_PATTERNS.filter((item) => item.pattern.test(text)).map(
    (item) => item.label
  );
  const matchedSevereSignals = SEVERE_RISK_PATTERNS.filter((item) => item.pattern.test(text)).map(
    (item) => item.label
  );
  const matchedModerateSignals = MODERATE_STRESS_PATTERNS.filter((item) =>
    item.pattern.test(text)
  ).map((item) => item.label);

  // Luôn ưu tiên an toàn: chỉ coi là "nói quá/tiếng lóng" khi KHÔNG có tín hiệu nguy cơ nghiêm trọng đi kèm
  const hasRealSevere = matchedSevereSignals.length > 0;
  const hasModerate = matchedModerateSignals.length > 0;
  const falsePositivePrevented = matchedSlang.length > 0 && !hasRealSevere;

  let contextLabel = 'Chia sẻ thông thường – Ngữ cảnh ổn định';
  let explanation =
    'Nội dung không chứa từ khóa nguy cơ nghiêm trọng hay dấu hiệu rối loạn kéo dài. Đủ điều kiện phân loại Mức Xanh kèm gợi ý kỹ năng tự chăm sóc.';
  let needsLayer2 = false;

  if (hasRealSevere) {
    contextLabel = 'Cảnh báo nguy cơ cao – Cần sàng lọc Lớp 2 & Hỗ trợ khẩn';
    explanation = `Phát hiện ${matchedSevereSignals.length} tín hiệu nguy cơ nghiêm trọng (${matchedSevereSignals.join(
      ', '
    )}). Hệ thống kích hoạt ngay sàng lọc Lớp 2 và giao thức ưu tiên bảo vệ học sinh.`;
    needsLayer2 = true;
  } else if (falsePositivePrevented && !hasModerate && category !== 'Bạo lực học đường') {
    contextLabel = 'Tiếng lóng / Nói quá học đường (Đã chống báo động giả)';
    explanation = `Nhận diện cách diễn đạt cường điệu quen thuộc của tuổi teen (${matchedSlang.join(
      ', '
    )}) đi kèm ngữ cảnh học tập thông thường, không có dấu hiệu tự hại hay bạo lực thực sự. Đã hạ cảnh báo để tránh báo động giả.`;
    needsLayer2 = false;
  } else if (hasModerate || category === 'Bạo lực học đường') {
    contextLabel = falsePositivePrevented
      ? 'Có tiếng lóng + Dấu hiệu căng thẳng cần sàng lọc Lớp 2'
      : 'Phát hiện dấu hiệu căng thẳng / mâu thuẫn – Kích hoạt Lớp 2';
    explanation = `Ghi nhận ${
      matchedModerateSignals.length > 0
        ? `các tín hiệu căng thẳng (${matchedModerateSignals.join(', ')})`
        : 'nhóm vấn đề nhạy cảm về an toàn học đường'
    }. Mở bộ 4 câu hỏi nhanh rút gọn từ thang đo DASS-21/SDQ để đánh giá chính xác mức độ.`;
    needsLayer2 = true;
  }

  return {
    triggered: hasRealSevere || hasModerate || falsePositivePrevented,
    matchedSlang,
    matchedSevereSignals,
    matchedModerateSignals,
    falsePositivePrevented,
    contextLabel,
    explanation,
    needsLayer2,
  };
}

/**
 * LỚP 2: Sàng lọc đa tiêu chí (Thang đo DASS-21/SDQ + Hybrid AI Serverless / Heuristic dự phòng)
 */
export function sanitizeForAI(rawText = '') {
  return String(rawText)
    // Che mờ địa chỉ email
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[Đã ẩn]')
    // Che mờ số điện thoại (VN & quốc tế, có thể có dấu chấm/gạch ngang/khoảng trắng)
    .replace(/(?:\+?84|0)(?:[\s.-]*\d){8,10}\b/g, '[Đã ẩn]')
    .replace(/\b\d{3,4}[\s.-]?\d{3,4}[\s.-]?\d{3,4}\b/g, '[Đã ẩn]');
}

export async function evaluateLayer2Risk({
  text,
  category,
  layer1Log,
  answers = [],
  hasEvidenceImage = false,
}) {
  const safeAnswers = Array.isArray(answers) ? answers.map((v) => Number(v) || 0) : [];
  const totalScore = safeAnswers.reduce((sum, v) => sum + v, 0);
  const maxScore = LAYER2_QUESTIONS.length * 3; // 12
  const safetyItemScore = safeAnswers[2] ?? 0;
  const helplessItemScore = safeAnswers[3] ?? 0;

  let aiSource = 'local-heuristic';
  let aiSummary = '';

  // Hybrid AI: gọi Serverless Function (/api/analyze) hoặc endpoint cấu hình; tự động fallback offline nếu chưa có key
  const aiEndpoint = import.meta.env.VITE_AI_API_ENDPOINT?.trim() || '/api/analyze';
  const aiApiKey = import.meta.env.VITE_AI_API_KEY?.trim();

  if (aiEndpoint) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4500);
      const res = await fetch(aiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(aiApiKey ? { Authorization: `Bearer ${aiApiKey}` } : {}),
        },
        body: JSON.stringify({
          text: sanitizeForAI(text),
          category,
          layer1Log,
          questionnaireScore: totalScore,
          maxScore,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        if (data?.ok && data?.summary && !data?.fallback) {
          aiSummary = data.summary;
          aiSource = data.source || 'gemini-api';
        }
      }
    } catch {
      // Zero-Crash fallback: dùng bộ chấm điểm nội bộ dự phòng chạy offline
      aiSource = 'local-heuristic';
    }
  }

  // Tính toán phân loại 3 mức: Xanh / Vàng / Đỏ
  const severeCount = layer1Log?.matchedSevereSignals?.length || 0;
  const moderateCount = layer1Log?.matchedModerateSignals?.length || 0;

  let riskLevel = 'green';
  let levelReason = '';

  if (
    severeCount >= 1 ||
    totalScore >= 9 ||
    (safetyItemScore === 3 && helplessItemScore >= 2) ||
    (category === 'Bạo lực học đường' && (totalScore >= 7 || hasEvidenceImage))
  ) {
    riskLevel = 'red';
    levelReason =
      severeCount >= 1
        ? `Phát hiện dấu hiệu nguy cơ cao (${layer1Log.matchedSevereSignals.join(
            ', '
          )}) kết hợp điểm sàng lọc ${totalScore}/${maxScore}. Cần ưu tiên kết nối Tổ tư vấn và kênh hỗ trợ khẩn cấp.`
        : `Điểm thang đo rút gọn đạt ${totalScore}/${maxScore}${
            hasEvidenceImage ? ' kèm ảnh bằng chứng bạo lực học đường' : ''
          }. Cần ưu tiên hỗ trợ ngay.`;
  } else if (
    totalScore >= 4 ||
    moderateCount >= 2 ||
    (layer1Log?.needsLayer2 && totalScore >= 3)
  ) {
    riskLevel = 'yellow';
    levelReason = `Điểm thang đo rút gọn đạt ${totalScore}/${maxScore} kèm dấu hiệu căng thẳng tâm lý (${
      moderateCount > 0 ? layer1Log.matchedModerateSignals.join(', ') : category
    }). Khuyến nghị thực hành ổn định cảm xúc và trao đổi 2 chiều với Tổ tư vấn.`;
  } else {
    riskLevel = 'green';
    levelReason = layer1Log?.falsePositivePrevented
      ? `Bộ lọc Lớp 1 xác định đây là cách nói quá/tiếng lóng học đường (chống báo động giả), điểm nguy cơ ở mức thấp (${totalScore}/${maxScore}).`
      : `Mức độ căng thẳng hiện tại trong ngưỡng tự điều chỉnh tốt (${totalScore}/${maxScore}). Gợi ý các kỹ năng ứng xử tích cực phù hợp nhóm "${category}".`;
  }

  if (!aiSummary) {
    if (riskLevel === 'red') {
      aiSummary =
        'Phân tích đa tiêu chí ghi nhận nguy cơ ảnh hưởng trực tiếp đến an toàn thể chất hoặc tinh thần của học sinh. Hệ thống kích hoạt chế độ ưu tiên Mức Đỏ, đề xuất liên hệ Tổng đài 111 và đẩy hồ sơ lên đầu bảng điều khiển Tổ tư vấn.';
    } else if (riskLevel === 'yellow') {
      aiSummary =
        'Phân tích ghi nhận mức căng thẳng/lo âu trung bình kéo dài có thể ảnh hưởng đến giấc ngủ và học tập. Khuyến nghị học sinh thực hành thở 4-7-8 và duy trì nhắn tin ẩn danh với thầy/cô tư vấn.';
    } else {
      aiSummary =
        'Phân tích ngữ cảnh cho thấy tâm trạng ở ngưỡng an toàn, chưa có chỉ báo khủng hoảng. Học sinh có thể áp dụng gợi ý kỹ năng và quay lại Hộp thư bất cứ lúc nào nếu thấy nặng lòng hơn.';
    }
  }

  return {
    riskLevel,
    layer2Assessment: {
      completed: safeAnswers.length === LAYER2_QUESTIONS.length,
      answers: safeAnswers,
      totalScore,
      maxScore,
      aiSummary,
      aiSource,
      levelReason,
    },
  };
}

/**
 * Gợi ý kỹ năng ứng xử tức thì theo đúng nhóm vấn đề (Mức Xanh / Vàng)
 */
export const COPING_GUIDES = {
  'Áp lực học tập/Thi chuyển cấp': {
    title: 'Gỡ nút thắt áp lực học tập & thi chuyển cấp',
    tips: [
      'Chia nhỏ mục tiêu ôn tập theo khối 25 phút học – 5 phút nghỉ (Pomodoro), tránh nhìn cả núi bài cùng lúc.',
      'Viết ra 3 phần kiến thức yếu nhất để hỏi thầy cô hoặc bạn học thay vì tự lo lắng chung chung.',
      'Giữ khung giờ ngủ cố định trước 23h; bộ não ghi nhớ bài tốt hơn gấp đôi khi được ngủ đủ giấc.',
      'Nhắc bản thân: Điểm số một bài kiểm tra phản ánh kiến thức hiện tại, không định nghĩa giá trị con người em.',
    ],
  },
  'Bạo lực học đường': {
    title: 'Nguyên tắc bảo vệ bản thân trước bạo lực học đường',
    tips: [
      'Em hoàn toàn KHÔNG có lỗi khi bị bắt nạt hay cô lập. Đừng giữ im lặng một mình.',
      'Lưu giữ bằng chứng (ảnh chụp tin nhắn, thời gian, địa điểm xảy ra sự việc) để làm cơ sở bảo vệ em.',
      'Di chuyển cùng bạn bè hoặc ở khu vực có camera/giáo viên khi ra về, tránh đi một mình chỗ vắng.',
      'Hãy nhắn chi tiết cho Tổ tư vấn qua Hộp thư ẩn danh này để thầy cô có phương án hỗ trợ kín đáo, an toàn.',
    ],
  },
  'Mâu thuẫn bạn bè': {
    title: 'Hóa giải mâu thuẫn bạn bè lành mạnh',
    tips: [
      'Cho bản thân 24 giờ "hạ nhiệt" trước khi nhắn tin đáp trả khi đang nóng giận.',
      'Dùng cấu trúc "Mình cảm thấy... khi..." thay vì đổ lỗi để cuộc trò chuyện dễ lắng nghe hơn.',
      'Đặt ranh giới rõ ràng với những mối quan hệ khiến em liên tục tổn thương hoặc bị thao túng.',
      'Tìm một người bạn tin cậy hoặc thầy cô tư vấn để có góc nhìn khách quan hơn.',
    ],
  },
  'Gia đình': {
    title: 'Kết nối và chia sẻ khi áp lực từ gia đình',
    tips: [
      'Chọn lúc không khí gia đình bình tĩnh để viết thư tay hoặc nói nhẹ nhàng về cảm xúc thật của em.',
      'Tách biệt kỳ vọng của người lớn với cảm xúc tự trách của bản thân; em đang cố gắng trong khả năng của mình.',
      'Tạo một "góc an toàn" ngắn 15 phút mỗi ngày để nghe nhạc, vẽ hoặc tập thở 4-7-8 giúp giảm căng thẳng.',
      'Tổ tư vấn có thể lắng nghe ẩn danh và gợi ý cách trò chuyện phù hợp với phụ huynh nếu em cần.',
    ],
  },
  'Tâm sự khác': {
    title: 'Chăm sóc sức khỏe cảm xúc mỗi ngày',
    tips: [
      'Gọi tên đúng cảm xúc em đang trải qua (buồn, mệt, bối rối, cô đơn) giúp não bộ giảm bớt áp lực ngay lập tức.',
      'Vận động nhẹ 10 phút hoặc thực hành 3 chu kỳ tập thở 4-7-8 để điều hòa nhịp tim.',
      'Hạn chế lướt mạng xã hội quá khuya khi tâm trạng đang nhạy cảm.',
      'Mọi tâm sự đều đáng được lắng nghe — em luôn có thể quay lại Hộp thư ẩn danh bất cứ lúc nào.',
    ],
  },
};

export function generateSecretCode(existingCodes = []) {
  const existingSet = new Set(existingCodes.map((c) => c.toUpperCase()));
  for (let i = 0; i < 50; i += 1) {
    const num = Math.floor(1000 + Math.random() * 9000);
    const code = `AT-${num}`;
    if (!existingSet.has(code)) return code;
  }
  return `AT-${String(Date.now()).slice(-4)}`;
}

export const RISK_META = {
  red: {
    label: 'Mức Đỏ',
    shortLabel: 'Khẩn cấp',
    priority: 0,
    colorHex: '#dc2626',
    badgeClass:
      'bg-red-100 text-red-800 border-red-300 dark:bg-red-950/70 dark:text-red-200 dark:border-red-800',
    dotClass: 'bg-red-600 dark:bg-red-400',
  },
  yellow: {
    label: 'Mức Vàng',
    shortLabel: 'Cần quan tâm',
    priority: 1,
    colorHex: '#d97706',
    badgeClass:
      'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-800',
    dotClass: 'bg-amber-500 dark:bg-amber-400',
  },
  green: {
    label: 'Mức Xanh',
    shortLabel: 'Ổn định',
    priority: 2,
    colorHex: '#15803d',
    badgeClass:
      'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-800',
    dotClass: 'bg-emerald-600 dark:bg-emerald-400',
  },
};
