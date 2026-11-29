import { cloudinaryConfig, isCloudinaryConfigured } from './firebaseConfig';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5MB

/**
 * Vẽ lại ảnh qua HTMLCanvas để tự động loại bỏ hoàn toàn metadata EXIF
 * (vị trí GPS, tên điện thoại, thời gian chụp) trước khi tải lên, bảo vệ quyền riêng tư học sinh.
 */
function stripExifAndResize(file, maxDimension = 1400, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      try {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob) {
              reject(new Error('Không thể xử lý ảnh'));
              return;
            }
            resolve({
              blob,
              dataUrl: canvas.toDataURL('image/jpeg', 0.72),
            });
          },
          'image/jpeg',
          quality
        );
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Tệp ảnh không hợp lệ'));
    };

    img.src = objectUrl;
  });
}

/**
 * Tải ảnh bằng chứng ẩn danh lên Cloudinary (Unsigned Upload).
 * Tự động xóa EXIF trước khi gửi; nếu chưa cấu hình hoặc mất mạng sẽ fallback về DataURL nén nhẹ.
 */
export async function uploadEvidenceImage(file) {
  if (!file) throw new Error('Chưa chọn tệp ảnh.');
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP.');
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('Dung lượng ảnh tối đa là 5MB.');
  }

  const { blob, dataUrl } = await stripExifAndResize(file);

  if (isCloudinaryConfigured) {
    try {
      const formData = new FormData();
      formData.append('file', blob, `evidence-${Date.now()}.jpg`);
      formData.append('upload_preset', cloudinaryConfig.uploadPreset);
      formData.append('folder', 'an-tam-hoc-duong/evidence');

      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(
          cloudinaryConfig.cloudName
        )}/image/upload`,
        {
          method: 'POST',
          body: formData,
        }
      );

      if (res.ok) {
        const data = await res.json();
        if (data?.secure_url) {
          return {
            url: data.secure_url,
            source: 'cloudinary',
            exifStripped: true,
          };
        }
      }
    } catch (err) {
      console.warn('[An Tâm Học Đường] Upload Cloudinary lỗi, dùng bản nén nội bộ:', err);
    }
  }

  // Fallback nhẹ nếu ngoại tuyến / preset lỗi
  return {
    url: dataUrl,
    source: 'local-fallback',
    exifStripped: true,
  };
}
