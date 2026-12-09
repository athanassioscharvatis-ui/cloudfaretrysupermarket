const MAX_SOURCE_BYTES = 10 * 1024 * 1024;
const MAX_DIMENSION_PX = 480;
const FALLBACK_DIRECT_UPLOAD_BYTES = 2 * 1024 * 1024;

const CLOUDINARY_CLOUD_NAME =
  (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined)?.trim() || 'nlwbjqdc';
const CLOUDINARY_UPLOAD_PRESET =
  (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined)?.trim() || 'imagesforown';

function getBlobExtension(blob: Blob): string {
  if (blob.type === 'image/webp') return 'webp';
  if (blob.type === 'image/png') return 'png';
  if (blob.type === 'image/gif') return 'gif';
  if (blob.type === 'image/svg+xml') return 'svg';
  return 'jpg';
}

export async function prepareUploadedProductImage(file: File): Promise<Blob> {
  if (!file.type || !file.type.startsWith('image/')) {
    throw new Error('Επιλέξτε έγκυρο αρχείο εικόνας (JPG, PNG, WebP κ.λπ.).');
  }

  if (file.size > MAX_SOURCE_BYTES) {
    throw new Error('Η εικόνα είναι πολύ μεγάλη (μέγιστο όριο 10 MB).');
  }

  if (file.type === 'image/svg+xml') {
    if (file.size > FALLBACK_DIRECT_UPLOAD_BYTES) {
      throw new Error('Η εικόνα SVG είναι πολύ μεγάλη (μέγιστο 2 MB).');
    }
    return file;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Δεν ήταν δυνατή η ανάγνωση της εικόνας.'));
      el.src = objectUrl;
    });

    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (srcW <= 0 || srcH <= 0) {
      throw new Error('Το αρχείο δεν περιέχει έγκυρη εικόνα.');
    }

    const scale = Math.min(1, MAX_DIMENSION_PX / Math.max(srcW, srcH));
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      if (file.size <= FALLBACK_DIRECT_UPLOAD_BYTES) return file;
      throw new Error('Δεν ήταν δυνατή η επεξεργασία της εικόνας.');
    }

    ctx.clearRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const webpBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', 0.85)
    );
    if (webpBlob && webpBlob.size > 0) return webpBlob;

    const jpegBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.85)
    );
    if (jpegBlob && jpegBlob.size > 0) return jpegBlob;

    if (file.size <= FALLBACK_DIRECT_UPLOAD_BYTES) return file;
    throw new Error('Δεν ήταν δυνατή η συμπίεση της εικόνας.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadProductImageToCloudinary(
  blob: Blob,
  fileNameBase = 'product'
): Promise<string> {
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) {
    throw new Error('Λείπουν οι ρυθμίσεις του Cloudinary.');
  }

  const ext = getBlobExtension(blob);
  const safeBase =
    fileNameBase
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 24) || 'product';

  const formData = new FormData();
  formData.append('file', blob, `${safeBase}.${ext}`);
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

  let response: Response;
  try {
    response = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUDINARY_CLOUD_NAME)}/image/upload`,
      {
        method: 'POST',
        body: formData,
      }
    );
  } catch {
    throw new Error(
      'Δεν ήταν δυνατή η σύνδεση με το Cloudinary. Ελέγξτε τη σύνδεσή σας ή χρησιμοποιήστε URL.'
    );
  }

  let payload: { secure_url?: unknown; error?: { message?: unknown } } | null = null;
  try {
    payload = (await response.json()) as {
      secure_url?: unknown;
      error?: { message?: unknown };
    };
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const rawMsg = typeof payload?.error?.message === 'string' ? payload.error.message : '';
    if (rawMsg.toLowerCase().includes('preset')) {
      throw new Error(
        'Το Upload Preset του Cloudinary δεν βρέθηκε ή δεν είναι Unsigned. Ελέγξτε το preset «imagesforown» στο Cloudinary.'
      );
    }
    throw new Error(
      rawMsg
        ? `Σφάλμα Cloudinary: ${rawMsg}`
        : 'Απέτυχε το ανέβασμα της εικόνας στο Cloudinary. Δοκιμάστε ξανά.'
    );
  }

  const secureUrl = typeof payload?.secure_url === 'string' ? payload.secure_url.trim() : '';
  if (!secureUrl.startsWith('https://')) {
    throw new Error('Το Cloudinary δεν επέστρεψε έγκυρο σύνδεσμο εικόνας.');
  }

  return secureUrl;
}
