# Testing ProcessTemplate Job Locally

This guide walks through manually testing the `ProcessTemplate` queue job to verify thumbnail and `normalized.json` generation.

## Prerequisites

1. **Imagick installed**: Run `php -m | Select-String imagick` to confirm `imagick` is loaded.
2. **Storage directory writable**: Ensure `Backend/storage/app/private` (or your configured disk root) is writable.
3. **Database seeded**: You need at least one `Event` record in the database.

## Step 1: Create a Test Template Record

We'll manually insert a `Template` record that references an existing background image. For this test, place a sample image at:

```
Backend/storage/app/private/events/1/templates/1/assets/background.png
```

Or use any existing image path in your storage.

### Option A: Using Tinker (Recommended)

```powershell
cd Backend
php artisan tinker
```

In the tinker shell:

```php
// Create a Template record pointing to an existing image
$template = App\Models\Template::create([
    'event_id' => 1,
    'name' => 'Test Template',
    'original_path' => 'events/1/templates/1/assets/background.png',
    'config_json' => [
        'canvas' => ['w' => 1200, 'h' => 1800, 'dpi' => 300],
        'placeholders' => [
            ['id' => 'p1', 'x' => 100, 'y' => 100, 'w' => 800, 'h' => 600, 'policy' => 'cover']
        ],
        'overlays' => [],
        'meta' => ['author' => 'admin', 'version' => 1]
    ],
    'status' => 'pending',
    'created_by' => 1,
]);

echo "Created Template ID: " . $template->id . "\n";
```

### Option B: Using a SQL Client

Insert directly into the `templates` table (adjust paths as needed):

```sql
INSERT INTO templates (event_id, name, original_path, config_json, status, created_by, created_at, updated_at)
VALUES (
  1,
  'Test Template',
  'events/1/templates/1/assets/background.png',
  '{"canvas":{"w":1200,"h":1800,"dpi":300},"placeholders":[{"id":"p1","x":100,"y":100,"w":800,"h":600,"policy":"cover"}],"overlays":[],"meta":{"author":"admin","version":1}}',
  'pending',
  1,
  NOW(),
  NOW()
);
```

## Step 2: Place a Test Background Image

Ensure the file referenced in `original_path` exists. For example:

```powershell
# Create directory structure if needed
New-Item -ItemType Directory -Path "Backend\storage\app\private\events\1\templates\1\assets" -Force

# Copy a sample image to the location
Copy-Item "path\to\your\test-image.png" "Backend\storage\app\private\events\1\templates\1\assets\background.png"
```

Or use any existing image from your storage.

## Step 3: Dispatch the Job

### Synchronous Dispatch (for debugging)

From tinker:

```php
$template = App\Models\Template::find(1); // Use your actual template ID
App\Jobs\ProcessTemplate::dispatchSync($template);
```

This will run the job immediately and show any errors in the terminal.

### Asynchronous Dispatch (using queue worker)

From PowerShell:

```powershell
cd Backend
php artisan queue:work --once
```

This will process one job from the queue and exit. Check `storage/logs/laravel.log` for output.

## Step 4: Verify Outputs

After the job runs successfully:

1. **Thumbnail**: Check for `background.thumb.png` in the same directory as the original:
   ```powershell
   ls Backend\storage\app\private\events\1\templates\1\assets\
   ```
   You should see:
   - `background.png` (original)
   - `background.thumb.png` (generated thumbnail, max 600px width/height)

2. **Normalized JSON**: Check for `normalized.json`:
   ```powershell
   Get-Content Backend\storage\app\private\events\1\templates\1\assets\normalized.json
   ```
   Should contain normalized placeholder coordinates (0..1 range):
   ```json
   {
     "canvas": {"w":1200,"h":1800,"dpi":300},
     "placeholders": [
       {"id":"p1","x":0.0833,"y":0.0556,"w":0.6667,"h":0.3333,"policy":"cover"}
     ],
     "overlays": []
   }
   ```

3. **Database Status**: Check the template status is now `ready`:
   ```php
   // In tinker
   $template->refresh();
   echo $template->status; // should be 'ready'
   echo $template->thumb_path; // should be 'events/1/templates/1/assets/background.thumb.png'
   ```

## Troubleshooting

### Job Fails Silently

- Check `storage/logs/laravel.log` for errors
- Ensure the `original_path` file exists in storage
- Verify `imagick` extension is loaded: `php -r "var_dump(extension_loaded('imagick'));"`

### Thumbnail Not Generated

- Confirm `Intervention\Image` is installed: `composer show intervention/image`
- Check `config/image.php` sets driver to `imagick`
- Fallback to ImageMagick CLI: ensure `magick` command is available: `magick --version`

### Parse Error in Tinker

- Do not use literal `<id>` placeholders — use actual numeric IDs
- Ensure PHP syntax is valid (no stray angle brackets)

### Permission Errors

- Ensure `storage/app/private` is writable by the PHP process
- On Windows, check folder permissions in Explorer (Properties > Security)

## Next Steps

Once the job completes successfully:

1. **Test the status endpoint**: In your browser or Postman, GET `/api/templates/{id}/status` to verify the response includes `thumb_url` when status is `ready`.
2. **Test frontend polling**: Upload a template via the UI (`TemplateUploadModal`) and watch the status indicator update in real-time.
3. **Add tests**: Write a PHPUnit test that creates a template, dispatches the job, and asserts the outputs exist and the status is `ready`.

## Summary

- Create a `Template` record with `original_path` pointing to a real image
- Run `php artisan queue:work --once` or `dispatchSync` from tinker
- Verify `*.thumb.png` and `normalized.json` are created
- Check database status is `ready`

You've now validated the full server-side template processing pipeline!
