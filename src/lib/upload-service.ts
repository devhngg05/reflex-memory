import "server-only";

import sharp from "sharp";

import { z } from "zod";
import { ApiError } from "@/lib/api-error";
import type { UploadAssetType } from "@/types/student";

export const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const uploadAssetTypeSchema = z.enum(["avatar", "cover", "logo"], {
  message: "Loại ảnh tải lên phải là avatar, cover hoặc logo.",
});

const ALLOWED_MIME_TO_EXT: Record<string, "jpg" | "png" | "webp"> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function matchesImageSignature(bytes: Uint8Array, mimeType: string): boolean {
  if (mimeType === "image/jpeg") {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }
  if (mimeType === "image/webp") {
    return (
      bytes.length >= 12 &&
      bytes[0] === 0x52 && // R
      bytes[1] === 0x49 && // I
      bytes[2] === 0x46 && // F
      bytes[3] === 0x46 && // F
      bytes[8] === 0x57 && // W
      bytes[9] === 0x45 && // E
      bytes[10] === 0x42 && // B
      bytes[11] === 0x50 // P
    );
  }
  return false;
}

export async function storeUploadedImage(
  file: File,
  type: UploadAssetType,
): Promise<{ url: string }> {
  if (file.size === 0) {
    throw new ApiError(400, "VALIDATION_ERROR", "Tệp ảnh trống.");
  }

  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    throw new ApiError(413, "FILE_TOO_LARGE", "Dung lượng ảnh vượt quá giới hạn tối đa 5MB.");
  }

  const ext = ALLOWED_MIME_TO_EXT[file.type];
  if (!ext) {
    throw new ApiError(
      400,
      "UNSUPPORTED_MEDIA_TYPE",
      "Chỉ hỗ trợ định dạng ảnh JPEG, PNG hoặc WebP.",
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!matchesImageSignature(bytes, file.type)) {
    throw new ApiError(
      400,
      "INVALID_IMAGE_FILE",
      "Nội dung tệp không khớp với định dạng ảnh được khai báo.",
    );
  }

  // Bound inline image size for profile JSON requests and database rows.
  const maxBytes = 45_000;
  const width = type === "cover" ? 1200 : 384;
  const height = type === "cover" ? 480 : 384;
  try {
    for (const scale of [1, 0.75, 0.5]) {
      const optimized = await sharp(bytes, { limitInputPixels: 25_000_000 })
        .rotate()
        .resize({
          width: Math.round(width * scale),
          height: Math.round(height * scale),
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 75, effort: 4 })
        .toBuffer();
      if (optimized.byteLength <= maxBytes) {
        return { url: "data:image/webp;base64," + optimized.toString("base64") };
      }
    }
  } catch {
    throw new ApiError(400, "INVALID_IMAGE_FILE", "Không thể xử lý ảnh. Vui lòng chọn ảnh JPEG, PNG hoặc WebP hợp lệ.");
  }
  throw new ApiError(413, "FILE_TOO_LARGE", "Ảnh sau khi nén vẫn quá lớn. Vui lòng chọn ảnh đơn giản hơn.");
}