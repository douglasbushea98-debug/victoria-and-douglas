# Importing the Zola guest list

`import-zola-csv.mjs` turns a Zola guest-list export into a file you can paste straight into the **Guests** tab.
It needs Node.js (already installed if you can build this website) and nothing else.

## 1. Export from Zola

In Zola, open your **Guest List** and use the export / download option to get a CSV file. Save it into the
`rsvp-backend/` folder, e.g. `rsvp-backend/zola-guests.csv`. (CSV files in this folder are ignored by git, so your
guest list is never committed.)

## 2. Convert it

From the project folder run:

```bash
node rsvp-backend/import-zola-csv.mjs rsvp-backend/zola-guests.csv
```

This writes `rsvp-backend/guests-import.csv` with the columns
`PartyID, FirstName, LastName, GuestID, Email, Phone, Address, Group, Notes`, and prints a summary:
number of parties, guests, solo parties, anyone skipped as not invited, and warnings.

How it works:

- **Parties** come from Zola's household column. It looks (case-insensitively) for a column named
  `Household`, `Party`, `Group`, `Household Name`, `Party Name` or `Invite Group`. If there is none, people with the
  same last name and the same address become one party; anyone else is their own party.
- **Names**: uses `First Name` / `Last Name` columns, or splits a single `Name` column (first word = first name, the
  rest = last name; multi-word names are listed so you can double-check them).
- Rows with an `Invited` column set to `No` are skipped.
- Rows with a **blank last name** are flagged. Guests look themselves up by first and last name, so fill these in.

To try it without real data: `node rsvp-backend/import-zola-csv.mjs rsvp-backend/sample-zola-export.csv`
(fake names only).

## 3. Check it

Open `guests-import.csv` in Excel, Numbers or Google Sheets and skim it: are couples and families in the same
PartyID? Are names spelled the way they appear on the invitations? Fix anything here before importing.

## 4. Put it in the Guests sheet

1. Open your RSVP Google Sheet and click the **Guests** tab.
2. **File > Import > Upload**, choose `guests-import.csv`.
3. Import location: **Replace current sheet**. Separator: **Comma**. Untick "Convert text to numbers, dates and
   formulas". Click **Import data**.
4. Check that row 1 still has the headers `PartyID, FirstName, LastName, GuestID, ...`.

GuestIDs are already filled in by the import, so you do not need to run `fillGuestIds` for these rows.
Do this import **before** RSVPs start coming in. Re-importing later replaces the Guests tab; that is fine as long as the
PartyIDs and GuestIDs stay the same, but the safest approach once replies exist is to add new guests by hand.

When you are done, you can delete `guests-import.csv` and the Zola export from your computer if you like.
