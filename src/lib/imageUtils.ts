/**
 * Utility to compress and resize uploaded images (logos, signatures)
 * ensuring they stay well under Firestore's 1MB document size limit
 * while maintaining crystal clear visual quality for A4 printing and previews.
 */

export async function compressAndResizeImage(
  fileOrDataUrl: File | string,
  maxWidth = 500,
  maxHeight = 500,
  quality = 0.85
): Promise<string> {
  return new Promise((resolve, reject) => {
    let src = '';
    const isFile = fileOrDataUrl instanceof File;

    const processSrc = (imageSrc: string) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        let { width, height } = img;

        // Calculate proportional dimensions
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(imageSrc);
          return;
        }

        // Smooth resampling
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        // If original file was PNG with transparency, always keep PNG to preserve transparency
        const isPng = isFile ? (fileOrDataUrl as File).type === 'image/png' : imageSrc.startsWith('data:image/png');
        
        let compressedDataUrl = isPng ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', quality);

        // For non-PNGs that are large, optimize with JPEG
        if (!isPng && compressedDataUrl.length > 400000) {
          compressedDataUrl = canvas.toDataURL('image/jpeg', 0.8);
        }

        resolve(compressedDataUrl);
      };

      img.onerror = () => {
        // If image fails to load via canvas, fallback to raw string if valid
        resolve(imageSrc);
      };

      img.src = imageSrc;
    };

    if (isFile) {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (typeof e.target?.result === 'string') {
          processSrc(e.target.result);
        } else {
          reject(new Error('Failed to read image file'));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read image file'));
      reader.readAsDataURL(fileOrDataUrl as File);
    } else {
      processSrc(fileOrDataUrl);
    }
  });
}
