/**
 * Utiliti pemampatan dan pengoptimuman gambar di peringkat pelayar (Client-side)
 * Menggunakan HTML5 Canvas untuk membolehkan muat naik fail PNG / JPG bersaiz besar (cth 5MB, 10MB, 20MB)
 * tanpa ralat saiz, sambil mengekalkan ketajaman dan latar belakang lutsinar (transparency).
 */

export interface CompressOptions {
  maxDimension?: number;
  quality?: number;
  outputFormat?: 'image/png' | 'image/jpeg' | 'image/webp';
}

export async function compressAndResizeImage(
  file: File,
  options: CompressOptions = {}
): Promise<string> {
  const {
    maxDimension = 600,
    quality = 0.88,
    outputFormat
  } = options;

  // Jika fail adalah SVG, baca terus sebagai DataURL tanpa mampatan raster
  if (file.type === 'image/svg+xml') {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target?.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca fail gambar daripada peranti.'));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak dapat diproses oleh pelayar.'));
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // Kira perkadaran saiz (Aspect Ratio) jika melebihi had maksima
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(event.target?.result as string);
          return;
        }

        // Lukis gambar ke atas kanvas dengan algoritma lancar
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        // Pilih format: PNG untuk kekalkan transparency bagi logo, JPEG untuk gambar foto
        const isPng = file.type === 'image/png';
        const chosenFormat = outputFormat || (isPng ? 'image/png' : 'image/jpeg');

        let dataUrl = canvas.toDataURL(chosenFormat, chosenFormat === 'image/png' ? undefined : quality);

        // Jika fail PNG berdimensi besar masih menghasilkan string base64 > 600KB,
        // kecilkan sedikit dimensi kanvas supaya muat simpanan awan Firestore & localStorage
        if (isPng && dataUrl.length > 700 * 1024) {
          const scaleFactor = 0.75;
          const retryCanvas = document.createElement('canvas');
          retryCanvas.width = Math.round(width * scaleFactor);
          retryCanvas.height = Math.round(height * scaleFactor);
          const rCtx = retryCanvas.getContext('2d');
          if (rCtx) {
            rCtx.imageSmoothingEnabled = true;
            rCtx.imageSmoothingQuality = 'high';
            rCtx.drawImage(img, 0, 0, retryCanvas.width, retryCanvas.height);
            dataUrl = retryCanvas.toDataURL('image/png');
          }
        }

        resolve(dataUrl);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
}
