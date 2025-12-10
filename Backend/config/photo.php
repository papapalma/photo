<?php

return [
    // Which filesystem disk to use for rendered outputs and template assets.
    // In production set to 's3' and configure S3 credentials in env.
    'default_disk' => env('PHOTO_DISK', env('FILESYSTEM_DRIVER', 'public')),

    // Default output path root (under the chosen disk)
    'output_root' => env('PHOTO_OUTPUT_ROOT', 'photos'),

    // Signed URL lifetime in minutes for persisted renders
    'signed_url_minutes' => env('PHOTO_SIGNED_URL_MINUTES', 1440), // 24 hours
];
