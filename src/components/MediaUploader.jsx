import { useRef, useState } from "react";
import * as tus from "tus-js-client";

import { supabase } from "../lib/supabase";

// -----------------------------------------------------------------------
// Where each kind of file goes. The bucket size/type limits are ALSO
// enforced by Supabase itself (see supabase/schema.sql), so these client
// checks are only for a fast, friendly error message.
//
// Video/audio size limits come from env so they match your Supabase plan
// (free plan = 50 MB per file; Pro can be raised). See .env.example.
// -----------------------------------------------------------------------

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const AUDIO_TYPES = [
  "audio/mpeg", "audio/mp3", "audio/mp4", "audio/x-m4a",
  "audio/aac", "audio/wav", "audio/x-wav", "audio/ogg", "audio/webm",
];
const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];

const envMB = (name, fallback) => {
  const n = Number(import.meta.env[name]);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

const IMAGE_BUCKET = { bucket: "church-images", types: IMAGE_TYPES, maxMB: 5 };

// Hero slides accept EITHER an image OR a video background. There's no
// single bucket here — the actual bucket is picked per-file in
// bucketForHeroFile() below, based on which type the chosen file matches.
const HERO_SLIDE_RULE = {
  types: [...IMAGE_TYPES, ...VIDEO_TYPES],
  maxMB: envMB("VITE_MAX_VIDEO_MB", 50),
  mixed: true,
};

const FOLDER_RULES = {
  sermons: { bucket: "church-video", types: VIDEO_TYPES, maxMB: envMB("VITE_MAX_VIDEO_MB", 50) },
  "sermon-audio": { bucket: "church-audio", types: AUDIO_TYPES, maxMB: envMB("VITE_MAX_AUDIO_MB", 50) },
  ebooks: { bucket: "church-docs", types: ["application/pdf"], maxMB: 25 },
  "sermon-covers": IMAGE_BUCKET,
  "hero-slides": HERO_SLIDE_RULE,
  // Banner/page pictures chosen by the admin in Site Content (kept sharper than other images)
  "site-pictures": { bucket: "church-images", types: IMAGE_TYPES, maxMB: 15, maxPx: 1920 },
  events: IMAGE_BUCKET,
  gallery: IMAGE_BUCKET,
  testimonies: IMAGE_BUCKET,
  announcements: IMAGE_BUCKET,
  "book-covers": IMAGE_BUCKET,
};

// For a mixed-type rule (hero-slides), the bucket depends on which kind of
// file was actually picked — images and videos don't live in the same bucket.
function bucketForFile(rule, fileType) {
  if (!rule.mixed) return rule.bucket;
  return VIDEO_TYPES.includes(fileType) ? "church-video" : "church-images";
}

// Files bigger than this use resumable upload (survives bad connections).
const RESUMABLE_OVER_BYTES = 6 * 1024 * 1024;

const TYPE_BY_EXT = {
  mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", wav: "audio/wav",
  ogg: "audio/ogg", mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime",
  pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg",
  png: "image/png", webp: "image/webp", gif: "image/gif",
};

// Some browsers report an empty type for .m4a/.mov etc.
function detectType(file) {
  if (file.type) return file.type;
  const ext = file.name.split(".").pop()?.toLowerCase();
  return TYPE_BY_EXT[ext] || "";
}

// Guess the kind of an already-uploaded URL (used for preview, since a
// mixed hero-slides value could be either an image or a video file).
function kindFromUrl(url) {
  const ext = (url.split("?")[0].split(".").pop() || "").toLowerCase();
  if (["mp4", "webm", "mov"].includes(ext)) return "video";
  if (["mp3", "m4a", "aac", "wav", "ogg"].includes(ext)) return "audio";
  if (["jpg", "jpeg", "png", "webp", "gif"].includes(ext)) return "image";
  return "file";
}

function uploadResumable({ bucket, path, file, contentType, token, onProgress }) {
  return new Promise((resolve, reject) => {
    const upload = new tus.Upload(file, {
      endpoint: `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/upload/resumable`,
      retryDelays: [0, 3000, 5000, 10000, 20000],
      headers: {
        authorization: `Bearer ${token}`,
        apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
        "x-upsert": "false",
      },
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      chunkSize: 6 * 1024 * 1024, // required by Supabase
      metadata: {
        bucketName: bucket,
        objectName: path,
        contentType,
        cacheControl: "31536000",
      },
      onError: reject,
      onProgress: (sent, total) => onProgress(Math.round((sent / total) * 100)),
      onSuccess: resolve,
    });

    upload.findPreviousUploads().then((previous) => {
      if (previous.length) upload.resumeFromPreviousUpload(previous[0]);
      upload.start();
    });
  });
}

function sanitizeFileName(name) {
  return name
    .replace(/[^a-zA-Z0-9.\-_]/g, "_")
    .slice(-100);
}

const baseName = (name) => name.replace(/\.[^.]+$/, "");

export default function MediaUploader({
  label = "Upload File",
  accept = "image/*",
  folder = "gallery",
  value = "",
  onChange,
}) {
  const fileInputRef = useRef(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [progressLabel, setProgressLabel] = useState("");

  const rule = FOLDER_RULES[folder] || FOLDER_RULES.gallery;

  // For a single-kind folder these are fixed; for the mixed hero-slides
  // folder, "kind" (and therefore the preview) depends on the current value.
  const valueKind = value ? kindFromUrl(value) : null;
  const isImageFolder = rule.mixed ? valueKind === "image" : rule.types[0].startsWith("image/");
  const isAudioFolder = rule.mixed ? valueKind === "audio" : rule.types[0].startsWith("audio/");
  const isVideoFolder = rule.mixed ? valueKind === "video" : rule.types[0].startsWith("video/");

  const compressImage = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = (event) => {
        const image = new Image();

        image.onload = () => {
          try {
            const canvas = document.createElement("canvas");
            const maxWidth = rule.maxPx || 1200;
            const maxHeight = rule.maxPx || 1200;

            let width = image.width;
            let height = image.height;

            if (width > maxWidth) {
              height = (height * maxWidth) / width;
              width = maxWidth;
            }
            if (height > maxHeight) {
              width = (width * maxHeight) / height;
              height = maxHeight;
            }

            canvas.width = Math.round(width);
            canvas.height = Math.round(height);

            const ctx = canvas.getContext("2d");
            if (!ctx) throw new Error("Could not create canvas.");

            ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

            canvas.toBlob(
              (blob) => (blob ? resolve(blob) : reject(new Error("Could not compress image."))),
              "image/jpeg",
              0.75
            );
          } catch (err) {
            reject(err);
          }
        };

        image.onerror = () => reject(new Error("Could not read this image."));
        image.src = event.target.result;
      };

      reader.onerror = () => reject(new Error("Could not load the file."));
      reader.readAsDataURL(file);
    });

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError("");

    const { data: sessionData } = await supabase.auth.getSession();
    const session = sessionData?.session;

    if (!session) {
      setError("You must be logged in as admin to upload files.");
      return;
    }

    const fileType = detectType(file);

    if (!rule.types.includes(fileType)) {
      setError(
        rule.mixed
          ? "Please choose an image (jpg, png, webp, gif) or a video (mp4, webm, mov)."
          : "This file type is not allowed for this field."
      );
      return;
    }

    if (file.size > rule.maxMB * 1024 * 1024) {
      setError(`File must be smaller than ${rule.maxMB}MB.`);
      return;
    }

    const isImageFile = IMAGE_TYPES.includes(fileType);
    const bucket = bucketForFile(rule, fileType);

    setProcessing(true);
    setProgressLabel("Preparing file...");

    try {
      let blobToUpload = file;
      let contentType = fileType;
      let fileName = sanitizeFileName(file.name);

      if (isImageFile) {
        setProgressLabel("Compressing image...");
        blobToUpload = await compressImage(file);
        contentType = "image/jpeg";
        fileName = `${sanitizeFileName(baseName(file.name)) || "image"}.jpg`;
      }

      // Random suffix so two admins uploading at the same moment never collide.
      const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const path = `${folder}/${unique}-${fileName}`;

      setProgressLabel("Uploading... 0%");

      if (blobToUpload.size > RESUMABLE_OVER_BYTES) {
        await uploadResumable({
          bucket,
          path,
          file: blobToUpload,
          contentType,
          token: session.access_token,
          onProgress: (pct) => setProgressLabel(`Uploading... ${pct}%`),
        });
      } else {
        const { error: uploadError } = await supabase.storage
          .from(bucket)
          .upload(path, blobToUpload, {
            contentType,
            cacheControl: "31536000",
            upsert: false,
          });

        if (uploadError) throw uploadError;
      }

      const { data } = supabase.storage.from(bucket).getPublicUrl(path);
      onChange(data.publicUrl);
    } catch (err) {
      console.error("UPLOAD ERROR:", err);
      setError(
        /size|too large|exceed|413/i.test(String(err?.message || err))
          ? "The file is bigger than your Supabase plan allows. Use a smaller file or a YouTube link."
          : "Could not upload this file. Check your connection and try again."
      );
    } finally {
      setProcessing(false);
      setProgressLabel("");
    }
  };

  const removeFile = () => {
    onChange("");
    setError("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="media-uploader">

      <label className="media-uploader-label">
        {label}
      </label>

      <div className="media-upload-box">

        {value ? (
          <div className="media-preview">
            {isImageFolder ? (
              <img src={value} alt="Preview" className="media-preview-image" />
            ) : isAudioFolder ? (
              <audio controls preload="none" src={value} style={{ width: "100%" }} />
            ) : isVideoFolder ? (
              <video controls preload="metadata" src={value} style={{ width: "100%", maxHeight: 220 }} />
            ) : (
              <a href={value} target="_blank" rel="noreferrer">
                View uploaded file
              </a>
            )}
          </div>
        ) : (
          <div className="media-empty">
            <span className="media-upload-icon">
              {rule.mixed ? "🖼️ / 🎬" : isAudioFolder ? "🎧" : isVideoFolder ? "🎬" : "🖼️"}
            </span>
            <strong>Upload a file</strong>
            <span>{rule.mixed ? "Choose an image or a video" : "Choose a file from your computer"}</span>
          </div>
        )}

        <button
          type="button"
          className="media-upload-button"
          onClick={() => fileInputRef.current?.click()}
          disabled={processing}
        >
          {processing ? progressLabel || "Processing..." : value ? "Replace File" : "Choose File"}
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          onChange={handleFileChange}
          hidden
        />

      </div>

      {error && (
        <p className="media-upload-error">
          {error}
        </p>
      )}

      {value && !processing && (
        <button
          type="button"
          className="media-remove-button"
          onClick={removeFile}
        >
          Remove File
        </button>
      )}

    </div>
  );
}