import { v2 as cloudinary } from "cloudinary";
import { logger } from "./logger";

function isConfigured(): boolean {
  return !!(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );
}

export function initCloudinary() {
  if (!isConfigured()) {
    logger.warn("[Cloudinary] Not configured — media uploads disabled");
    return;
  }

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });

  logger.info("[Cloudinary] Initialized");
}

export interface UploadResult {
  url: string;
  publicId: string;
  width: number;
  height: number;
  format: string;
}

export async function uploadImage(
  filePath: string,
  options?: { folder?: string; publicId?: string },
): Promise<UploadResult> {
  if (!isConfigured()) {
    throw new Error("Cloudinary not configured");
  }

  try {
    const result = await cloudinary.uploader.upload(filePath, {
      folder: options?.folder ?? "storezen",
      public_id: options?.publicId,
      resource_type: "image",
    });

    return {
      url: result.secure_url,
      publicId: result.public_id,
      width: result.width,
      height: result.height,
      format: result.format,
    };
  } catch (err) {
    logger.error({ err }, "Cloudinary upload failed");
    throw new Error("Image upload failed");
  }
}

export async function deleteImage(publicId: string): Promise<void> {
  if (!isConfigured()) {
    throw new Error("Cloudinary not configured");
  }

  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    logger.error({ err, publicId }, "Cloudinary delete failed");
    throw new Error("Image delete failed");
  }
}

export function getImageUrl(publicId: string, transformations?: Record<string, string>): string {
  if (!isConfigured()) {
    throw new Error("Cloudinary not configured");
  }

  return cloudinary.url(publicId, {
    secure: true,
    ...transformations,
  });
}
