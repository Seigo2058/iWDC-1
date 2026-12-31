/** Shrinks the cropped photo before it is sent for analysis. Falls back to
 *  the original if it can't be compressed. */
export async function compressPhoto(image: Blob): Promise<Blob> {
  try {
    const imageCompression = (await import("browser-image-compression")).default;
    const file = new File([image], "photo.jpg", {
      type: image.type || "image/jpeg",
    });
    return await imageCompression(file, {
      maxWidthOrHeight: 2000,
      maxSizeMB: 2,
      // A web worker can silently hang in sandboxed/CSP-restricted contexts
      // (no message ever comes back, so the await never settles); run on the
      // main thread instead for reliability.
      useWebWorker: false,
    });
  } catch {
    return image;
  }
}
