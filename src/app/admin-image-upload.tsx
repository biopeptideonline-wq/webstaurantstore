"use client";

import { useState } from "react";
import { upload as uploadToVercelBlob } from "@vercel/blob/client";

const MAX_FILE_SIZE = 12 * 1024 * 1024;
const SUPPORTED_TYPES: Record<string, string> = {
  "image/avif": "avif",
  "image/gif": "gif",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

type UploadResponse = {
  imageUrl?: string;
  error?: string;
};

type UploadConfigResponse = {
  mode?: "blob" | "blob-server" | "local" | "unconfigured";
  configured?: boolean;
  maxBytes?: number;
  error?: string;
};

function sanitizeBlobPathname(file: File) {
  const ext = SUPPORTED_TYPES[file.type] ?? "jpg";
  const base = file.name
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `uploads/${base || "image"}.${ext}`;
}

async function readJsonSafe<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export function AdminImageUpload({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: string;
  onChange: (imageUrl: string) => void;
  hint?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File | undefined) {
    if (!file) return;
    if (!SUPPORTED_TYPES[file.type]) {
      setError("Upload a JPEG, PNG, WebP, AVIF, or GIF image.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError("Images must be 12 MB or smaller.");
      return;
    }

    setUploading(true);
    setError("");
    try {
      const configResponse = await fetch("/api/admin/uploads", {
        method: "GET",
        cache: "no-store",
      });
      const config = await readJsonSafe<UploadConfigResponse>(configResponse);
      if (!configResponse.ok || !config?.configured) {
        throw new Error(
          config?.error ?? "Image storage is not configured for this environment.",
        );
      }

      if (config.mode === "blob-server" && config.maxBytes && file.size > config.maxBytes) {
        throw new Error("With OIDC-only Blob auth, images uploaded through the server must be 4 MB or smaller.");
      }

      if (config.mode === "blob") {
        const blob = await uploadToVercelBlob(sanitizeBlobPathname(file), file, {
          access: "public",
          handleUploadUrl: "/api/admin/uploads",
          contentType: file.type,
          multipart: file.size > 4 * 1024 * 1024,
        });
        onChange(blob.url);
        return;
      }

      const data = new FormData();
      data.set("file", file);
      const response = await fetch("/api/admin/uploads", {
        method: "POST",
        body: data,
      });
      const result = await readJsonSafe<UploadResponse>(response);
      if (!response.ok || !result?.imageUrl) {
        throw new Error(result?.error ?? "Image upload failed.");
      }
      onChange(result.imageUrl);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Image upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="admin-image-upload">
      <span className="admin-image-upload-label">{label}</span>
      <div className="admin-image-upload-row">
        <input
          aria-label={label}
          onChange={(event) => onChange(event.currentTarget.value)}
          placeholder="/uploads/image.webp"
          type="text"
          value={value}
        />
        <label className="button button-secondary admin-image-upload-button">
          {uploading ? "Uploading…" : "Upload image"}
          <input
            accept="image/avif,image/gif,image/jpeg,image/png,image/webp"
            disabled={uploading}
            onChange={(event) => {
              void upload(event.currentTarget.files?.[0]);
              event.currentTarget.value = "";
            }}
            type="file"
          />
        </label>
      </div>
      {hint && <small className="field-note">{hint}</small>}
      {error && <small className="admin-image-upload-error" role="alert">{error}</small>}
      {value && (
        <div
          aria-label={`${label} preview`}
          className="admin-image-upload-preview"
          role="img"
          style={{ backgroundImage: `url("${value}")` }}
        />
      )}
    </div>
  );
}
