## PhotoBooth Rendering

This document describes the rendering behaviour for the PhotoBooth features in the WebSystem backend.

- Output formats: PNG only (no PDF generation).
- Rationale: PNG is lossless for photographic overlays and is widely supported by browsers and CDNs. Avoiding PDF removes Ghostscript / Imagick PDF delegate complexity and simplifies CI/worker images.

How to run the local smoke test
-------------------------------

The repository includes a small smoke test script that validates the Intervention/GD fallback pipeline and produces a PNG output.

From the repository root run:

```powershell
cd Backend
php scripts/smoke_composite.php
```

On success the script will write a PNG to `Backend/scripts/tmp/render_out.png` and print its path and size.

CI and production notes
-----------------------

- CI jobs should validate PNG outputs only — there is no need to install Ghostscript or enable Imagick PDF delegates for tests.
- For production-grade rendering (high quality, color profile support), install the `imagick` PHP extension and ImageMagick on your worker image; the code prefers Imagick when available but falls back to Intervention/GD when not.

If you want to require high-fidelity TIFF/PDF exports in future, add a dedicated worker image with ImageMagick + Ghostscript and revise the rendering service.
