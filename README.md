# Victoria & Douglas · Wedding Website

Single-page wedding site built with Astro 5, Tailwind CSS v4 and GSAP (ScrollTrigger). Fonts are self-hosted via `@fontsource`.

## Develop

```bash
npm install      # install dependencies
npm run dev      # start the dev server at http://localhost:4321
npm run build    # build the static site into dist/
npm run preview  # preview the production build locally
```

## Deploy to Cloudflare Pages

The site is fully static and is served from the domain root (`site` is set to `https://victoriaanddouglas.pages.dev` in `astro.config.mjs`, with no `base`).

**Option A: Git integration**
1. Push this folder to a Git repository.
2. In the Cloudflare dashboard go to Workers & Pages > Create > Pages > Connect to Git.
3. Framework preset: Astro. Build command: `npm run build`. Build output directory: `dist`.

**Option B: Direct upload**
1. Run `npm run build`.
2. Upload the `dist/` folder in Workers & Pages > Create > Pages > Upload assets, or run `npx wrangler pages deploy dist`.

## Privacy / QR code

The site is private-ish: every page carries `<meta name="robots" content="noindex, nofollow">` and `public/robots.txt` disallows all crawlers, and no links to it are published anywhere. Guests reach it only through the QR code on the invitation. The QR code will point to the FINAL URL once deployed (for example `https://victoriaanddouglas.pages.dev`), so generate it only after the deployment URL is settled. The site stays at the domain root (no sub-path).

## RSVP

RSVPs happen on the site itself (the "Kindly Reply" section, `#rsvp`). The front end is `src/scripts/rsvp.ts`; settings (endpoint, meal options, deadline) live in `src/config.ts`. The backend is a Google Apps Script attached to a private Google Sheet: see `rsvp-backend/SETUP.md`, and `rsvp-backend/IMPORT.md` to import the Zola guest list.

While `RSVP_ENDPOINT` in `src/config.ts` is empty, the form runs in **preview mode** with two fake sample parties (try "Alex Sample" or "Taylor Example") and nothing is saved. The real guest list never ships in the site's JavaScript; it is only ever read one party at a time from the Apps Script. Guest CSV files in `rsvp-backend/` are git-ignored.

The only Zola link left on the site is the registry.

## Content still to fill in

Search the source for `TODO` to find placeholders: Our Story text and photos, cocktail hour and reception times, and hotel recommendations. Content lives in `src/pages/index.astro`; FAQ text is in `src/data/faq.ts`.
