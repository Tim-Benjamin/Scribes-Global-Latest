import { useRef, useState } from "react";
import { publicUrl, uploadPublicFile, type PublicBucket } from "../lib/storage";
import { adminErrorMessage } from "../lib/errors";

export default function ImageUploader({
  bucket,
  folder,
  value,
  onChange,
  kind = "image",
}: {
  bucket: PublicBucket;
  folder: string;
  value: string | null;
  onChange: (path: string | null) => void;
  /** "video" accepts mp4/webm and previews with a player. */
  kind?: "image" | "video";
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setUploading(true);
    setError(null);
    try {
      const path = await uploadPublicFile(bucket, folder, file);
      onChange(path);
    } catch (e) {
      setError(adminErrorMessage(e, "Upload failed."));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="admin-image-uploader">
      {value ? (
        <div className="admin-image-uploader__preview">
          {kind === "video" ? (
            <video src={publicUrl(bucket, value)} controls muted playsInline preload="metadata" />
          ) : (
            <img src={publicUrl(bucket, value)} alt="" />
          )}
          <button type="button" className="admin-button admin-button--ghost" onClick={() => onChange(null)}>
            Remove
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="admin-image-uploader__drop"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
        >
          {uploading ? "Uploading…" : kind === "video" ? "Click to upload a video (MP4 or WebM, up to 50 MB)" : "Click to upload an image"}
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={kind === "video" ? "video/mp4,video/webm" : "image/*"}
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = "";
        }}
      />
      {error && <p className="admin-form-field__error">{error}</p>}
    </div>
  );
}
