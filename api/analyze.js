/**
 * Vercel Serverless Function cho Lớp 2 – Phân tích ngữ nghĩa hỗ trợ Gemini 2.5 Flash.
 * Giữ GEMINI_API_KEY an toàn phía server; tự động trả fallback=true nếu chưa cấu hình key.
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return res.status(200).json({ ok: false, fallback: true, reason: 'missing_api_key' });
  }

  try {
    const { text = '', category = '', layer1Log = {}, questionnaireScore = 0, maxScore = 12 } =
      req.body || {};

    const prompt = [
      'Bạn là chuyên viên sàng lọc tâm lý học đường THCS (không chẩn đoán y khoa).',
      'Hãy viết một nhận xét ngắn gọn bằng tiếng Việt (tối đa 3 câu, trung lập, thấu cảm, thực tế) giải thích mức độ căng thẳng/nguy cơ cho Tổ tư vấn dựa trên dữ liệu sau:',
      `- Nhóm vấn đề: ${category}`,
      `- Điểm thang đo DASS-21/SDQ rút gọn: ${questionnaireScore}/${maxScore}`,
      `- Log Lớp 1: ${layer1Log?.contextLabel || 'Không có'}`,
      `- Nội dung chia sẻ: "${String(text).slice(0, 800)}"`,
      'Chỉ trả về đoạn văn tiếng Việt ngắn gọn, không dùng markdown phức tạp.',
    ].join('\n');

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 220 },
        }),
      }
    );

    if (!response.ok) {
      return res.status(200).json({ ok: false, fallback: true, reason: 'upstream_error' });
    }

    const data = await response.json();
    const summary = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!summary) {
      return res.status(200).json({ ok: false, fallback: true, reason: 'empty_output' });
    }

    return res.status(200).json({ ok: true, summary, source: 'gemini-2.5-flash' });
  } catch {
    return res.status(200).json({ ok: false, fallback: true, reason: 'exception' });
  }
}
