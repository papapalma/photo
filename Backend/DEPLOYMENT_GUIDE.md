# Environment Configuration Examples for WebSystem

## Local Development (.env)
```bash
APP_ENV=local
APP_URL=http://localhost:8000
FRONTEND_URL=http://localhost:3000
SANCTUM_STATEFUL_DOMAINS=localhost:3000,127.0.0.1:3000
```

## Staging Environment (.env.staging)
```bash
APP_ENV=staging
APP_URL=https://api-staging.websystem.example.com
FRONTEND_URL=https://staging.websystem.example.com
SANCTUM_STATEFUL_DOMAINS=staging.websystem.example.com
```

## Production Environment (.env.production)
```bash
APP_ENV=production
APP_URL=https://api.websystem.example.com
FRONTEND_URL=https://websystem.example.com
SANCTUM_STATEFUL_DOMAINS=websystem.example.com
PROCESS_TEMPLATES_SYNC=false
IMAGE_THUMBNAIL_WIDTH=600
IMAGE_THUMBNAIL_FORMAT=png
IMAGE_DRIVER=imagick
```

## Multiple Frontend Support
If you need to support multiple frontend domains (e.g., mobile app, admin panel):

```bash
FRONTEND_URL=https://websystem.example.com
FRONTEND_URL_ADDITIONAL=https://admin.websystem.example.com
```

## CORS Configuration Benefits

### ✅ Environment-based Configuration
- **Secure**: No hardcoded URLs in source code
- **Flexible**: Easy to change per environment
- **Maintainable**: Single source of truth in .env

### ✅ Development Support
- Automatically includes localhost URLs in local environment
- Supports both localhost and 127.0.0.1
- Easy switching between environments

### ✅ Production Ready
- Only allows specified domains
- Supports HTTPS for production
- Can handle CDN and subdomain scenarios

## Deployment Checklist

### Backend Deployment:
1. Copy `.env.production` to `.env` and update values
2. Set correct `FRONTEND_URL` in production .env
3. Set `APP_ENV=production` and `APP_DEBUG=false`
4. Generate new `APP_KEY`: `php artisan key:generate`
5. Update `SANCTUM_STATEFUL_DOMAINS` with frontend domain
6. Configure production database credentials
7. Run `composer install --optimize-autoloader --no-dev`
8. Run `php artisan config:cache`
9. Run `php artisan route:cache`
10. Run `php artisan view:cache` (if using Blade views)
11. Run `php artisan migrate --force`
12. Set proper file permissions on storage and cache directories
13. Run queue worker for template processing: `php artisan queue:work --stop-when-empty`

### Frontend Deployment:
1. Copy `.env.production` to `.env.production` and update values
2. Set correct `VITE_API_URL` to production backend
3. Ensure HTTPS is used in production
4. Run `npm run build` to create production build
5. Deploy the `dist/` folder to your web server
6. Configure web server to serve the SPA correctly (redirect to index.html)

## Common Deployment Scenarios

### 1. Same Domain Deployment
```bash
# Backend: https://websystem.example.com/api
# Frontend: https://websystem.example.com

# Backend .env
FRONTEND_URL=https://websystem.example.com
SANCTUM_STATEFUL_DOMAINS=websystem.example.com

# Frontend .env.production
VITE_API_URL=https://websystem.example.com/api
```

### 2. Subdomain Deployment
```bash
# Backend: https://api.websystem.example.com
# Frontend: https://app.websystem.example.com

# Backend .env
FRONTEND_URL=https://app.websystem.example.com
SANCTUM_STATEFUL_DOMAINS=app.websystem.example.com

# Frontend .env.production
VITE_API_URL=https://api.websystem.example.com/api
```

### 3. Different Domain Deployment
```bash
# Backend: https://websystem-api.herokuapp.com
# Frontend: https://websystem.netlify.app

# Backend .env
FRONTEND_URL=https://websystem.netlify.app
SANCTUM_STATEFUL_DOMAINS=websystem.netlify.app

# Frontend .env.production
VITE_API_URL=https://websystem-api.herokuapp.com/api
```

## Platform-Specific Deployment Instructions

### Backend Platforms

#### Heroku
1. Add `Procfile`: `web: vendor/bin/heroku-php-apache2 public/`
2. Set buildpacks: `heroku buildpacks:set heroku/php`
3. Configure environment variables in Heroku dashboard
4. Use ClearDB or JawsDB for MySQL database

#### DigitalOcean App Platform
1. Use `composer.json` for automatic detection
2. Set build command: `composer install --optimize-autoloader --no-dev`
3. Set run command: `heroku-php-apache2 public/`
4. Configure environment variables in dashboard

#### AWS Elastic Beanstalk
1. Create `.ebextensions/laravel.config` for Laravel-specific settings
2. Configure RDS for database
3. Set environment variables in EB console

### Frontend Platforms

#### Netlify
1. Build command: `npm run build`
2. Publish directory: `dist`
3. Add `_redirects` file: `/* /index.html 200`
4. Configure environment variables in Netlify dashboard

#### Vercel
1. Build command: `npm run build`
2. Output directory: `dist`
3. Install command: `npm install`
4. Configure environment variables in Vercel dashboard

#### AWS S3 + CloudFront
1. Upload `dist` folder to S3 bucket
2. Configure S3 for static website hosting
3. Set up CloudFront distribution
4. Configure error pages to redirect to index.html

## Security Considerations

### Backend Security
- Use HTTPS in production
- Set `APP_DEBUG=false`
- Use secure session cookies
- Implement rate limiting
- Keep dependencies updated
- Use environment-specific secrets

### Frontend Security
- Use HTTPS for API calls
- Validate API responses
- Implement proper error handling
- Avoid exposing sensitive data in logs
- Use Content Security Policy headers

## Monitoring and Maintenance

### Backend Monitoring
- Set up log monitoring (Laravel Telescope, Bugsnag, Sentry)
- Monitor database performance
- Set up health checks
- Monitor API response times

### Frontend Monitoring
- Set up error tracking (Sentry, LogRocket)
- Monitor Core Web Vitals
- Set up uptime monitoring
- Monitor API call success rates

## Troubleshooting Common Issues

### CORS Issues
- Verify `FRONTEND_URL` matches exactly (including protocol)
- Check `SANCTUM_STATEFUL_DOMAINS` configuration
- Ensure cookies are enabled for cross-origin requests

### Authentication Issues
- Verify CSRF token handling
- Check session configuration
- Verify Sanctum middleware is applied correctly

### Build Issues
- Clear Laravel caches: `php artisan config:clear`
- Clear node modules: `rm -rf node_modules && npm install`
- Verify environment variables are loaded correctly

## Note: Imagick Installer Helper Removed

- A previously-included Windows helper script for installing the `imagick` PHP extension (`scripts/install-imagick.ps1`) has been removed to keep the repository minimal and avoid platform-specific automation.
- For Imagick installation instructions, refer to the project's `Imagick Install Instructions` document or follow the official ImageMagick and PECL `imagick` installation guides for your platform.