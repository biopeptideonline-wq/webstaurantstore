const LOCAL_PRODUCT_IMAGE_RE =
  /^\/(?:image\/products|uploads)\/[A-Za-z0-9_-]+\.(?:avif|gif|webp|png|jpe?g)$/i;

const LOCAL_CONTENT_IMAGE_RE =
  /^\/(?:uploads|image)\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+\.(?:avif|gif|webp|png|jpe?g)$/i;

const IMAGE_EXTENSION_RE = /\.(?:avif|gif|webp|png|jpe?g)$/i;

export function isVercelBlobImageUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:") return false;
    if (!parsed.hostname.toLowerCase().endsWith(".blob.vercel-storage.com")) {
      return false;
    }
    return IMAGE_EXTENSION_RE.test(parsed.pathname);
  } catch {
    return false;
  }
}

export function isValidProductImageUrl(value: string): boolean {
  return LOCAL_PRODUCT_IMAGE_RE.test(value) || isVercelBlobImageUrl(value);
}

export function isValidContentImageUrl(value: string): boolean {
  return LOCAL_CONTENT_IMAGE_RE.test(value) || isVercelBlobImageUrl(value);
}
