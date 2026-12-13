# RSVP setup (Google Sheet + Apps Script)

The RSVP form on the website saves replies into a private Google Sheet that you own. A small script attached to that
sheet (`Code.gs`) answers the website. No coding needed, just copy and paste. Allow about 20 minutes.

Until you finish these steps the website form runs in **preview mode** with fake sample guests ("Alex Sample",
"Taylor Example") and saves nothing.

## 1. Create the Google Sheet

1. Go to https://sheets.google.com and create a new blank spreadsheet.
2. Name it something like **Wedding RSVPs**. Keep it private (do not share it publicly).

## 2. Add the script

1. In the sheet, open **Extensions > Apps Script**. A new tab opens with a file called `Code.gs`.
2. Delete everything in that file, then paste in the entire contents of `rsvp-backend/Code.gs` from this project.
3. Click the **Save** icon.
4. In the toolbar, pick **setup** from the function drop-down and click **Run**.
5. Google asks for permission the first time. Click **Review permissions**, choose your account. If you see
   "Google hasn't verified this app", click **Advanced > Go to (project name) (unsafe)**. This is your own
   script, so this is expected. Click **Allow**.
6. Go back to the sheet: you now have three tabs, **Guests**, **Responses** and **History**, each with headers.

## 3. Add your guests

Fill in the **Guests** tab, one row per person:

| Column | What to put |
| --- | --- |
| A PartyID | The same code for everyone on one invitation, e.g. `P001` for a couple. |
| B FirstName | First name, as printed on the invitation. |
| C LastName | Last name, as printed on the invitation. |
| D GuestID | Optional. Leave blank and it is filled in automatically (see tip below). |
| E onward | Spare columns (Email, Phone, Address, Group, Notes). The website never shows these. |

Everyone with the same PartyID RSVPs together. There are no plus-ones: only the people listed can be answered for.

To import your Zola guest list instead of typing it, follow `IMPORT.md`.

**Tip:** after adding guests, and before any RSVPs come in, pick **fillGuestIds** in the Apps Script function
drop-down and click **Run**. It writes a permanent GuestID into every blank cell in column D, so sorting the sheet
later can never mix up replies. If you add more guests later, run it again.

## 4. Publish the script as a web app

1. In Apps Script, click **Deploy > New deployment**.
2. Click the gear icon next to "Select type" and choose **Web app**.
3. Description: `RSVP`. **Execute as: Me**. **Who has access: Anyone**.
4. Click **Deploy** (approve permissions again if asked).
5. Copy the **Web app URL**. It ends in `/exec`.

## 5. Connect the website

1. Open `src/config.ts` in this project.
2. Paste the URL between the quotes: `export const RSVP_ENDPOINT = 'https://script.google.com/macros/s/.../exec';`
3. Rebuild (`npm run build`) and deploy the site as usual. The "Preview mode" banner disappears.

## 6. Test it

1. Paste the URL plus `?action=lookup&first=Alex&last=Sample` into your browser (use a real guest name from your
   sheet). You should see something like `{"ok":true,"matches":[...]}` for a real guest, or `{"ok":true,"matches":[]}`
   for an unknown name.
2. On the website, look yourself up, RSVP, and check that a row appears in the **Responses** tab.
3. Delete your test rows from **Responses** and **History** afterwards if you like.

## 7. Changing the script later

If you edit `Code.gs` (for example to change meal options), saving is not enough. Go to **Deploy > Manage
deployments**, click the pencil icon, set **Version: New version**, and click **Deploy**. The URL stays the same.
(Do not use "New deployment" again, which would create a different URL.)

To change meal options, update both `MEAL_OPTIONS` at the top of `Code.gs` and `MEAL_OPTIONS` in `src/config.ts`,
redeploy the script as above, then rebuild the website.

## Seeing and exporting replies

- **Responses** tab: one current row per guest. If a guest replies again, their row is updated in place, so the latest
  reply always counts.
- **History** tab: every submission ever made, in order, for reference.
- To export: **File > Download > Comma-separated values (.csv)** while on the Responses tab. Use a filter
  (**Data > Create a filter**) on the Attending or Meal column to count meals for the caterer.

## Privacy notes

- Keep the Google Sheet itself private. Only the script is public, and it only does two things: look up one name,
  and save a reply.
- A lookup returns only the people on the matching invitation (at most 5 invitations for very common names),
  never the full guest list, and never emails, phones or addresses.
- The script rejects replies for anyone not on the invitation and meal choices that are not on the list.
- Repeated lookups of the same name are lightly rate-limited.
- The guest list is never stored in the website code or in this project's files. Guest CSV files in
  `rsvp-backend/` are ignored by git, so they are never committed.
