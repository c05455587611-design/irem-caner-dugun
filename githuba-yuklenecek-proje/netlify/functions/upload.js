const {
  getStores,
  jsonResponse,
  loadAlbumIndex,
  sanitizeFileName,
  sanitizeSegment,
  saveAlbumIndex,
} = require("./_shared");
const crypto = require("node:crypto");

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return jsonResponse(405, { error: "Bu endpoint sadece POST isteklerini kabul eder." });
  }

  let payload;
  try {
    payload = JSON.parse(event.body || "{}");
  } catch {
    return jsonResponse(400, { error: "Geçersiz istek gövdesi." });
  }

  const album = sanitizeSegment(payload.album);
  const files = Array.isArray(payload.files) ? payload.files : [];

  if (!files.length) {
    return jsonResponse(400, { error: "Yüklenecek dosya bulunamadı." });
  }

  const { mediaStore, indexStore } = getStores();
  const index = await loadAlbumIndex(indexStore, album);
  const savedItems = [];

  for (const file of files) {
    const match = /^data:([^;]+);base64,(.+)$/.exec(file.dataUrl || "");
    if (!match) {
      continue;
    }

    const mimeType = match[1];
    const base64Data = match[2];
    const safeName = sanitizeFileName(file.name);
    const storedName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${safeName}`;
    const storageKey = `${album}/${storedName}`;

    await mediaStore.set(storageKey, Buffer.from(base64Data, "base64"), {
      metadata: { contentType: mimeType },
    });

    const item = {
      id: storageKey,
      album,
      name: file.name || safeName,
      type: mimeType,
      url: `/api/media?id=${encodeURIComponent(storageKey)}`,
      guest: payload.guestName || "Bir misafir",
      note: payload.guestNote || "",
      createdAt: new Date().toISOString(),
    };

    index.unshift(item);
    savedItems.push(item);
  }

  await saveAlbumIndex(indexStore, album, index);
  return jsonResponse(200, { items: savedItems });
};
