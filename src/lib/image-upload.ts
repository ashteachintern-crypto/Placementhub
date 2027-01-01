/**
 * Reads an image File and returns a compact resized Base64 data URL suitable for profile photos.
 */
export async function readAndResizeImageFile(
  file: File,
  options: { maxDimension?: number; quality?: number; maxSourceBytes?: number } = {}
): Promise<string> {
  const { maxDimension = 800, quality = 0.85, maxSourceBytes = 10 * 1024 * 1024 } = options;

  const isImage =
    file.type.startsWith("image/") || /\.(png|jpe?g|webp|gif|svg)$/i.test(file.name);
  if (!isImage) {
    throw new Error("Please select an image file (JPG, PNG, or WebP).");
  }
  if (file.size > maxSourceBytes) {
    throw new Error("Image file is too large (max 10 MB).");
  }

  // Fallback directly to DataURL for vector SVGs or small images when canvas cannot draw
  const readAsRawDataUrl = () =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Could not read image file."));
      reader.readAsDataURL(file);
    });

  if (file.type === "image/svg+xml" || /\.svg$/i.test(file.name)) {
    const raw = await readAsRawDataUrl();
    if (raw.length > 1_500_000) {
      throw new Error("SVG image is too large.");
    }
    return raw;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Invalid or unsupported image file."));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width || 1, img.height || 1));
    const width = Math.max(1, Math.round((img.width || maxDimension) * scale));
    const height = Math.max(1, Math.round((img.height || maxDimension) * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return await readAsRawDataUrl();
    }

    ctx.drawImage(img, 0, 0, width, height);
    const outMime = file.type === "image/png" || file.type === "image/webp" ? file.type : "image/jpeg";
    const dataUrl = canvas.toDataURL(outMime, quality);
    if (dataUrl.length > 1_500_000) {
      return canvas.toDataURL("image/jpeg", 0.72);
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
