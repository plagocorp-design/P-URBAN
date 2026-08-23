# P-Urban Cloud Functions

This directory contains the Cloud Functions for P-Urban email processing.

## Setup

1. Install dependencies:
```bash
cd functions
npm install
```

2. Configure environment variables:
```bash
# Copy the example file
cp .env.example .env

# Edit .env with your Gmail API credentials
```

3. Set Firebase environment variables:
```bash
firebase functions:config:set gmail.client_id="114720017980736647417"
firebase functions:config:set gmail.client_secret="114720017980736647417"
firebase functions:config:set gmail.refresh_token="your_refresh_token"
firebase functions:config:set email.from="noreply@your-domain.com"
firebase functions:config:set smtp.user="your_smtp_user@gmail.com"
firebase functions:config:set smtp.pass="your_app_password"
```

## Gmail API Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable Gmail API
4. Create OAuth 2.0 credentials
5. Add `https://developers.google.com/oauthplayground` as redirect URI
6. Use OAuth Playground to get refresh token

## Functions

### processOutboxEmail
- **Trigger**: Firestore document creation in `outbox` collection
- **Purpose**: Processes queued emails and sends them via Gmail API/SMTP
- **Status tracking**: Updates document with `sent`, `failed`, or `processing` status

### retryFailedEmails
- **Trigger**: Scheduled (every hour)
- **Purpose**: Retries failed emails up to 3 times
- **Cleanup**: Processes failed emails with retry logic

## Email Types

- `user_credentials`: Welcome emails with login credentials
- `reservation_confirm`: Reservation confirmation emails
- `reservation_cancel`: Reservation cancellation emails
- `news_notification`: News and announcement emails

## Deployment

```bash
# Build and deploy
npm run deploy

# Or deploy specific function
firebase deploy --only functions:processOutboxEmail
```

## Local Development

```bash
# Start emulator
npm run serve

# View logs
npm run logs
```

## Monitoring

Monitor function execution in:
- Firebase Console > Functions
- Google Cloud Console > Cloud Functions
- Check Firestore `outbox` collection for email status