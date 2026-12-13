/* Photos for products: a photo made small enough to keep in the shelf (under 170 kB as a JPEG
   data: URL), trying smaller sizes and qualities in turn. */
// @ts-check

/** The photo as a small JPEG data: URL; throws when it cannot be read or made small enough.
    @param {Blob} file */
export async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    /** @type {HTMLImageElement} */
    const image = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    for (const [largest, quality] of [
      [900, 0.8],
      [700, 0.72],
      [520, 0.65],
      [400, 0.55]
    ]) {
      const scale = Math.min(1, largest / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(image.naturalWidth * scale);
      canvas.height = Math.round(image.naturalHeight * scale);
      /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d')).drawImage(
        image,
        0,
        0,
        canvas.width,
        canvas.height
      );
      const data = canvas.toDataURL('image/jpeg', quality);
      if (data.length < 170000) return data;
    }
    throw new Error('too big');
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** The clipboard's text, trimmed; '' when it is empty; throws when it cannot be read. */
export const clipboardText = async () => (await navigator.clipboard.readText()).trim();
