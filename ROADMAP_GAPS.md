# What's Missing from Your Roadmap

This document identifies gaps in your implementation roadmap and suggests concrete additions for completeness.

## 1. Print-Quality Color Management

**Current Gap**: No specification for ICC profiles, CMYK conversion, or PDF standards.

**Missing Details**:
- **ICC Profile Strategy**: Define canonical input (e.g., sRGB IEC61966-2.1) and output profiles (e.g., Fogra39 CMYK for print).
- **PDF Standards**: Choose PDF/X-1a (CMYK only, no transparency) or PDF/X-3 (ICC-based) or PDF/X-4 (CMYK + transparency).
- **DPI Validation**: Reject or warn if source resolution is insufficient for requested DPI (e.g., source 72dpi upsampled to 300dpi will be soft).
- **Soft Proofing**: Generate a proof image (sRGB web preview) to validate color conversion before final print output.
- **Bleed & Trim**: Define bleed margins (e.g., 3mm) and trim box for professional printing.

**Recommendation**:
- Add `config/print.php` to define profiles, PDF standard, DPI requirements, and bleed settings.
- Update `RenderPhoto` job to accept a `quality` parameter (`web` vs `print`) and apply appropriate ICC/DPI settings.
- Document ImageMagick flags for ICC conversion: `-profile`, `-colorspace CMYK`, `-intent perceptual`.

---

## 2. Deterministic Render Pipeline

**Current Gap**: No pinning of library versions or CLI flags; renders may vary across workers.

**Missing Details**:
- **Library Versions**: Pin ImageMagick version (e.g., 7.1.x) and Sharp version in package.json/composer.json.
- **CLI Flags**: Document exact `magick` command-line flags used (e.g., `-quality`, `-sampling-factor`, `-interlace`, `-strip`).
- **Font Handling**: If templates include text overlays, ensure fonts are packaged with the worker image and paths are absolute.
- **Color Space Consistency**: Always convert to the same working colorspace before compositing to avoid gamma/profile mismatches.

**Recommendation**:
- Create a `Dockerfile` for the queue worker that installs a specific ImageMagick version and includes embedded ICC profiles.
- Document the exact render pipeline in `BACKEND_DOCUMENTATION.md` with sample CLI commands.

---

## 3. Reliability & Job Failure Handling

**Current Gap**: No retry strategy, idempotency checks, or dead-letter queue (DLQ).

**Missing Details**:
- **Idempotency**: Ensure re-dispatching `ProcessTemplate` for the same template doesn't double-write or corrupt outputs (check if `thumb_path` already exists).
- **Retry Policy**: Configure Laravel queue retries (e.g., `tries = 3`, `backoff = [60, 180, 600]`).
- **Dead Letter Queue**: Move permanently failing jobs to a DLQ and log error reason (e.g., corrupted file, missing fonts).
- **Partial Failures**: If overlay file is missing, decide: fail entire job or skip overlay and log warning?

**Recommendation**:
- Add `tries` and `backoff` properties to `ProcessTemplate` and `RenderPhoto` jobs.
- Implement a `failed()` method in jobs to log errors to a dedicated `failed_jobs` table or Sentry.
- Add a retry UI in admin panel to re-queue failed jobs after fixes.

---

## 4. Storage, Security & Operations

**Current Gap**: No production storage decisions (S3), no encryption at rest, no lifecycle rules.

**Missing Details**:
- **Production Disk**: Switch to S3 (or R2/DigitalOcean Spaces) for production; configure in `config/filesystems.php`.
- **Signed URLs**: Use short-lived signed URLs (15min) for private assets; document expiry policy.
- **Encryption**: Enable SSE-S3 or SSE-KMS for S3 bucket; ensure keys are managed securely (AWS Secrets Manager).
- **Lifecycle & Retention**: Define auto-delete policy (e.g., delete renders > 90 days old) and cold-storage rules (Glacier after 30 days).
- **Backups**: Automated daily backups for templates and final outputs; separate bucket with versioning enabled.
- **Cost Estimates**: Estimate egress, storage, and compute costs for high-res PDF generation (e.g., 1000 renders/day @ 10MB each).

