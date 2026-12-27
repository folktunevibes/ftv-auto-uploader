# FOLK TUNE VIBES – YouTube Auto Scheduler (starter)

## What this starter does
- Select an audio file and a thumbnail.
- Combines them into an MP4 still-image music video using FFmpeg.
- Connects to a YouTube account with Google OAuth.
- Uploads each video as **Private** with `publishAt`, so YouTube makes it public at the scheduled time.
- Schedules later songs after the last queued song by the selected minute gap.

## Important YouTube behavior
The YouTube Data API's scheduled publishing workflow uses `privacyStatus: private` with a future `publishAt`. It is **not** uploaded as Unlisted. It remains private until its scheduled public release. This is the supported way to schedule public release.

## Requirements
- Node.js 18+
- FFmpeg installed on the server
- A Google Cloud project with YouTube Data API v3 enabled
- OAuth 2.0 Web application credentials

## Setup
1. Create OAuth credentials in Google Cloud Console. Add the authorized redirect URI:
   `http://localhost:3000/auth/google/callback`
2. Copy `.env.example` to `.env` and fill in your OAuth Client ID and Secret.
3. Install and run:
   ```bash
   npm install
   npm start
   ```
4. Open `http://localhost:3000`, connect the correct YouTube channel, then add audio + thumbnail and schedule details.

## Important limitations / production work still needed
- This is a starter project, not a hosted website. It must run on a server with HTTPS and persistent secure token storage before real daily use.
- The browser cannot silently monitor a phone's File Manager folder in the background. For now, choose each audio and thumbnail from the website. A native Android app or cloud-folder integration is needed for true folder watching.
- Google OAuth consent screen may need testing/publishing configuration. YouTube API projects may be subject to audit and quota limits.
- The current demo keeps its upload queue in memory; restarting the server clears the displayed history. Add a database and encrypted token storage for production.
- You must own or have permission to upload the music and artwork.
