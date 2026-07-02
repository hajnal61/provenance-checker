# Provenance checker — real C2PA verification

A minimal, working starting point that reads real C2PA content credentials
from files, entirely in the browser (nothing is uploaded to a server).

## Run it

```bash
npm install
npm run dev
```

Then open the local URL Vite prints (usually http://localhost:5173) and
drop a file onto the page.

## Getting a test file

Your own photos and screenshots almost certainly have no credential yet
(most content doesn't). To see a "verified" result, grab one of the
official C2PA test files, e.g.:

https://spec.c2pa.org/public-testfiles/image/jpeg/adobe-20220124-C.jpg

Save it locally and drop it onto the page.

## What this does and doesn't do yet

**Does:**
- Loads the official `@contentauth/c2pa-web` SDK (the actively maintained
  browser library from the Content Authenticity Initiative / Adobe)
- Reads any embedded C2PA manifest from a dropped file
- Shows whether the signature is valid, who/what signed it, and what
  actions were recorded
- Runs 100% client-side — good for privacy, and it's why this is worth
  building as a real page instead of a server-side tool

**Doesn't yet:**
- Check a URL directly (you'd need a small backend to fetch the remote
  file first, since browsers block most cross-origin fetches — CORS)
- Handle every file format C2PA supports (images are best-tested; video/
  audio/PDF need more testing)
- Look genuinely trustworthy to a random visitor — worth putting real
  design and copy effort in before showing this to anyone, using it as
  a reference for what "checking" actually feels like once it's real

## Where to go from here

1. Get this running locally and test it against a few real signed files
   and a few random unsigned ones, so you know what both paths look like
2. Open `src/main.js` — the `console.log('manifestStore:', ...)` line
   will show you the exact field names the installed SDK version returns;
   adjust the `active?.claimGenerator ?? active?.claim_generator` style
   fallbacks in `renderManifest()` to match precisely
3. Add URL support via a tiny backend (even a single serverless function
   that fetches a URL and returns the bytes) once file-checking works
4. Only then invest in visual design — get the real behavior solid first
