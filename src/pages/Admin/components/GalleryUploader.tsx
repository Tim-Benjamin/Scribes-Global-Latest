import { useRef, useState } from "react";
import { publicUrl, uploadPublicFile, type PublicBucket } from "../lib/storage";
import { adminErrorMessage } from "../lib/errors";

export default function GalleryUploader({
  bucket,
  folder,
  value,
  onChange,
}: {
  bucket: PublicBucket;
  folder: string;
  value: string[];
  onChange: (paths: string[]) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFiles(files: FileList) {
    setUploading(true);
    setError(null);
    try {
      const uploaded: string[] = [];
      for (const file of Array.from(files)) {
        uploaded.push(await uploadPublicFile(bucket, folder, file));
      }
      onChange([...value, ...uploaded]);
    } catch (e) {
      setError(adminErrorMessage(e, "Upload failed."));
    } finally {
      setUploading(false);
    }
  }

  function removeAt(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  return (
    <div className="admin-gallery-uploader">
      <div className="admin-gallery-uploader__grid">
        {value.map((path, i) => (
          <div key={path + i} className="admin-gallery-uploader__item">
            <img src={publicUrl(bucket, path)} alt="" />
            <button type="button" className="admin-gallery-uploader__remove" onClick={() => removeAt(i)}>
              ×
            </button>
          </div>
        ))}
        <button
          type="button"
          className="admin-gallery-uploader__add"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
        >
          {uploading ? "Uploading…" : "+ Add"}
        </button>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) handleFiles(e.target.files);
          e.target.value = "";
        }}
      />
      {error && <p className="admin-form-field__error">{error}</p>}
    </div>
  );
}
