# MSPR — Multi-Scale Photographic Reconstruction

A mobile-first, browser-based photographic registration and reconstruction tool. It is built with HTML5, CSS3 and vanilla JavaScript. Source files are processed locally in the browser; the application does not upload photographs to a server.

## Run locally

Because the application uses JavaScript modules, Web Workers and IndexedDB, serve the folder over HTTP rather than opening `index.html` with `file://`.

### Option A: Python

```bash
cd mspr
python -m http.server 8000
```

Open `http://localhost:8000` in a browser.

### Option B: VS Code

Install the Live Server extension, open this folder, and select **Open with Live Server**.

## Deploy to GitHub Pages

1. Create a GitHub repository.
2. Upload the contents of this folder (not the parent folder) to the repository root.
3. Open **Settings → Pages**.
4. Select **Deploy from a branch**, choose `main` and `/ (root)`, then save.
5. Open the published URL. An internet connection is required to load OpenCV.js and OpenSeadragon from their CDNs.

## Implemented functionality

- Multi-file JPG/JPEG/PNG/WebP upload, drag-and-drop, thumbnails, metadata and removal.
- Original file blobs retained in IndexedDB when available; no destructive edits to original files.
- Worker-based resolution/sharpness analysis using Laplacian variance.
- ORB feature extraction, Hamming descriptor matching, ratio filtering and RANSAC homography estimation through OpenCV.js.
- Output bounds calculated from transformed image corners.
- Perspective warping into a common coordinate system.
- Sharpness-weighted, edge-feathered compositing and a per-pixel source contribution index map.
- OpenSeadragon viewer with pan, zoom and fit controls.
- PNG export and background-worker generation of a multi-level Deep Zoom tile ZIP.

## Important technical limitations

This is a functional browser implementation, but it is not a substitute for a specialist photogrammetry or gigapixel stitching pipeline. Its limitations are intentionally disclosed:

1. **Global homography only:** each accepted source is aligned to one reference image with a single projective transform. Strong parallax, depth changes, non-rigid objects, reflections and moving subjects can cause alignment errors. Dense optical flow, local mesh warping and bundle adjustment are not implemented.
2. **Feature matching:** ORB includes a scale pyramid but is not fully scale invariant. Extreme distance changes, low texture, blur and low overlap can fail. Failed sources are excluded and reported.
3. **Blending:** the current compositor uses sharpness-weighted, edge-feathered blending. It does not implement Laplacian-pyramid/multiband blending. It does not synthesize missing texture or fill unseen regions.
4. **Resolution and memory:** the current reconstruction is limited to a conservative 8-megapixel output and 30,000 pixels per dimension. The intermediate compositor uses typed arrays and a canvas; this can still exceed available memory on low-memory phones. Large-source tiled reconstruction is not implemented yet. The tile worker creates a Deep Zoom pyramid from a completed output; it does not make the reconstruction stage itself out-of-core.
5. **Viewer:** OpenSeadragon displays the completed output image. The exported ZIP contains DZI-compatible JPEG tiles and descriptor for use with a tile server or a local DZI-aware viewer. The ZIP is not automatically mounted as a live tile source in the page.
6. **Export:** PNG and Deep Zoom JPEG tiles are supported. TIFF/BigTIFF export is not implemented. JPEG tile export is lossy; use PNG export when a lossless flattened result is required.
7. **Source attribution:** the contribution map records the strongest weighted source per output pixel. It is an approximate provenance map, not a scientific per-pixel uncertainty or confidence estimate.
8. **Processing thread:** sharpness analysis and tile generation run in Web Workers. OpenCV registration and the current full-frame compositing loop run on the main thread and may make the page temporarily unresponsive on mobile.

## Accuracy and interpretation

- The app never generates or claims to recover unseen detail.
- Warping and resampling can interpolate pixel values; they do not increase genuine optical resolution.
- A successful homography is not proof that the object is physically reconstructed without distortion. Inspect seams and source matches at multiple zoom levels.
- The output dimensions may be larger than an individual input because of geometric placement, but that does not mean every output pixel contains new source information.
- The sharpness score is Laplacian variance, a useful relative focus indicator but not a calibrated optical sharpness measurement.

## Project structure

```text
MSPR/
├── index.html
├── styles.css
├── app.js
├── analyse.worker.js
├── tiles.worker.js
└── README.md
```

## Dependencies

Loaded from public CDNs at runtime:
- OpenCV.js 4.x
- OpenSeadragon 4.1.0
- JSZip 3.10.1 (tile export worker)

For a production/offline deployment, vendor pinned copies of these libraries locally, verify their licenses, and update the script URLs. Browser support for `createImageBitmap`, `OffscreenCanvas`, Web Workers and IndexedDB is required for the full feature set.

## Tiled reconstruction update

The reconstruction engine now calculates the transformed output bounds without applying the former fixed 8-megapixel / 30,000-pixel rejection. It registers one source image at a time, then reconstructs the output in 512 × 512 tiles. Each source is decoded and warped for the current tile, and a Web Worker performs per-pixel local sharpness selection and source attribution. Completed tile pixel data and contribution labels are checkpointed in IndexedDB.

Uploaded originals are retained in the `originals` object store and restored on reload. Tile checkpoints are keyed by the uploaded image IDs, output bounds, reference image and matching settings, so restarting the same reconstruction can reuse completed tiles. Clearing browser site data or IndexedDB removes these local checkpoints.

### Memory and browser limits

Tiling avoids allocating full-output warp buffers and avoids keeping every full-resolution source decoded at once. The existing preview/export interface still requires a final browser canvas, so the complete output canvas itself consumes approximately 4 bytes per output pixel, plus browser/GPU overhead and the contribution map. The application reports a conservative preflight estimate and catches allocation, decoding and storage failures. Browser canvas limits, available RAM and IndexedDB quota remain device-dependent; no browser application can guarantee arbitrarily large output on every Android device.

The tile compositor selects the sharpest measured source sample at each output pixel using a local luminance Laplacian score. Geometric resampling during perspective warping can interpolate between source pixels; this is not additional captured detail. Uncovered output regions remain transparent rather than being filled with generated content.
