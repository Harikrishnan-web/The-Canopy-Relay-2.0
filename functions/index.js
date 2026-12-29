const { onRequest } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { createHash, timingSafeEqual } = require("node:crypto");

initializeApp({ projectId: "the-canopy-relay" });
const db = getFirestore();
const ingestKey = defineSecret("CANOPY_INGEST_KEY");
const positionCount = 53;
const minIntervalMs = 10000;

const digest = value => createHash("sha256").update(value).digest();
const numberIn = (value, min, max) =>
  typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;

function validReading(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return false;
  const allowed = ["position", "healthScore", "temperatureC", "humidityPercent", "soilMoisturePercent"];
  return Object.keys(body).every(key => allowed.includes(key))
    && Number.isInteger(body.position) && body.position >= 1 && body.position <= positionCount
    && numberIn(body.healthScore, 0, 100)
    && (!Object.hasOwn(body, "temperatureC") || numberIn(body.temperatureC, -50, 100))
    && (!Object.hasOwn(body, "humidityPercent") || numberIn(body.humidityPercent, 0, 100))
    && (!Object.hasOwn(body, "soilMoisturePercent") || numberIn(body.soilMoisturePercent, 0, 100));
}

exports.ingest = onRequest({
  region: "asia-south1",
  invoker: "public",
  cors: false,
  secrets: [ingestKey],
  minInstances: 0,
  maxInstances: 2,
  concurrency: 10,
  timeoutSeconds: 20,
  memory: "256MiB"
}, async (req, res) => {
  res.set("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.set("Allow", "POST");
    return res.status(405).json({ error: "POST required" });
  }

  const expected = ingestKey.value();
  if (!expected || !/^[a-f0-9]{64}$/.test(expected)) {
    return res.status(503).json({ error: "Ingestion unavailable" });
  }
  const supplied = req.get("x-api-key") || "";
  if (!/^[a-f0-9]{64}$/.test(supplied) ||
      !timingSafeEqual(digest(supplied), digest(expected))) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  if (!req.is("application/json")) return res.status(415).json({ error: "JSON required" });
  if (!Buffer.isBuffer(req.rawBody) || req.rawBody.length > 2048) {
    return res.status(413).json({ error: "Payload too large" });
  }
  if (!validReading(req.body)) return res.status(400).json({ error: "Invalid reading" });

  const reading = req.body;
  const ref = db.collection("positions").doc(String(reading.position));
  try {
    const accepted = await db.runTransaction(async transaction => {
      const previous = await transaction.get(ref);
      const last = previous.get("receivedAt");
      if (last && Date.now() - last.toMillis() < minIntervalMs) return false;
      transaction.set(ref, {
        position: reading.position,
        healthScore: reading.healthScore,
        temperatureC: reading.temperatureC ?? null,
        humidityPercent: reading.humidityPercent ?? null,
        soilMoisturePercent: reading.soilMoisturePercent ?? null,
        receivedAt: FieldValue.serverTimestamp()
      });
      return true;
    });

    if (!accepted) {
      res.set("Retry-After", "10");
      return res.status(429).json({ error: "Wait before sending another reading for this position" });
    }
    return res.status(200).json({ ok: true, position: reading.position });
  } catch {
    // Do not log request bodies or authentication headers.
    console.error("Canopy Relay: database write failed");
    return res.status(500).json({ error: "Unable to save reading" });
  }
});
