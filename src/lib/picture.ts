/** Downsize phone photos before saving to the existing image field. */
export async function compactPhoto(
  file: File,
  maxSide = 1200,
): Promise<string> {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 25_000_000
  )
    throw new Error("Choose a JPG, PNG or WebP photo under 25 MB.");
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Photo processing is unavailable.");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.8, 0.65, 0.45, 0.3]) {
      const value = canvas.toDataURL("image/jpeg", quality);
      if (value.length <= 800_000) return value;
    }
    throw new Error("Photo is too large. Choose a smaller one.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
