const { getStore } = require("@netlify/blobs");

const INDEX_KEY_PREFIX = "album-index/";

const jsonResponse = (statusCode, data) => ({
  statusCode,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  },
  body: JSON.stringify(data),
});

const textResponse = (statusCode, body) => ({
  statusCode,
  headers: {
    "content-type": "text/plain; charset=utf-8",
    "cache-control": "no-store",
  },
  body,
});

const sanitizeSegment = (value) => {
  if (!value || typeof value !== "string") {
    return "genel";
  }

  const normalized = value
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-|-$/g, "");

  return normalized || "genel";
};

const sanitizeFileName = (name) => {
  const fallback = "dosya";
  const rawName = typeof name === "string" && name.trim() ? name.trim() : fallback;
  const parts = rawName.split(".");
  const extension = parts.length > 1 ? `.${parts.pop().replace(/[^a-zA-Z0-9]/g, "")}` : "";
  const base = parts
    .join(".")
    .replace(/[^a-zA-Z0-9-_]/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-|-$/g, "");

  return `${base || fallback}${extension}`;
};

const getStores = () => ({
  mediaStore: getStore("wedding-media"),
  indexStore: getStore("wedding-indexes"),
});

const loadAlbumIndex = async (indexStore, album) => {
  const raw = await indexStore.get(`${INDEX_KEY_PREFIX}${album}.json`);
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const saveAlbumIndex = async (indexStore, album, items) => {
  await indexStore.set(`${INDEX_KEY_PREFIX}${album}.json`, JSON.stringify(items));
};

module.exports = {
  jsonResponse,
  loadAlbumIndex,
  sanitizeFileName,
  sanitizeSegment,
  saveAlbumIndex,
  textResponse,
  getStores,
};
