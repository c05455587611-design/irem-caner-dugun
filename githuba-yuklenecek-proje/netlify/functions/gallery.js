const {
  getStores,
  jsonResponse,
  loadAlbumIndex,
  sanitizeSegment,
  saveAlbumIndex,
} = require("./_shared");

exports.handler = async (event) => {
  if (event.httpMethod !== "GET") {
    return jsonResponse(405, { error: "Bu endpoint sadece GET isteklerini kabul eder." });
  }

  const album = sanitizeSegment(event.queryStringParameters?.album);
  const { indexStore } = getStores();
  const items = await loadAlbumIndex(indexStore, album);
  const normalizedItems = items.filter((item) => item && item.id && item.url);

  if (normalizedItems.length !== items.length) {
    await saveAlbumIndex(indexStore, album, normalizedItems);
  }

  return jsonResponse(200, { items: normalizedItems });
};
