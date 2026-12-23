const MAX_RAW_FILE_BYTES = 10 * 1024 * 1024;
const AVATAR_SIZE_PX = 512;
const JPEG_QUALITY = 0.88;

interface ImageSource {
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}

async function loadImageSource(file: File): Promise<ImageSource> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fallback über <img>, falls createImageBitmap dieses Format ablehnt
    }
  }

  return new Promise<ImageSource>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth,
        height: img.naturalHeight,
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Das ausgewählte Bild konnte nicht gelesen werden.'));
    };
    img.src = objectUrl;
  });
}

/**
 * Validiert, beschneidet zentriert quadratisch (max. 512×512 px) und komprimiert
 * das gewählte Bild clientseitig als JPEG für schnellen Upload.
 */
export async function prepareAvatarBlob(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Bitte wähle eine gültige Bilddatei aus.');
  }

  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('Das Bild ist zu groß (maximal 10 MB).');
  }

  const image = await loadImageSource(file);
  try {
    const side = Math.min(image.width, image.height);
    if (side <= 0) {
      throw new Error('Das ausgewählte Bild hat keine gültigen Abmessungen.');
    }

    const sx = (image.width - side) / 2;
    const sy = (image.height - side) / 2;
    const targetSize = Math.min(AVATAR_SIZE_PX, side);

    const canvas = document.createElement('canvas');
    canvas.width = targetSize;
    canvas.height = targetSize;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Bildverarbeitung wird von diesem Browser nicht unterstützt.');
    }

    ctx.drawImage(image.source, sx, sy, side, side, 0, 0, targetSize, targetSize);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((result) => resolve(result), 'image/jpeg', JPEG_QUALITY);
    });

    if (!blob) {
      throw new Error('Das Bild konnte nicht komprimiert werden.');
    }

    return blob;
  } finally {
    image.cleanup();
  }
}
