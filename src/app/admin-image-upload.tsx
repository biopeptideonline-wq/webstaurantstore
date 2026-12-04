"use client";

import { useState } from "react";

type UploadResponse = {
  imageUrl?: string;
  error?: string;
};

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
    setUploading(true);
    setError("");
    try {
      const data = new FormData();
      data.set("file", file);
      const response = await fetch("/api/admin/uploads", {
        method: "POST",
        body: data,
      });
      const result = (await response.json()) as UploadResponse;
      if (!response.ok || !result.imageUrl) {
        throw new Error(result.error ?? "Image upload failed.");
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
