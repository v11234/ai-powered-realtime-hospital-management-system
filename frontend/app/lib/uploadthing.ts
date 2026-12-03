import {
  generateUploadButton,
  generateUploadDropzone,
} from "@uploadthing/react";

const BASE_URL =
  import.meta.env.VITE_API_URL ??
  (import.meta.env.DEV ? "http://localhost:5000" : "");

export const UploadButton = generateUploadButton({
  url: `${BASE_URL}/api/uploadthing`,
});
export const UploadDropzone = generateUploadDropzone({
  url: `${BASE_URL}/api/uploadthing`,
});