**Recommendation**:
- Add `FILESYSTEM_DISK=s3` to `.env.production` and configure `s3` disk in `filesystems.php`.
- Implement a Laravel command `php artisan storage:cleanup --older-than=90days` to prune old renders.
- Document S3 bucket policy and IAM roles in `DEPLOYMENT_GUIDE.md`.

---

## 5. Security, Validation & Compliance

**Current Gap**: Surface-level validation; no deep file checks, no content scanning, no GDPR data erasure API.

**Missing Details**:
- **Deep Validation**: Check MIME type + magic bytes (not just extension); reject malformed PNGs with `getimagesize()`.
- **Max Pixel Dimensions**: Reject images > 8000x8000 to prevent DoS via memory exhaustion.
- **Content Scanning**: Integrate ClamAV for virus scanning (already scaffolded in `TemplateController`; ensure clamscan installed on workers).
- **Metadata Sanitization**: Strip EXIF/IPTC with ImageMagick `-strip` or Intervention's `strip()` to remove GPS/camera data.
- **Consent & Privacy**: Persist user consent for public photobooth sessions; add GDPR-compliant data export/delete APIs.
- **Audit Trail**: Log who uploaded/edited templates, who rendered outputs (user_id, job_id, timestamp).

**Recommendation**:
- Add `php artisan storage:scan-viruses` command to bulk-scan uploaded files.
- Implement `GET /api/photos/export` and `DELETE /api/photos/erase` for GDPR compliance.
- Add audit logging via Laravel's `ActivityLog` package or a custom `audit_logs` table.

---

## 6. API & Data Model Completeness

**Current Gap**: No template versioning, no outputs table, no pagination/search for templates.

