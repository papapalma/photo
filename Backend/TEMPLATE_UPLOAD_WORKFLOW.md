# Template Upload Workflow

This document describes the end-to-end flow for uploading a template (background + optional overlays + configuration) from the frontend to the backend, how the backend validates and processes the upload, and where the frontend can read the normalized placeholder data (including `meta.placeholderCount`).

## Purpose

- Explain expected `config_json` structure the frontend can send with uploads.
- Describe server-side validation and normalization steps.
- Explain the `normalized.json` artifact and where to find the final `placeholders` and `meta.placeholderCount`.
- Show API endpoints and suggested frontend usage patterns.

## 1) Client upload (Frontend)

- Endpoint: `POST /events/{eventId}/templates`
- Form fields used by the current UI (`TemplateUploadModal.tsx`):
  - `background` (file, required) — image used as the template background.
  - `overlays[]` (file[], optional) — additional overlay images.
  - `config_json` (string, optional) — JSON-encoded configuration describing placeholders and optional meta.

- Example `config_json` shape (recommended):

```json
{
  "canvas": { "w": 1600, "h": 900 },
  "placeholders": [
    { "id": "ph-1", "x": 0.05, "y": 0.05, "w": 0.4, "h": 0.4 },
    { "id": "ph-2", "x": 0.55, "y": 0.05, "w": 0.4, "h": 0.4 }
  ],
  "meta": { "author": "uploader", "placeholderCount": 2 }
}
```

- Notes:
  - Placeholder coordinates may be expressed in relative units (0..1) or in pixels. The backend will normalize them to relative units during processing.
  - The frontend may set `meta.placeholderCount` prior to upload (helpful for immediate UI feedback), but the backend is considered the source of truth.

## 2) Backend controller: `TemplateController::store`

- Validates the incoming multipart request:
  - `background` is required and must be an image (size limits enforced).
  - `overlays` are validated individually (image, size limits).
  - `config_json` is accepted as a JSON string (max size).
- The controller decodes and performs light validation on `config_json` (e.g., reject >20 placeholders).
- The controller stores the `Template` record with the raw `config_json` and saves the uploaded files under a per-template asset directory (e.g., `events/{event}/templates/{id}/assets`).
- After creating/saving the template model, the controller dispatches the `ProcessTemplate` job and returns 202 with `{ template_id, status }`.

## 3) Background processing job: `ProcessTemplate` (authoritative normalization)

- Responsibilities:
  - Create a thumbnail for the background and store `thumb_path`.
  - Read the uploaded `config_json` and the background image dimensions (if `canvas` isn't provided) and normalize placeholder coordinates into relative 0..1 values.
  - Produce a `normalized.json` file inside the template assets directory containing normalized `canvas`, `placeholders`, and preserved `meta`.
  - Update `$template->config_json` with normalized placeholders (and updated `meta`) and set `status = 'ready'`.

- Important details from current implementation:
  - Normalization converts pixel-valued x/y/w/h to relative proportions when possible.
  - The job currently preserves any `meta` provided by the uploader and writes the normalized placeholders to `normalized.json`.

## 4) Where to find final placeholder count

- After processing completes:
  - The `templates` database row contains `config_json` (cast to array). The normalized placeholders are available at `config_json.placeholders`.
  - The job writes a file `assets/normalized.json` next to the uploaded assets; it includes:
    ```json
    {
      "canvas": { "w": <number>, "h": <number> },
      "placeholders": [ ...normalized placeholders... ],
      "meta": { ...preserved meta... }
    }
    ```
  - If present, `meta.placeholderCount` will be preserved — and should be set by the processing job to `count(placeholders)` for robustness (see recommended change below).

## 5) API responses and how frontend reads the count

- Current listing endpoints:
  - `GET /events/{eventId}/templates` — returns limited fields (id, name, status, maybe thumb_url).
  - `GET /events/{eventId}/templates/public` — similar but for public-ready templates.
  - `GET /templates/{id}/status` — returns status and thumb URL and name.

- Recommendation: include `placeholder_count` in listing/status payloads for convenience. Example: in `TemplateController::index` add:

```php
$cfg = $t->config_json ?? [];
$placeholders = $cfg['placeholders'] ?? [];
$item['placeholder_count'] = $cfg['meta']['placeholderCount'] ?? count($placeholders);
```

- Frontend usage patterns:
  - The photobooth can read `placeholder_count` (if added) from the listing or status response and use it to set `shots`.
  - Alternatively, the frontend can fetch the full template (`GET /templates/{id}`) or rely on the normalized `config_json.placeholders.length` after processing completes.

## 6) Robustness suggestions (recommended changes)

1. **Server-side authoritative count**: modify `ProcessTemplate.php` to set `$cfg['meta']['placeholderCount'] = count($normalized);` before saving `$template->config_json` and writing `normalized.json`. This guarantees that `meta.placeholderCount` exists and is correct regardless of client behavior.

2. **Convenience field on listing/status**: include a `placeholder_count` integer in the `index`, `publicIndex`, and `status` responses so the frontend can use it without fetching full template data.

3. **Validation**: keep the max-placeholders limit (current code uses 20) and ensure it is documented in the API docs.

4. **Testing**: add an integration test that uploads a template with pixel-valued placeholders and asserts `config_json.placeholders` are normalized and `meta.placeholderCount` equals the count.

## 7) Troubleshooting

- If the frontend shows the wrong number of shots:
  - Ensure the template `status` is `ready` (processing not completed yet will not have normalized placeholders).
  - Inspect `config_json` from the status endpoint or read `normalized.json` in the template assets (for debugging).

- If `meta.placeholderCount` is missing:
  - Confirm upload included `config_json.meta` (frontend already adds it).
  - If still missing, implement the recommended server-side change above so the job sets it.

## Recent changes (implemented)

- `ProcessTemplate.php` now sets `config_json.meta.placeholderCount = count($normalized)` during processing and writes it into `normalized.json`. This makes the backend authoritative for placeholder counts.
- `TemplateController` was updated to include a convenience `placeholder_count` field in listing and status responses (`index`, `publicIndex`, and `status`) so the frontend can read the value without fetching full template data.

These changes were applied on November 22, 2025 and are present in the repository under:

- `Backend/app/Jobs/ProcessTemplate.php`
- `Backend/app/Http/Controllers/Api/TemplateController.php`

## 8) Summary

- The backend already normalizes placeholders and persists them in `config_json` and `normalized.json`.
- For maximum reliability, add `meta.placeholderCount` on the backend during processing and provide a `placeholder_count` field in API responses so the frontend can immediately determine how many shots to capture.

---
Document created on: November 22, 2025
