/**
 * Resizes an uploaded image on the client and applies a subtle MARAKI watermark
 * plus listing code on the public preview copy (preserving low-bandwidth efficiency).
 */
export async function processAndWatermarkImage(
  file: File,
  listingCode: string = 'MG-DRAFT',
  maxWidth: number = 960
): Promise<{ dataUrl: string; error?: string }> {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    return { dataUrl: '', error: 'Only JPEG, PNG, or WebP images are allowed.' };
  }
  if (file.size > 6 * 1024 * 1024) {
    return { dataUrl: '', error: 'Image must be 6 MB or smaller.' };
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ dataUrl: String(reader.result) });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        // Subtle semi-transparent watermark in lower-right corner
        const label = `MARAKI · ${listingCode}`;
        const fontSize = Math.max(13, Math.round(width * 0.022));
        ctx.font = `600 ${fontSize}px Inter, system-ui, sans-serif`;
        const metrics = ctx.measureText(label);
        const padX = Math.round(fontSize * 0.65);
        const padY = Math.round(fontSize * 0.35);
        const boxW = metrics.width + padX * 2;
        const boxH = fontSize + padY * 2;
        const x = width - boxW - 14;
        const y = height - boxH - 14;

        ctx.fillStyle = 'rgba(26, 32, 44, 0.42)';
        ctx.fillRect(x, y, boxW, boxH);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.textBaseline = 'top';
        ctx.fillText(label, x + padX, y + padY);

        resolve({ dataUrl: canvas.toDataURL('image/webp', 0.82) });
      };
      img.onerror = () => resolve({ dataUrl: '', error: 'Could not decode image file.' });
      img.src = String(reader.result);
    };
    reader.onerror = () => resolve({ dataUrl: '', error: 'Failed to read image file.' });
    reader.readAsDataURL(file);
  });
}
