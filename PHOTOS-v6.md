# Add baby photos to Our Story frames

In src/pages/index.astro, the Our Story section (#story) has two arched frames that currently say "Photo coming soon". Put the baby photos into them:
- LEFT frame: src/assets/victoria-baby.jpg (little girl in a pink dress), caption "Little Victoria".
- RIGHT frame: src/assets/douglas-baby.jpg (laughing toddler boy), caption "Little Douglas".
Use Astro's <Image> (astro:assets) to optimize: output webp (and/or jpg), width about 800px, good quality, lazy loading below the fold. Images should fill the arched frame (object-fit: cover), clipped to the same arch shape, and keep the frame's gold/ivory border.
Crop focus on faces with object-position: Victoria's face is around x 50%, y 30% of her photo; Douglas's face is around x 50%, y 40% of his photo. Adjust so both faces are well framed inside the arch (check screenshots mentally at desktop and mobile sizes).
Captions replace the "Photo coming soon" captions, in the site's script style (e.g. the script font used for names, burgundy/oxblood, a tasteful size) or an elegant serif italic; make them readable.
Add ONE short intro line, above the story or between/above the photos (place it where it looks best, e.g. centered under the "How it all began" heading or above the photo row): "Long before Sushi Maki, two little souls were already on their way to each other." Style it elegantly (serif italic or script, burgundy), readable.
Alt text: "Victoria as a little girl" and "Douglas as a toddler".
Remove the <!-- TODO: photos --> comments. Keep everything else on the site unchanged (story text, styling, RSVP, etc.). Mobile-first, no horizontal overflow at 390px. On mobile the two frames can stay side by side as now, with captions.
Run npm run build until it passes, then write DONE to run7.done. Do not push or deploy. No questions.
