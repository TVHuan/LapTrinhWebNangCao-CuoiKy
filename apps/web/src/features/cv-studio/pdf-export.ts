'use client';

function sanitizeFileName(raw: string): string {
  const cleaned = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s-_]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 80);
  return `${cleaned || 'internpath-cv'}.pdf`;
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] ?? '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Chuyển khung A4 DOM sang tệp PDF chuẩn A4 (595.28 x 841.89 pt) phía client.
 * Dynamic import `html-to-image` và `pdf-lib` để không tăng bundle các trang khác.
 */
export async function exportElementToPdfFile(element: HTMLElement, title: string): Promise<File> {
  const [{ toJpeg }, { PDFDocument }] = await Promise.all([
    import('html-to-image'),
    import('pdf-lib'),
  ]);

  const dataUrl = await toJpeg(element, {
    quality: 0.92,
    pixelRatio: 2,
    backgroundColor: '#ffffff',
  });

  const jpegBytes = dataUrlToUint8Array(dataUrl);
  const pdf = await PDFDocument.create();
  const image = await pdf.embedJpg(jpegBytes);

  // Standard A4 in PDF points (72 DPI)
  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const page = pdf.addPage([pageWidth, pageHeight]);

  const scale = Math.min(pageWidth / image.width, pageHeight / image.height);
  const drawW = image.width * scale;
  const drawH = image.height * scale;
  page.drawImage(image, {
    x: (pageWidth - drawW) / 2,
    y: pageHeight - drawH,
    width: drawW,
    height: drawH,
  });

  const pdfBytes = await pdf.save();
  const safeCopy = new Uint8Array(pdfBytes.byteLength);
  safeCopy.set(pdfBytes);
  return new File([safeCopy], sanitizeFileName(title), { type: 'application/pdf' });
}

export function triggerBrowserDownload(file: File): void {
  const url = URL.createObjectURL(file);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = file.name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
