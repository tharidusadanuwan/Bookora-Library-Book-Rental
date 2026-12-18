import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  ImagePlus,
  UploadCloud,
  Trash2,
  Image,
  AlertCircle,
} from "lucide-react";

import {
  MAX_COVER_SIZE,
  ALLOWED_COVER_TYPES,
} from "../../types/book-create.types";

interface BookCoverUploadProps {
  file: File | null;
  onChange: (file: File | null) => void;
  disabled?: boolean;
}

export default function BookCoverUpload({
  file,
  onChange,
  disabled = false,
}: BookCoverUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const [previewUrl, setPreviewUrl] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
  if (!file) {
    const timer = window.setTimeout(() => {
      setPreviewUrl("");
    }, 0);

    return () => window.clearTimeout(timer);
  }

  const url = URL.createObjectURL(file);

  const timer = window.setTimeout(() => {
    setPreviewUrl(url);
  }, 0);

  return () => {
    window.clearTimeout(timer);
    URL.revokeObjectURL(url);
  };
}, [file]);

  function handleFile(selectedFile?: File) {
    if (!selectedFile || disabled) return;

    setError("");

    if (
      !ALLOWED_COVER_TYPES.includes(
        selectedFile.type,
      )
    ) {
      setError(
        "Only JPEG, PNG and WebP images are allowed.",
      );

      return;
    }

    if (selectedFile.size === 0) {
      setError("The selected image is empty.");
      return;
    }

    if (selectedFile.size > MAX_COVER_SIZE) {
      setError(
        "The cover image must not exceed 5 MB.",
      );

      return;
    }

    onChange(selectedFile);
  }

  function handleRemove() {
    onChange(null);
    setError("");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">

      {/* Header */}
      <div className="flex items-center gap-3 border-b border-slate-100 p-5">

        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eaf2f2] text-[#0f6e6a]">
          <Image size={21} />
        </div>

        <div>
          <h2 className="font-bold text-[#0e4b53]">
            Book Cover
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            Upload your book cover image.
          </p>
        </div>

      </div>

      <div className="space-y-4 p-5">

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={disabled}
          className="hidden"
          onChange={(event) => {
            handleFile(event.target.files?.[0]);

            event.target.value = "";
          }}
        />

        {/* Cover preview */}
        {file ? (
          <div className="relative mx-auto aspect-2/3 w-full max-w-65 overflow-hidden rounded-xl border border-slate-200 bg-[#eaf2f2]">

            <img
              src={previewUrl}
              alt="Selected book cover preview"
              className="h-full w-full object-contain"
              onError={() =>
                setError(
                  "Unable to preview this image. Please select another image.",
                )
              }
            />

            <button
              type="button"
              title="Remove cover image"
              aria-label="Remove cover image"
              disabled={disabled}
              onClick={handleRemove}
              className="absolute top-3 right-3 rounded-lg bg-white p-2.5 text-red-600 shadow-md hover:bg-red-50 disabled:opacity-50"
            >
              <Trash2 size={18} />
            </button>

          </div>
        ) : (
          <button
            type="button"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
            onDragOver={(event) => {
              event.preventDefault();

              if (!disabled) {
                setIsDragging(true);
              }
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(event) => {
              event.preventDefault();

              setIsDragging(false);

              handleFile(
                event.dataTransfer.files[0],
              );
            }}
            className={`
              mx-auto flex aspect-2/3 w-full max-w-65
              flex-col items-center justify-center
              gap-4 rounded-xl border-2 border-dashed
              p-5 text-center transition
              disabled:cursor-not-allowed
              ${
                isDragging
                  ? "border-[#0f6e6a] bg-[#c4d7d1]"
                  : "border-[#c4d7d1] bg-[#f5f9f8] hover:bg-[#eaf2f2]"
              }
            `}
          >

            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-[#0f6e6a]">
              <ImagePlus
                size={32}
                strokeWidth={1.5}
              />
            </div>

            <div>
              <p className="text-sm font-semibold text-[#0e4b53]">
                Upload Book Cover
              </p>

              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                Click to browse or drag and drop
                your image here.
              </p>
            </div>

            <span className="rounded-lg bg-[#0f6e6a] px-4 py-2 text-xs font-semibold text-white">
              Browse Image
            </span>

          </button>
        )}

        {/* Selected file details */}
        {file && (
          <div className="rounded-xl border border-[#dce8e5] bg-[#f5f9f8] p-3">

            <p
              title={file.name}
              className="truncate text-xs font-semibold text-[#0e4b53]"
            >
              {file.name}
            </p>

            <p className="mt-1 text-xs text-slate-500">
              {(file.size / 1024 / 1024).toFixed(2)} MB
            </p>

          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-600"
          >
            <AlertCircle
              size={16}
              className="shrink-0"
            />

            {error}
          </div>
        )}

        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#c4d7d1] px-4 py-3 text-sm font-semibold text-[#0f6e6a] hover:bg-[#eaf2f2] disabled:opacity-50"
        >
          <UploadCloud size={18} />

          {file ? "Replace Image" : "Choose Image"}
        </button>

        <div className="space-y-1 text-center text-[11px] text-slate-400">

          <p>Supported: JPEG, PNG and WebP</p>
          <p>Maximum file size: 5 MB</p>
          <p>Recommended aspect ratio: 2:3</p>

        </div>

      </div>

    </section>
  );
}