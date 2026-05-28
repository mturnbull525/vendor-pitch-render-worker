/**
 * Vendor Pitch Render Worker
 *
 * Receives POST /render from the Lovable app with:
 *   { listing_item_id, compositionFamily: "vendor-pitch",
 *     uploads: { vertical|square|landscape: { signedUrl } },
 *     project, scenes, profile, market, comps }
 *
 * Acks 202 immediately, then:
 *   - bundles the Remotion project (cached after first run)
 *   - renders all 3 compositions in parallel
 *   - PUTs each MP4 to its signed URL in Supabase Storage
 *
 * Auth: requires `x-worker-secret` header to match RENDER_WORKER_SECRET.
 */
import express from "express";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs/promises";
import os from "os";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
app.use(express.json({ limit: "25mb" }));

const PORT = process.env.PORT || 3000;
const SHARED_SECRET = process.env.RENDER_WORKER_SECRET;

// Bundle once on cold start, reuse for subsequent renders.
let bundlePromise = null;
async function getBundle() {
  if (!bundlePromise) {
    bundlePromise = bundle({
      entryPoint: path.resolve(__dirname, "src/index.ts"),
      webpackOverride: (c) => c,
    });
  }
  return bundlePromise;
}

const COMP_FOR_FORMAT = {
  vertical: "vendor-pitch-9x16",
  square: "vendor-pitch-1x1",
  landscape: "vendor-pitch-16x9",
};

async function renderAndUpload({ format, signedUrl, inputProps }) {
  const serveUrl = await getBundle();
  const compId = COMP_FOR_FORMAT[format];

  const composition = await selectComposition({
    serveUrl,
    id: compId,
    inputProps,
  });

  const tmpFile = path.join(os.tmpdir(), `${compId}-${Date.now()}.mp4`);
  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    outputLocation: tmpFile,
    inputProps,
    concurrency: 1,
  });

  const buf = await fs.readFile(tmpFile);
  const res = await fetch(signedUrl, {
    method: "PUT",
    headers: { "content-type": "video/mp4" },
    body: buf,
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`Upload ${format} failed: ${res.status} ${txt.slice(0, 200)}`);
  }
  await fs.unlink(tmpFile).catch(() => {});
}

app.get("/", (_req, res) => res.json({ ok: true, service: "vendor-pitch-render-worker" }));
app.get("/health", (_req, res) => res.json({ ok: true }));

app.post("/render", async (req, res) => {
  // Auth
  const sig = req.header("x-worker-secret");
  if (!SHARED_SECRET || sig !== SHARED_SECRET) {
    return res.status(401).json({ error: "invalid worker secret" });
  }
  const { listing_item_id, uploads, ...inputProps } = req.body ?? {};
  if (!uploads?.vertical?.signedUrl || !uploads?.square?.signedUrl || !uploads?.landscape?.signedUrl) {
    return res.status(400).json({ error: "missing uploads.{vertical,square,landscape}.signedUrl" });
  }

  // Fire-and-forget — ack immediately
  res.status(202).json({ accepted: true, listing_item_id });

  // Background render
  (async () => {
    const t0 = Date.now();
    console.log(`[render ${listing_item_id}] start`);
    try {
      await Promise.all(
        Object.entries(uploads).map(([format, { signedUrl }]) =>
          renderAndUpload({ format, signedUrl, inputProps }).catch((e) => {
            console.error(`[render ${listing_item_id}] ${format} FAILED:`, e.message);
          })
        )
      );
      console.log(`[render ${listing_item_id}] done in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
    } catch (e) {
      console.error(`[render ${listing_item_id}] fatal:`, e);
    }
  })();
});

app.listen(PORT, () => {
  console.log(`vendor-pitch-render-worker listening on :${PORT}`);
});
