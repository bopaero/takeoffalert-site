# takeoffalertapp.com: notes for Claude

Raymond and Claude both maintain this site (rebuilt 2026-12-20 after the old GoDaddy
WordPress site lapsed in March 2025). Same setup as ~/altitudealert-site.

**When a TakeoffAlert app change ships, update this site in the same session:**
1. `data/app.json`: `currentVersion`, `currentVersionDate`, `minimumOS`, `clearedToUpdate`/`clearedNote`.
2. `data/version-history.json`: add the release at the top (App Store release notes; don't invent claims).
3. New feature: `src/index.html`. User guide: replace `assets/guides/TakeoffAlert-User-Guide.pdf`
   (source: the app project's `AccelerateStop/Resources/TakeoffAlert User Guide.pdf`).
4. `./test.sh`, look at it locally, commit and push (GitHub Actions publishes).

Rules:
- Page paths match the old site on purpose: `/privacy/` and `/` are linked from the App Store
  listing; the app links to `/` and `/eula`. Never move them.
- Never change EULA or privacy wording without Raymond's explicit OK (verbatim from the old site).
- iOS clearance status is Raymond's call. Ask, don't infer.
- Contact form → the shared Worker `altitudealert-support` (code lives in
  ~/altitudealert-site/worker; the form sends `app: "TakeoffAlert"`). Deliveries go to
  ray@altitudealertapp.com.
- App project (iCloud, git): `~/Library/Mobile Documents/com~apple~CloudDocs/AccelerateStop`.
  Ring logic in `AccelerateStop/Extensions.swift`; the hero demo in `assets/site.js` mirrors it
  (amber at 50% remaining, red at 25%, reject at 0). Keep them in step.
- Design: the app's night asphalt (#2A2B2D) on light concrete; green/amber/red mean takeoff
  state only. The hero RTO ring is the one bold element; keep everything else quiet.
