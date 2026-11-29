# Hướng dẫn kết nối Firebase Realtime, Cloudinary & Deploy lên Vercel / Netlify

Ứng dụng **An Tâm Học Đường** đã được cấu hình sẵn file `.env` kết nối **Firebase Firestore (`onSnapshot`)** và **Cloudinary (Upload ảnh bằng chứng ẩn danh đã xóa EXIF)**, đồng thời có cơ chế tự động chuyển về **Local Demo Mode** khi ngoại tuyến để không bao giờ trắng trang.

---

## Phần 1: Các dịch vụ đang tích hợp trong `.env`

- **Firebase Firestore:** Dự án `an-tam-hoc-duong` (collection `antam_cases`) đồng bộ thời gian thực giữa điện thoại học sinh và laptop/máy chiếu Tổ tư vấn.
- **Cloudinary:** Cloud Name `tckckkct`, Unsigned Upload Preset `an-toan-hoc-duong`. Ảnh được vẽ lại qua `<canvas>` ở phía trình duyệt để xóa sạch metadata EXIF (GPS, tên điện thoại) trước khi tải lên.
- **Tùy chỉnh thông tin trường học:** Sửa `VITE_SCHOOL_NAME`, `VITE_SCHOOL_HOTLINE`, và `VITE_COUNSELOR_PIN` ngay trong `.env`.

---

## Phần 2: Deploy nhanh lên Vercel (Khuyên dùng – hỗ trợ sẵn `/api/analyze`)

1. Đẩy mã nguồn lên GitHub (file `.gitignore` đã loại trừ `.env` để bảo vệ khóa cấu hình cục bộ).
2. Vào [vercel.com](https://vercel.com) → **Add New Project** → chọn repository của bạn.
3. Trong mục **Environment Variables**, thêm các biến sau từ `.env`:
   - `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_MEASUREMENT_ID`
   - `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET`
   - `VITE_SCHOOL_NAME`, `VITE_SCHOOL_HOTLINE`, `VITE_COUNSELOR_PIN`
   - *(Tùy chọn)* `GEMINI_API_KEY`: nếu điền thêm khóa Gemini API ở đây, endpoint serverless `api/analyze.js` sẽ tự động phân tích ngữ nghĩa Lớp 2 bằng Gemini 2.5 Flash (nếu bỏ trống sẽ chạy bộ chấm điểm nội bộ hoàn toàn ổn định).
4. Giữ mặc định **Build Command:** `npm run build`, **Output Directory:** `dist` → bấm **Deploy**.

---

## Phần 3: Lưu ý Security Rules trên Firestore

- Khi thuyết trình KHKT (chỉ trong thời gian thi): có thể dùng test mode hoặc quy tắc có thời hạn để Ban giám khảo quét QR từ nhiều điện thoại thử nghiệm trực tiếp.
- Khi triển khai chính thức tại trường THCS: bật **Firebase Authentication** cho tài khoản Tổ tư vấn và áp dụng Security Rules phân quyền chặt chẽ:
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /antam_cases/{caseId} {
      // Chỉ Tổ tư vấn đã đăng nhập mới có quyền liệt kê toàn bộ danh sách (list)
      allow list: if request.auth != null && request.auth.token.counselor == true;
      // Học sinh tạo hồ sơ mới hoặc đọc/cập nhật đúng mã bí mật của mình
      allow create, get, update: if true;
      allow delete: if request.auth != null && request.auth.token.counselor == true;
    }
  }
}
```
