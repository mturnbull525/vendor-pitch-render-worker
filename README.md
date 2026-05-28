# Vendor Pitch Render Worker

A small Node service that renders the 3-aspect-ratio vendor pitch MP4s with
Remotion and uploads them back to Supabase Storage via signed PUT URLs.

Lives outside the main app because Remotion needs headless Chromium + ffmpeg,
which the Cloudflare-Workers runtime can't host.

---

## Deploy to Render.com

1. **Push this folder to GitHub** as its own repo (e.g. `vendor-pitch-render-worker`).
   Easiest: copy this `render-worker/` directory into a fresh repo and push.

2. **Create a Render service**
   - Go to https://dashboard.render.com → **New** → **Web Service**
   - Connect the repo you just pushed
   - **Runtime**: pick **Docker** (Render auto-detects the `Dockerfile`)
   - **Region**: pick the one closest to your Supabase project
   - **Instance type**: **Standard** or larger (Remotion needs ≥2GB RAM;
     Starter (512MB) will OOM on real renders)
   - Leave Build/Start commands blank — the Dockerfile handles both

3. **Set the environment variable** under **Environment**:
   - `RENDER_WORKER_SECRET` — paste the **same value** you set for
     `RENDER_WORKER_SECRET` in your Lovable app secrets. The app sends this in
     the `x-worker-secret` header and the worker rejects anything else.

4. **Deploy**. Render builds the Docker image (~3–5 min first time) and gives
   you a URL like `https://vendor-pitch-render-worker.onrender.com`.

5. **Plug the URL back into your Lovable app**
   Open the app's secrets and set:
   - `RENDER_WORKER_URL = https://vendor-pitch-render-worker.onrender.com`
     (no trailing slash; the app appends `/render` itself)

6. **Test**: hit `https://<your-worker>.onrender.com/health` in a browser — it
   should return `{"ok":true}`. Then click "Render MP4" in your app.

---

## Endpoints

- `GET /health` → `{ ok: true }` (liveness)
- `POST /render` — body matches the app's contract:
  ```json
  {
    "listing_item_id": "uuid",
    "compositionFamily": "vendor-pitch",
    "uploads": {
      "vertical":  { "signedUrl": "https://..." },
      "square":    { "signedUrl": "https://..." },
      "landscape": { "signedUrl": "https://..." }
    },
    "project": { ... }, "profile": { ... }, "market": { ... },
    "scenes": [...], "comps": [...]
  }
  ```
  Returns **202** immediately. Renders run in the background; on success each
  MP4 is `PUT` to its `signedUrl`. On any per-format failure the error is
  logged; the other formats still complete.

Required header: `x-worker-secret: <RENDER_WORKER_SECRET>`.

---

## Iterating on the visuals

The renderer lives in `src/VendorPitch.tsx`. It currently produces a tasteful
generic frame per scene (gradient background, title, on-screen text, agent +
agency footer). To add bespoke layouts per scene `kind`, switch on
`scene.kind` inside `<SceneFrame />` and render a custom layout — see the main
app's `src/components/scene-renderers.tsx` for design references (but note
Remotion needs frame-based animation via `useCurrentFrame()` /
`interpolate()` — no CSS transitions).

---

## Local development

```bash
cd render-worker
npm install
RENDER_WORKER_SECRET=dev npm start
```

Then `curl -X POST localhost:3000/render -H 'x-worker-secret: dev' -d @payload.json`.
