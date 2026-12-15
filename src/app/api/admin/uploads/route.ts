import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { hasAdminSession, isAdminAuthConfigured } from "@/lib/admin-auth";

const MAX_FILE_SIZE = 12 * 1024 * 1024;
const supportedImages: Record<string, string> = {
  "image/avif": "avif",
  "image/gif": "gif",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const MISSING_PRODUCTION_STORAGE_ERROR =
  "Image storage is not configured for production. Connect a Vercel Blob store (OIDC BLOB_STORE_ID or BLOB_READ_WRITE_TOKEN) in your deployment environment.";

function hasReadWriteToken() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
}

function hasOidcBlobStorage() {
  return Boolean(
    process.env.BLOB_STORE_ID?.trim() &&
      (process.env.VERCEL_OIDC_TOKEN?.trim() || process.env.VERCEL === "1"),
  );
}

function hasBlobStorage() {
  return hasReadWriteToken() || hasOidcBlobStorage();
}

function isProductionRuntime() {
  return process.env.VERCEL === "1" || process.env.NODE_ENV === "production";
}

function authErrorResponse(request: Request) {
  if (!isAdminAuthConfigured()) {
    return Response.json({ error: "Admin sign-in is not configured." }, { status: 503 });
  }
  if (!hasAdminSession(request)) {
    return Response.json({ error: "Sign in to upload storefront images." }, { status: 401 });
  }
  return null;
}

export async function GET(request: Request) {
  const authError = authErrorResponse(request);
  if (authError) return authError;

  if (hasReadWriteToken()) {
    return Response.json({
      mode: "blob",
      configured: true,
      maxBytes: MAX_FILE_SIZE,
    });
  }

  if (hasOidcBlobStorage()) {
    return Response.json({
      mode: "blob-server",
      configured: true,
      maxBytes: 4 * 1024 * 1024,
    });
  }

  if (isProductionRuntime()) {
    return Response.json(
      {
        mode: "unconfigured",
        configured: false,
        maxBytes: MAX_FILE_SIZE,
        error: MISSING_PRODUCTION_STORAGE_ERROR,
      },
      { status: 503 },
    );
  }

  return Response.json({
    mode: "local",
    configured: true,
    maxBytes: MAX_FILE_SIZE,
  });
}

async function handleBlobClientUpload(request: Request) {
  if (!hasReadWriteToken()) {
    return Response.json(
      {
        error: isProductionRuntime()
          ? "Direct client uploads require BLOB_READ_WRITE_TOKEN; use multipart form upload for OIDC."
          : "Vercel Blob client uploads are not configured locally (BLOB_READ_WRITE_TOKEN is unset).",
      },
      { status: 503 },
    );
  }

  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return Response.json({ error: "Invalid upload request body." }, { status: 400 });
  }

  if (body?.type !== "blob.upload-completed") {
    const authError = authErrorResponse(request);
    if (authError) return authError;
  }

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => ({
        allowedContentTypes: Object.keys(supportedImages),
        maximumSizeInBytes: MAX_FILE_SIZE,
        addRandomSuffix: true,
      }),
      onUploadCompleted: async () => {},
    });
    return Response.json(jsonResponse);
  } catch (error) {
    console.error("Vercel Blob client upload failed:", error);
    return Response.json(
      { error: error instanceof Error ? error.message : "The image could not be saved." },
      { status: 400 },
    );
  }
}

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    return handleBlobClientUpload(request);
  }

  const authError = authErrorResponse(request);
  if (authError) return authError;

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

  const filename = `${randomUUID()}.${extension}`;

  if (hasBlobStorage()) {
    try {
      const blob = await put(`uploads/${filename}`, file, {
        access: "public",
        contentType: file.type,
      });
      return Response.json({ imageUrl: blob.url }, { status: 201 });
    } catch (error) {
      console.error("Vercel Blob upload failed:", error);
      return Response.json(
        { error: "The image could not be saved to Vercel Blob storage." },
        { status: 500 },
      );
    }
  }

  if (isProductionRuntime()) {
    return Response.json({ error: MISSING_PRODUCTION_STORAGE_ERROR }, { status: 503 });
  }

  try {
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
    return Response.json({ error: "The image could not be saved locally." }, { status: 500 });
  }
}
