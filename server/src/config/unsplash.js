// Small client for the Unsplash API, used by the seed script to find product photos.
// API guidelines (https://unsplash.com/documentation#guidelines--crediting):
//   - hotlink the returned images.unsplash.com URLs (don't re-host them)
//   - ping the photo's download_location when the photo is used
//   - credit the photographer and Unsplash, with UTM parameters on the links

const API = "https://api.unsplash.com";
const UTM = "utm_source=yatte_leather&utm_medium=referral";

function accessKey() {
  const key = process.env.UNSPLASH_ACCESS_KEY;
  if (!key) {
    throw new Error(
      "UNSPLASH_ACCESS_KEY is not set. Create a free app at https://unsplash.com/oauth/applications and add its Access Key to server/.env"
    );
  }
  return key;
}

async function call(path) {
  const res = await fetch(`${API}${path}`, {
    headers: { Authorization: `Client-ID ${accessKey()}`, "Accept-Version": "v1" },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Unsplash ${res.status} on ${path.split("?")[0]}: ${body.slice(0, 200)}`);
  }
  return res.json();
}

/** Shape stored on a product: same { url, publicId } as Cloudinary images, plus a credit. */
function toProductImage(photo) {
  return {
    url: `${photo.urls.raw}&w=1200&q=80&fit=crop&auto=format`,
    publicId: `unsplash/${photo.id}`,
    alt: photo.alt_description || "",
    credit: {
      name: photo.user.name,
      url: `${photo.user.links.html}?${UTM}`,
    },
  };
}

/**
 * Search Unsplash and return up to `count` product images for `query`.
 * Photos whose ids are in `exclude` are skipped, so products don't share photos.
 */
export async function findProductImages(query, { count = 2, exclude = new Set() } = {}) {
  const params = new URLSearchParams({
    query,
    per_page: "20",
    orientation: "portrait",
    content_filter: "high",
  });
  const { results } = await call(`/search/photos?${params}`);
  const picked = results.filter((p) => !exclude.has(p.id)).slice(0, count);

  // Tell Unsplash the photos are being used (required by the API guidelines).
  await Promise.allSettled(
    picked.map((p) => call(p.links.download_location.replace(API, "")))
  );

  return picked.map(toProductImage);
}

export const UNSPLASH_REFERRAL = `https://unsplash.com/?${UTM}`;
