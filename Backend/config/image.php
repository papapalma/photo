<?php

return [
    // Default thumbnail width for generated template thumbnails
    'thumbnail_width' => env('IMAGE_THUMBNAIL_WIDTH', 600),
    // Output format: png|webp (png by default for broad compatibility)
    'thumbnail_format' => env('IMAGE_THUMBNAIL_FORMAT', 'png'),
    // Image driver preference used by Intervention Image
    /*
    |--------------------------------------------------------------------------
    | Image Driver
    |--------------------------------------------------------------------------
    |
    | Intervention Image supports both "gd" and "imagick" drivers. Use the
    | Imagick driver when the PHP Imagick extension is available for better
    | performance and quality. This file ensures the driver is set to
    | the environment's preference or defaults to "imagick".
    |
    */
    'driver' => env('IMAGE_DRIVER', 'imagick'),
];
