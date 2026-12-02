const DEFAULT_CLOUD_NAME = 'tckckkct';
const DEFAULT_UPLOAD_PRESET = 'an-toan-hoc-duong';

export const CLOUDINARY_CLOUD_NAME =
  import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim() || DEFAULT_CLOUD_NAME;
export const CLOUDINARY_UPLOAD_PRESET =
  import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim() || DEFAULT_UPLOAD_PRESET;

const MAX_MEDIA_BYTES = 15 * 1024 * 1024; // 15MB/tệp
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif'];
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-m4v', 'video/3gpp'];

const IDB_NAME = 'antam_media_fallback';
const IDB_STORE = 'files';

function stripExifAndResizeImage(file, maxDimension = 1400, quality = 0.82) {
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

function saveToIndexedDB(key, blob) {
  return new Promise((resolve) => {
    try {
      if (!window.indexedDB) {
        resolve(false);
        return;
      }
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => {
        try {
          const db = req.result;
          const tx = db.transaction(IDB_STORE, 'readwrite');
          tx.objectStore(IDB_STORE).put(blob, key);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch {
          resolve(false);
        }
      };
      req.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

/**
 * Tải lên Ảnh hoặc Video minh chứng qua Cloudinary (/auto/upload).
 * - Ảnh tối đa 5MB (tự động xóa EXIF qua Canvas).
 * - Video tối đa 25MB.
 * - Fallback tự động sang IndexedDB + ObjectURL/DataURL nếu mất mạng hoặc lỗi preset.
 */
export async function uploadMediaEvidence(file, { onProgress } = {}) {
  if (!file) throw new Error('Chưa chọn tệp.');

  const isImage = ALLOWED_IMAGE_TYPES.includes(file.type) || file.type.startsWith('image/');
  const isVideo = ALLOWED_VIDEO_TYPES.includes(file.type) || file.type.startsWith('video/');

  if (!isImage && !isVideo) {
    throw new Error('Chỉ hỗ trợ định dạng ảnh (JPG, PNG, WebP, GIF) hoặc video (MP4, WebM, MOV) phổ biến.');
  }
  if (file.size > MAX_MEDIA_BYTES) {
    throw new Error(`Tệp "${file.name}" vượt quá dung lượng tối đa 15MB/tệp.`);
  }

  const mediaType = isImage ? 'image' : 'video';
  let uploadBlob = file;
  let fallbackUrl = '';

  if (isImage) {
    const processed = await stripExifAndResizeImage(file);
    uploadBlob = processed.blob;
    fallbackUrl = processed.dataUrl;
  } else {
    fallbackUrl = URL.createObjectURL(file);
  }

  if (CLOUDINARY_CLOUD_NAME && CLOUDINARY_UPLOAD_PRESET) {
    try {
      const formData = new FormData();
      formData.append('file', uploadBlob, file.name || `evidence-${Date.now()}`);
      formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
      formData.append('folder', 'an-tam-hoc-duong/evidence');

      const data = await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open(
          'POST',
          `https://api.cloudinary.com/v1_1/${encodeURIComponent(
            CLOUDINARY_CLOUD_NAME
          )}/auto/upload`
        );
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable && typeof onProgress === 'function') {
            onProgress(Math.round((event.loaded / event.total) * 100));
          }
        };
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              resolve(JSON.parse(xhr.responseText));
            } catch {
              reject(new Error('Invalid Cloudinary response'));
            }
          } else {
            reject(new Error(`Cloudinary upload failed (${xhr.status})`));
          }
        };
        xhr.onerror = () => reject(new Error('Network error during upload'));
        xhr.send(formData);
      });

      if (data?.secure_url) {
        if (typeof onProgress === 'function') onProgress(100);
        return {
          url: data.secure_url,
          type: mediaType,
          name: file.name || 'minh-chung',
          source: 'cloudinary',
        };
      }
    } catch (err) {
      console.warn('[An Tâm Học Đường] Upload Cloudinary lỗi, chuyển sang IndexedDB fallback:', err);
    }
  }

  const idbKey = `media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  await saveToIndexedDB(idbKey, uploadBlob);

  return {
    url: fallbackUrl,
    type: mediaType,
    name: file.name || 'minh-chung',
    idbKey,
    source: 'indexeddb',
  };
}

/**
 * Tự động chèn tham số tối ưu dung lượng Cloudinary khi hiển thị:
 * - Ảnh (/image/upload/): f_auto,q_auto,w_<width>,c_limit/ (mặc định w_1200, thumbnail w_480)
 * - Video (/video/upload/): q_auto/
 * - Giữ nguyên link cục bộ (data:, blob:, indexeddb) hoặc link đã có tham số biến đổi.
 */
export function getOptimizedCloudinaryUrl(url, options = {}) {
  if (typeof url !== 'string' || !url) return '';
  if (url.startsWith('data:') || url.startsWith('blob:')) return url;

  const width = options.width || (options.thumbnail ? 480 : 1200);

  if (url.includes('/image/upload/')) {
    const marker = '/image/upload/';
    const [prefix, rest] = url.split(marker);
    if (!rest) return url;
    // Nếu đã có tham số biến đổi (ví dụ f_auto, q_auto, w_...) thì giữ nguyên
    const firstSegment = rest.split('/')[0] || '';
    if (/^(f_|q_|w_|h_|c_|dpr_)/.test(firstSegment) || firstSegment.includes(',')) {
      return url;
    }
    return `${prefix}${marker}f_auto,q_auto,w_${width},c_limit/${rest}`;
  }

  if (url.includes('/video/upload/')) {
    const marker = '/video/upload/';
    const [prefix, rest] = url.split(marker);
    if (!rest) return url;
    const firstSegment = rest.split('/')[0] || '';
    if (/^(f_|q_|w_|h_|c_|vc_)/.test(firstSegment) || firstSegment.includes(',')) {
      return url;
    }
    return `${prefix}${marker}q_auto/${rest}`;
  }

  return url;
}

/**
 * Chuẩn hóa an toàn dữ liệu đính kèm (hỗ trợ cả string URL lẫn object từ Firestore cũ/mới)
 */
export function normalizeAttachments(...sources) {
  const result = [];
  for (const src of sources) {
    if (!src) continue;
    const list = Array.isArray(src) ? src : [src];
    for (const item of list) {
      if (!item) continue;
      if (typeof item === 'string') {
        const cleanUrl = item.trim();
        if (!cleanUrl) continue;
        const isVideo =
          /\.(mp4|webm|mov)(\?|$)/i.test(cleanUrl) || cleanUrl.includes('/video/upload/');
        result.push({
          url: cleanUrl,
          type: isVideo ? 'video' : 'image',
          name: 'Minh chứng',
        });
      } else if (typeof item === 'object') {
        const cleanUrl = String(item.url || item.secure_url || item.src || '').trim();
        if (!cleanUrl) continue;
        const typeStr = String(item.type || item.resource_type || '').toLowerCase();
        const isVideo =
          typeStr.includes('video') ||
          /\.(mp4|webm|mov)(\?|$)/i.test(cleanUrl) ||
          cleanUrl.includes('/video/upload/');
        result.push({
          ...item,
          url: cleanUrl,
          type: isVideo ? 'video' : 'image',
          name: item.name || 'Minh chứng',
        });
      }
    }
  }
  return result;
}
