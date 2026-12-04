import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { hasAdminSession, isAdminAuthConfigured } from "@/lib/admin-auth";

const MAX_FILE_SIZE = 12 * 1024 * 1024;
const supportedImages: Record<string, string> = {
  "image/avif": "avif",
  "image/gif": "gif",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function POST(request: Request) {
  if (!isAdminAuthConfigured()) {
    return Response.json({ error: "Admin sign-in is not configured." }, { status: 503 });
  }
  if (!hasAdminSession(request)) {
    return Response.json({ error: "Sign in to upload storefront images." }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ error: "Choose an image to upload." }, { status: 400 });
  }
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return Response.json({ error: "Choose an image to upload." }, { status: 400 });
  }
  if (file.size > MAX_FILE_SIZE) {
    return Response.json({ error: "Images must be 12 MB or smaller." }, { status: 413 });
  }
  const extension = supportedImages[file.type];
  if (!extension) {
    return Response.json(
      { error: "Upload a JPEG, PNG, WebP, AVIF, or GIF image." },
      { status: 415 },
    );
  }

  try {
    const filename = `${randomUUID()}.${extension}`;
    const uploadDirectory = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadDirectory, { recursive: true });
    await writeFile(
      path.join(uploadDirectory, filename),
      Buffer.from(await file.arrayBuffer()),
      { flag: "wx" },
    );
    return Response.json({ imageUrl: `/uploads/${filename}` }, { status: 201 });
  } catch (error) {
    console.error("Storefront image upload failed:", error);
    return Response.json({ error: "The image could not be saved." }, { status: 500 });
  }
}
