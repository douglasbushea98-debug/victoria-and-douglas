# Wedding website build brief: Victoria & Douglas

Build a custom, elegant, mobile-first single-page wedding website in THIS folder (C:\Users\dougl\Projects\wedding-site).
Stack (same as ..\website-demo-brisa-brava): Astro 5 + Tailwind CSS v4 (@tailwindcss/vite) + GSAP (ScrollTrigger). Static output.
Do NOT push, deploy, publish, create a git remote, or buy anything. No questions, just build.

## Deployment config
- It will later deploy to Cloudflare Pages at the domain ROOT (e.g. https://victoriaanddouglas.pages.dev). In astro.config.mjs set site: 'https://victoriaanddouglas.pages.dev' and NO base. Static output (dist/). No adapter needed.
- Add a short README.md explaining: npm install, npm run dev, npm run build, and how to deploy dist/ to Cloudflare Pages (build command "npm run build", output "dist").
- .gitignore: node_modules, dist, .astro, *.log, *.zip, *.done.

## Assets (already in ./assets-in/)
- hero.jpg (1600x930, couple on a grey beach, he kisses her forehead; subject in the left-center) and hero-square.jpg (700x700 crop of the same photo). Use these; copy into src/assets or public as appropriate and use Astro <Image>/<Picture> or optimized images.
- pins/pin1-4.jpg: the couple's Pinterest mood board. LOOK AT THEM for style only. Do not use them on the site.
- faq.md: the FAQ text. Use it VERBATIM (questions and answers exactly as written), except you may make the registry answer link to the registry section/URL.

## Design direction (from their pins)
Dark, romantic, vintage and candlelit. "Decadent romance" / moody botanical.
- Palette: deep burgundy/oxblood (#4A0E1A-ish, wine #6B1A28), near-black wine (#1A0A0E), olive and deep forest green (#556B2F / #1F3A2B), ivory/cream (#F4ECDF) and antique gold (#B89A5E). Accents: pomegranate red, grape purple.
- Contrast matters: the old Zola site had olive text on maroon and it was unreadable. Text on dark backgrounds must be ivory or light gold; text on ivory backgrounds must be burgundy/near-black. Never olive-on-burgundy or gold-on-ivory for body text. Aim for WCAG AA.
- Typography: an elegant calligraphy script for the names and a few accents (e.g. Pinyon Script, Great Vibes or similar), a high-contrast classic serif for headings (e.g. Cormorant Garamond or Playfair Display) with letter-spaced small caps labels, and a readable serif or clean sans for body. Self-host the fonts with @fontsource packages (no external CDNs).
- Motifs: ornate vintage frames (oval/cameo or arched frames with fine gold or ivory filigree lines, like a lace "Save the Date" card), thin gold rule dividers with a small flourish, subtle candlelight glow (soft radial warm gradients), very subtle paper/linen or velvet grain texture, optional delicate line-drawn botanical sprigs (olive branches, grapes, pomegranate) drawn as inline SVG. Keep it tasteful and restrained, not cluttered. No emoji.
- Mood: intimate, luxurious, candlelit evening. Alternate dark burgundy/wine sections with ivory "card stock" sections and maybe one deep green section for rhythm.

## Facts (do NOT invent anything beyond these)
- Couple: Victoria Ruse & Douglas BuShea (display as "Victoria & Douglas").
- Date: Friday, December 3, 2027. Ceremony 5:30 PM (America/New_York). Guests should arrive around 5:00 PM. Latecomers (after 5:30) are welcomed at cocktail hour instead of being seated.
- Venue: The Cocoplum Woman's Club, a historic 1926 Mediterranean Revival landmark with a red tile roof and a courtyard. 1375 Sunset Drive, Coral Gables, FL 33143. Ceremony and reception both there. Map link: https://www.google.com/maps/search/?api=1&query=The+Cocoplum+Woman%27s+Club+1375+Sunset+Drive+Coral+Gables+FL+33143
- Parking: in front of the building, street parking along the sides, and at the church right next door. Arrive a little early.
- Dress code: Formal. No white or white-adjacent colors (ivory, cream, champagne, very light pastels). Since the site itself uses ivory, phrase visuals so it is not confusing.
- Adults only (no kids). No plus-ones (only guests named on the invitation).
- RSVP by September 30, 2027. RSVP button links to https://www.zola.com/wedding/victoriaanddouglas2027/rsvp (opens in new tab).
- Registry on Zola: https://www.zola.com/wedding/victoriaanddouglas2027/registry (includes a Williams Sonoma registry and a honeymoon fund). Spell it "Williams Sonoma".
- Travel: airports are Miami International (MIA, about 20-25 minutes from Coral Gables) and Fort Lauderdale-Hollywood International (FLL, about 45-60 minutes). Hotels are NOT decided.

## Sections (single page, smooth-scroll anchor nav)
1. Sticky minimal nav (names monogram "V & D" + links; on mobile a clean hamburger/drawer). Include an RSVP button.
2. Hero: names in script, "are getting married" or similar, date "Friday, December 3, 2027", "Coral Gables, Florida", the couple photo inside an ornate frame, and a live countdown (days/hours/minutes/seconds) to 2027-12-03T17:30:00-05:00. RSVP CTA.
3. Welcome note: short, warm, generic welcome (no invented facts) + "RSVP by September 30, 2027".
4. Our Story: PLACEHOLDER. Elegant "Our story is coming soon" card with an HTML comment <!-- TODO: Our Story text from Douglas & Victoria --> and space for a couple of photos (placeholder frames with <!-- TODO: photos -->).
5. Schedule / The Details: Arrival 5:00 PM, Ceremony 5:30 PM, Cocktail Hour (immediately following the ceremony, time to come), Reception (time to come). Mark unknown times as "Details to come" with TODO comments.
6. Venue: name, short description (1926 Mediterranean Revival landmark, red tile roof, courtyard), address, "Get directions" map link, parking details. Optional decorative line illustration of an arched Mediterranean facade (SVG, simple).
7. Travel: MIA and FLL cards; "Hotel recommendations coming soon" placeholder with TODO comment.
8. Dress Code: Formal; no white or white-adjacent colors. Could show a small row of suggested jewel-tone swatches (burgundy, emerald/olive, black, navy, plum) labeled "Welcome" and a crossed-out row (white, ivory, cream, champagne, light pastels) labeled "Please avoid".
9. FAQ: accordion (accessible <details>/<summary> or ARIA), verbatim text from faq.md.
10. Registry: short line + button to the Zola registry (new tab).
11. RSVP: big closing section with RSVP button and deadline. Footer: "Victoria & Douglas · 12.03.2027" with a flourish.

## Motion
Tasteful GSAP ScrollTrigger reveals (fade/slide-up, gentle stagger, maybe a slow subtle parallax on the hero frame or a soft candle-glow pulse). Respect prefers-reduced-motion. Content must be visible even if JS fails (don't leave elements at opacity 0 without JS; set initial states from JS).

## Quality bar
- Mobile-first, looks great at 390px and 1440px. No horizontal overflow at 390px. Tap targets >= 44px.
- Semantic HTML, alt text, good meta (title "Victoria & Douglas · December 3, 2027", description, og:image using the hero photo), favicon (simple V&D monogram SVG).
- Run npm install and npm run build until it passes with no errors.
- When finished, write DONE to a file named run1.done.
