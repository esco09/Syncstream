# SyncStream browser resolver — isolated experiment

**This is a proof of concept, not an operational Nuvio resolver.** The installed SyncStream v0.3.2 provider and all 74 episode settings remain unchanged.

The goal is to open an original authorized Sync share link in Chromium and observe whether the normal **Open in browser** flow generates a fresh `syncusercontent*.com` media address. The script does not bypass passwords or access controls and does not download the MKV.

## Local test with Node.js and Chromium
```sh
cd resolver-prototype
npm install
npx playwright install chromium
SYNC_SHARE_URL="https://ln5.sync.com/YOUR_SHARE_LINK" SYNC_FILE_NAME="Academy Days" npm test
```
For Windows PowerShell:
```powershell
$env:SYNC_SHARE_URL="https://ln5.sync.com/YOUR_SHARE_LINK"
$env:SYNC_FILE_NAME="Academy Days"
npm test
```

The output includes whether a candidate was observed and its hostname, **not the signed playback URL or access credentials**.

This experiment may fail if the website requires authentication, a different UI interaction, or cannot run reliably in a headless browser. Success here does not guarantee that Nuvio can play the video. Do not commit share secrets or expiring signed URLs to GitHub.

## Next checks before integration
1. Test with an original share URL the user is authorized to view; verify a fresh video URL can be observed.
2. Confirm that URL plays in Nuvio.
3. If successful, design a private authenticated server endpoint mapped to each episode's **original share reference**, refreshing the address on playback without changing the preserved combined-links field.
4. Make sure the automation respects the owner's permissions and Sync's service terms.
