"use client";

import { useState } from "react";
import { uploadImage } from "@/lib/api";

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function ImageUpload({ value, onChange, disabled = false, onUploading }) {
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  async function chooseFile(event) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    setError("");
    if (!TYPES.includes(file.type)) {
      setError("Choose a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("Image must be 5 MB or smaller.");
      return;
    }

    onUploading?.(true);
    setUploading(true);
    try {
      const { url } = await uploadImage(file);
      onChange(url);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      onUploading?.(false);
    }
  }

  return (
    <div className="space-y-2">
      <input
        className="input text-sm"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={disabled || uploading}
        onChange={chooseFile}
        aria-label="Upload product or category image"
      />
      <p className="text-xs text-gray-400">{uploading ? "Uploading image…" : "JPEG, PNG, or WebP · max 5 MB"}</p>
      {value && (
        <button type="button" className="text-xs font-semibold text-red-600 underline" disabled={disabled} onClick={() => onChange("")}>
          Remove image
        </button>
      )}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
