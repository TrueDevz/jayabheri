# Deployment Guide

Your project is designed to be portable and can be deployed to various hosting platforms without modification. All API calls use relative URLs, and navigation uses relative paths.

## Current Project Structure
Your project uses:
- **Relative API endpoints**: `/api/send-fcm-notification`, `/api/send-webpush-notification`
- **Relative navigation**: `admin-panel.html`, `admin_login.html`, etc.
- **Google Apps Script backend**: `https://script.google.com/macros/s/...` (necessary for backend)

## Deployment Options

### 1. Firebase Hosting

#### Prerequisites
1. Install Firebase CLI: `npm install -g firebase-tools`
2. Create a Firebase project at https://console.firebase.google.com/

#### Deployment Steps
```bash
# Login to Firebase
firebase login

# Initialize Firebase in your project
firebase init hosting

# Select your Firebase project
# Use existing project or create new one

# Configure public directory
# When prompted, enter: . (current directory)

# Configure as single-page app
# When prompted, answer: Yes

# Deploy
firebase deploy
```

#### Firebase Configuration
Your `firebase.json` will be created automatically:
```json
{
  "hosting": {
    "public": ".",
    "ignore": [
      "firebase.json",
      "**/.*",
      "**/node_modules/**"
    ],
    "rewrites": [
      {
        "source": "/api/**",
        "function": "api"
      },
      {
        "source": "**",
        "destination": "/index.html"
      }
    ]
  }
}
```

### 2. GitHub Pages

#### Prerequisites
1. Create a GitHub repository
2. Push your code to the repository

#### Deployment Steps
1. Go to your repository settings
2. Scroll to "Pages" section
3. Select source: "GitHub Actions" or branch
4. If using GitHub Actions, create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Deploy to GitHub Pages
        uses: peaceiris/actions-gh-pages@v3
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_dir: .
```

### 3. Vercel

#### Deployment Steps
1. Go to https://vercel.com/
2. Connect your GitHub/GitLab/Bitbucket account
3. Import your repository
4. Configure settings:
   - Framework Preset: Other
   - Root Directory: ./
   - Build Command: (leave empty)
   - Output Directory: ./
5. Deploy

### 4. Netlify (Current)

#### Deployment Steps
1. Push your code to a Git repository
2. Go to https://netlify.com/
3. Click "New site from Git"
4. Connect to your Git provider
5. Select your repository
6. Configure deploy settings:
   - Base directory: (leave empty)
   - Build command: (leave empty)
   - Publish directory: ./
7. Deploy

## Environment-Specific Configuration

### Google Apps Script Backend
The Google Apps Script URL is hardcoded in:
- [admin-panel.html](file://c:\Users\Jayabheri\Desktop\AdsCMS\admin-panel.html) (line ~303)
- [app.js](file://c:\Users\Jayabheri\Desktop\AdsCMS\app.js) (line ~6)

This is necessary for backend integration and will work regardless of where you host the frontend.

### API Endpoints
All API calls use relative URLs:
- `/api/send-fcm-notification`
- `/api/send-webpush-notification`
- `/api/save-fcm-token`
- `/api/save-subscription`

These will automatically use the current domain.

## Custom Domain Setup

### Firebase Hosting
In Firebase Console:
1. Go to Hosting section
2. Click "Add custom domain"
3. Follow the setup wizard
4. Update DNS records as instructed

### GitHub Pages
1. Go to repository Settings
2. Scroll to "Pages" section
3. Under "Custom domain", enter your domain
4. Update DNS records with your domain provider

### Netlify
1. Go to Site settings
2. Click "Domain management"
3. Click "Add custom domain"
4. Follow the setup wizard

## Testing After Deployment

### Verify API Endpoints
```bash
# Replace YOUR_DOMAIN with your actual domain
curl -X POST https://YOUR_DOMAIN/api/send-fcm-notification \
  -H "Content-Type: application/json" \
  -d '{"title":"Test","body":"Test message"}'
```

### Verify Navigation
- Visit your admin login page
- Test all navigation links
- Verify admin panel functionality

## Troubleshooting

### Common Issues

1. **API 404 Errors**
   - Ensure your hosting platform supports the redirect configuration
   - Check that Netlify functions or equivalent are deployed

2. **CORS Issues**
   - Your Google Apps Script should already handle CORS
   - If issues occur, check script deployment settings

3. **Service Worker Issues**
   - Ensure HTTPS is used (required for service workers)
   - Check browser console for SW registration errors

### Platform-Specific Notes

#### Firebase Hosting
- Requires Firebase Functions for serverless API endpoints
- May need additional configuration for service workers

#### GitHub Pages
- No serverless functions support
- May require proxy for API calls
- Consider using a separate backend service

#### Vercel
- Supports serverless functions
- Good compatibility with your current setup

#### Netlify
- Already configured and working
- Best match for your current setup

## Summary

Your project is already portable and ready for deployment to any modern hosting platform. The only hardcoded URL is for the Google Apps Script backend, which is necessary and will work regardless of where you host the frontend.

Choose the platform that best fits your needs:
- **Firebase**: Best for full Google ecosystem integration
- **GitHub Pages**: Simple, free hosting
- **Vercel**: Excellent performance and developer experience
- **Netlify**: Current deployment, works well with your setup