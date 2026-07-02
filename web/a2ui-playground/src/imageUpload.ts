const MAX_IMAGE_EDGE = 1280;
const JPEG_QUALITY = 0.85;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('图片加载失败'));
    img.src = src;
  });
}

/** 压缩大图后再以 data URL 发送，降低 LLM 请求体积 */
export async function normalizeImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('仅支持图片文件');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);
    const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('无法处理图片');
    }
    ctx.drawImage(img, 0, 0, width, height);

    const mimeType =
      file.type === 'image/png' || file.type === 'image/webp'
        ? file.type
        : 'image/jpeg';
    return canvas.toDataURL(mimeType, JPEG_QUALITY);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function readImageFiles(files: FileList | File[]): Promise<string[]> {
  const list = Array.from(files).filter((file) => file.type.startsWith('image/'));
  if (list.length === 0) return [];
  return Promise.all(list.map((file) => normalizeImageFile(file)));
}
