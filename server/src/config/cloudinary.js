import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const FOLDER = process.env.CLOUDINARY_FOLDER || "YatteLeather";

/** Upload a file buffer (from multer memory storage) to Cloudinary. */
export function uploadBuffer(buffer, options = {}) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: FOLDER, resource_type: "image", ...options },
      (err, result) => (err ? reject(err) : resolve(result))
    );
    stream.end(buffer);
  });
}

export function destroyImage(publicId) {
  // Unsplash photos are hotlinked, not stored in Cloudinary, so there is nothing to delete.
  if (publicId.startsWith("unsplash/")) return Promise.resolve({ result: "skipped" });
  return cloudinary.uploader.destroy(publicId);
}

export default cloudinary;
