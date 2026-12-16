# Okere website

Single-page download site: plain `index.html`, `styles.css`, `main.js`, `vercel.json` and `assets/`. No framework, no build step.

- **Preview:** `python3 -m http.server -d website 8000`
- **Deploy on Vercel:** import the repo, set **Root Directory** to `website`, Framework Preset **Other**, leave build and output commands empty. Every push to `main` redeploys.
- **Domain:** the canonical, `og:url` and `og:image` tags in `index.html` use `https://okere-mem-website.vercel.app/` (the live Vercel domain). Change them if the deployed domain differs.
- **Download link:** defined once, as `APK_URL` in `main.js`: `https://github.com/femiayodeji/okere-mem/releases/latest/download/okere.apk`. Without JavaScript the buttons fall back to the install section.

## Releasing a new APK

1. Build: `cd android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a` (run `CI=1 npx expo prebuild --platform android --no-install` first if `app.json` or icons changed). Keep the same signing key so it installs over the old app.
2. Create a GitHub release (tag like `v1.0.1`) and attach the file named exactly `okere.apk`. `latest/download` resolves to the newest non-prerelease.
3. Update the version and size in the hero's `release-note` in `index.html`.

## Images

`assets/` is generated from the app's art in `assets/okere/` (owner-made brand art, MIT with the repo): each sprite trimmed to its alpha bounds and resized to 260px wide (hero 560px), exported as WebP + PNG with Pillow. `og.jpg` is the logo plus the Proud sprite on 1200x630. Favicons, `icon-192.png`/`icon-512.png` (used by `site.webmanifest`) and the touch icon come from `assets/icon.png`.
