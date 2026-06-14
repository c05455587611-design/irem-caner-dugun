const { getStores, textResponse } = require("./_shared");

exports.handler = async (event) => {
  if (event.httpMethod !== "GET") {
    return textResponse(405, "Bu endpoint sadece GET isteklerini kabul eder.");
  }

  const id = event.queryStringParameters?.id;
  if (!id) {
    return textResponse(400, "Medya kimliği eksik.");
  }

  const { mediaStore } = getStores();
  const metadata = await mediaStore.getMetadata(id);
  const media = await mediaStore.get(id, { type: "arrayBuffer" });

  if (!media) {
    return textResponse(404, "Medya bulunamadı.");
  }

  const contentType =
    metadata?.contentType || metadata?.metadata?.contentType || "application/octet-stream";

  return {
    statusCode: 200,
    headers: {
      "content-type": contentType,
      "cache-control": "public, max-age=31536000, immutable",
    },
    body: Buffer.from(media).toString("base64"),
    isBase64Encoded: true,
  };
};
