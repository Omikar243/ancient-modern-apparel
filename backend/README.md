# Avatar Backend

This folder contains the optional FastAPI service used by the Next.js avatar flow. It currently provides a lightweight baseline pipeline; it does not require GPU infrastructure.

## Run locally

From the repository root:

```bash
python -m pip install -r backend/requirements.txt
npm run backend:dev
```

The service listens on `http://127.0.0.1:8000`. Configure the frontend with `AVATAR_PIPELINE_URL=http://127.0.0.1:8000`. If `AVATAR_PIPELINE_TOKEN` is set on the backend, set the same value in the frontend so it can send the required Bearer token.

`GET /health` reports whether the service is running and whether token protection is enabled.

## Processing API

`POST /avatar/process` accepts JSON containing:

```json
{
  "sessionId": "session-id",
  "userId": "user-id",
  "views": {
    "front": "https://example.com/front.jpg",
    "back": "https://example.com/back.jpg",
    "left": "https://example.com/left.jpg",
    "right": "https://example.com/right.jpg"
  },
  "pipelineVersion": "phase1-smpl-baseline"
}
```

The view URLs must be accessible to the service; the frontend supplies temporary Supabase signed URLs. When token protection is enabled, include `Authorization: Bearer <token>`.

The response includes completion status, warnings, estimated measurements, normalized-view and mask image data URLs, and placeholder SMPL metadata. The frontend persists returned images in the private Supabase bucket and stores their paths so it can generate fresh signed URLs later.

## Current pipeline

1. **Segmentation:** estimates the background from image corners and creates a lightweight foreground mask. SAM 3 integration is still planned.
2. **Alignment:** crops and centers each view on a transparent 768x1024 canvas.
3. **Reconstruction:** estimates measurements from the front and left silhouettes and returns placeholder SMPL metadata.
4. **Texture/output:** returns normalized views and masks. Texture baking and higher-fidelity mesh exports are not implemented yet.