**Missing Details**:
- **Template Versioning**: Add `version` column; when admin edits placeholders, create a new version rather than overwriting (immutable history).
- **Outputs Table**: Track final render outputs with metadata (template_id, template_version, render_job_id, path, size, DPI, colorspace, created_at).
- **Pagination**: Add pagination to `GET /api/templates` and `GET /api/photos` (use Laravel's `paginate()`).
- **Search/Filtering**: Support `?event_id=`, `?status=`, `?q=` query params for templates/photos.
- **Webhooks**: Notify downstream services (kiosk printer, email service) when render completes (use Laravel Events/Listeners).

**Recommendation**:
- Create `outputs` migration with columns: `id`, `template_id`, `template_version`, `render_job_id`, `path`, `size_bytes`, `dpi`, `colorspace`, `created_at`.
- Add `GET /api/templates?event_id=1&status=ready&page=2` endpoint with Laravel pagination.
- Implement a `RenderCompleted` event and listener to trigger webhooks.

---

## 7. Frontend UX & Accessibility

**Current Gap**: Basic upload UI; no interactive placeholder editing, no undo/redo, limited accessibility.

**Missing Details**:
- **Interactive Placeholder Editor**: Drag/resize rectangles over background image; snap-to-grid; numeric input for precision (x, y, w, h in px or %).
- **Cropping Policies**: UI to choose `cover`, `contain`, or `fill` for each placeholder.
- **Undo/Redo**: Implement undo/redo stack for placeholder edits (use Immer or Redux).
- **Autosave**: Auto-save config_json every 5 seconds while editing (debounced).
- **Accessibility**: Add ARIA labels to camera controls; make countdown `aria-live="polite"`; ensure keyboard nav for modal/editor.
- **Memory Management**: Revoke object URLs when preview is replaced; release MediaStream tracks on unmount.

**Recommendation**:
- Build `TemplateEditor` component using `react-draggable` or `react-rnd` for interactive placeholder editing.
- Add `useUndo` hook (or use `use-undo` npm package) for undo/redo.
- Add `useAutoSave` hook that debounces config_json saves to backend.
- Audit all interactive components with `eslint-plugin-jsx-a11y` and fix warnings.

---

## 8. Testing & CI Gaps

**Current Gap**: No unit tests, no E2E tests, no CI pipeline.

**Missing Details**:
- **Backend Unit Tests**: Test `ProcessTemplate` and `RenderPhoto` jobs (mock Storage, assert outputs).
- **Controller Tests**: Test validation rules for `TemplateController::store` (invalid MIME, oversized files).
- **Integration Tests**: Use Localstack to mock S3 and test signed URL generation.
- **Frontend E2E Tests**: Use Playwright to test:
  - File upload fallback (no camera access).
  - Template upload → status polling → thumbnail display.
  - Capture → render → download flow.
- **CI Pipeline**: Add GitHub Actions to:
  - Lint (ESLint, Prettier, `php-cs-fixer`).
  - Type check (`tsc --noEmit`, `phpstan`).
  - Run tests (`npm test`, `php artisan test`).
  - Build frontend (`npm run build`) as smoke test.

**Recommendation**:
- Create `tests/Feature/ProcessTemplateTest.php` and `tests/Unit/TemplateControllerTest.php`.
- Add `.github/workflows/ci.yml` with jobs for lint, test, and build.
- Create `e2e/photobooth.spec.ts` with Playwright test suite.

---

## 9. Observability & Metrics

**Current Gap**: No structured logging, no metrics, no alerts.

**Missing Details**:
- **Metrics**: Track queue length, job durations (P50/P95/P99), error rates, storage usage.
- **Tracing**: Add request/job IDs to all logs for correlation (use Laravel's `Str::uuid()`).
- **Alerts**: Set SLOs (e.g., "ProcessTemplate P95 latency < 10s") and alert when breached (PagerDuty, Slack).
- **Dashboards**: Create Grafana dashboard for queue health, job success rate, storage usage.
- **Error Aggregation**: Integrate Sentry or Bugsnag for error tracking and stack traces.

**Recommendation**:
- Add `laravel/telescope` for local debugging (job queue inspector).
- Integrate Prometheus exporter or use Laravel Horizon for Redis queue metrics.
- Add Sentry SDK to both frontend and backend for error tracking.

---

## 10. Developer Experience & Documentation

**Current Gap**: Minimal setup docs; no sample data, no environment examples.

**Missing Details**:
- **Local Setup Guide**: Document Docker Compose setup with Redis, MySQL, and worker container.
- **Sample Data**: Provide a seed script with sample events, templates (with real images), and photos.
- **Environment Examples**: Add `.env.example` with all required vars (S3 keys, ImageMagick path, Sentry DSN).
- **Postman Collection**: Update collection with new endpoints (`/templates/{id}/status`, `/templates/{id}/render`).
- **Runbook**: Document common tasks (restart queue worker, check job status, manually retry failed job).

**Recommendation**:
- Create `docker-compose.yml` for local dev with services: web, worker, redis, mysql.
- Add `database/seeders/TemplateSeeder.php` with sample templates and images in `storage/app/sample-data/`.
- Document "How to run workers in production" in `DEPLOYMENT_GUIDE.md`.

---

## Summary Table

| Category | Missing Pieces | Priority |
|----------|---------------|----------|
| **Color Management** | ICC profiles, CMYK, PDF/X standards | High |
| **Deterministic Render** | Version pinning, font handling | High |
| **Reliability** | Idempotency, retries, DLQ | High |
| **Storage & Ops** | S3 config, signed URLs, lifecycle | High |
| **Security** | Deep validation, ClamAV, GDPR APIs | High |
| **API/Data Model** | Versioning, outputs table, webhooks | Medium |
| **Frontend UX** | Interactive editor, undo/redo, a11y | Medium |
| **Testing** | Unit/E2E tests, CI pipeline | Medium |
| **Observability** | Metrics, tracing, alerts | Medium |
| **DevEx** | Docker setup, sample data, runbook | Low |

---

## Recommended Next Steps

1. **Immediate**: Run the `ProcessTemplate` test (follow `TESTING_PROCESS_TEMPLATE.md`) to validate the core pipeline.
2. **Short-term**: Add ICC profile handling to `RenderPhoto` job for print-quality outputs.
3. **Medium-term**: Build interactive `TemplateEditor` component for placeholder editing.
4. **Long-term**: Set up CI pipeline with tests, metrics, and monitoring.

This document should be revisited quarterly as the project evolves and new gaps are identified.
