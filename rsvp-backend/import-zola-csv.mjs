#!/usr/bin/env node
// Converts a Zola guest-list CSV export into guests-import.csv for the "Guests" sheet.
// Usage: node rsvp-backend/import-zola-csv.mjs path/to/zola-export.csv [output.csv]
// No dependencies. Output columns: PartyID, FirstName, LastName, GuestID, Email, Phone, Address, Group, Notes
// Guest CSVs in rsvp-backend/ are git-ignored; never commit real guest data.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const inputPath = process.argv[2];
if (!inputPath) {
  console.error('Usage: node rsvp-backend/import-zola-csv.mjs <zola-export.csv> [output.csv]');
  process.exit(1);
}
const outputPath = resolve(process.argv[3] ?? join(dirname(resolve(inputPath)), 'guests-import.csv'));

// ---------- CSV parsing (RFC 4180: quotes, escaped quotes, newlines in fields) ----------
function parseCsv(text) {
  text = text.replace(/^﻿/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += c;
  }
  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((v) => v.trim() !== ''));
}

function toCsvField(v) {
  const s = String(v ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

// ---------- Header detection ----------
const rows = parseCsv(readFileSync(inputPath, 'utf8'));
if (rows.length < 2) {
  console.error('The CSV has no guest rows.');
  process.exit(1);
}
const headers = rows[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, ' '));
const find = (...names) => {
  for (const n of names) {
    const i = headers.indexOf(n);
    if (i !== -1) return i;
  }
  return -1;
};

const col = {
  group: find('household', 'party', 'group', 'household name', 'party name', 'invite group'),
  first: find('first name', 'firstname', 'first', 'given name'),
  last: find('last name', 'lastname', 'last', 'surname', 'family name'),
  name: find('name', 'full name', 'guest name', 'guest'),
  email: find('email', 'email address', 'e-mail'),
  phone: find('phone', 'phone number', 'mobile', 'cell'),
  address: find('address', 'street address', 'address 1', 'address line 1', 'mailing address'),
  city: find('city'),
  state: find('state', 'state/province', 'province'),
  zip: find('zip', 'zip code', 'postal code', 'zip/postal code'),
  invited: find('invited', 'is invited', 'invite status'),
  notes: find('notes', 'note'),
};
if (col.first === -1 && col.name === -1) {
  console.error('Could not find a "First Name" or "Name" column. Headers seen: ' + rows[0].join(', '));
  process.exit(1);
}

const get = (r, i) => (i === -1 ? '' : (r[i] ?? '').trim());
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

// ---------- Build guests ----------
const guests = [];
const blankLast = [];
let skipped = 0;
const splitNames = [];
rows.slice(1).forEach((r, idx) => {
  const lineNo = idx + 2;
  const invited = get(r, col.invited).toLowerCase();
  if (['no', 'false', 'n', '0', 'not invited'].includes(invited)) {
    skipped++;
    return;
  }
  let first = get(r, col.first);
  let last = get(r, col.last);
  if (!first && !last && col.name !== -1) {
    const parts = get(r, col.name).split(/\s+/).filter(Boolean);
    first = parts.shift() ?? '';
    last = parts.join(' ');
    if (parts.length > 1) splitNames.push(`line ${lineNo}: first "${first}", last "${last}"`);
  }
  if (!first && !last) return;
  if (!last) blankLast.push(`line ${lineNo}: ${first}`);
  const addressParts = [get(r, col.address), get(r, col.city), [get(r, col.state), get(r, col.zip)].filter(Boolean).join(' ')].filter(Boolean);
  guests.push({
    lineNo,
    group: get(r, col.group),
    first,
    last,
    email: get(r, col.email),
    phone: get(r, col.phone),
    address: addressParts.join(', '),
    notes: get(r, col.notes),
  });
});

// ---------- Group into parties ----------
// 1) Zola household/party/group column; 2) same last name + same address; 3) one party per row.
const partyKeyOf = (g, i) => {
  if (col.group !== -1 && g.group) return 'g:' + norm(g.group);
  if (g.last && g.address) return 'la:' + norm(g.last) + '|' + norm(g.address);
  return 'row:' + i;
};
const partyIds = new Map();
let n = 0;
const out = guests.map((g, i) => {
  const key = partyKeyOf(g, i);
  if (!partyIds.has(key)) partyIds.set(key, 'P' + String(++n).padStart(3, '0'));
  return { ...g, partyId: partyIds.get(key) };
});
out.sort((a, b) => a.partyId.localeCompare(b.partyId) || a.lineNo - b.lineNo);

const counters = new Map();
const lines = [['PartyID', 'FirstName', 'LastName', 'GuestID', 'Email', 'Phone', 'Address', 'Group', 'Notes']];
for (const g of out) {
  const k = (counters.get(g.partyId) ?? 0) + 1;
  counters.set(g.partyId, k);
  lines.push([g.partyId, g.first, g.last, `${g.partyId}-${k}`, g.email, g.phone, g.address, g.group, g.notes]);
}
writeFileSync(outputPath, lines.map((l) => l.map(toCsvField).join(',')).join('\r\n') + '\r\n', 'utf8');

// ---------- Summary ----------
const solo = [...counters.values()].filter((c) => c === 1).length;
console.log(`Wrote ${outputPath}`);
console.log(`Grouping by: ${col.group !== -1 ? `"${rows[0][col.group].trim()}" column` : 'same last name + address (no household column found)'}`);
console.log(`Parties: ${counters.size}`);
console.log(`Guests:  ${out.length}`);
console.log(`Solo parties (1 guest): ${solo}`);
if (skipped) console.log(`Skipped (not invited): ${skipped}`);
if (splitNames.length) {
  console.log(`\nCHECK: ${splitNames.length} full name(s) had more than two words; the first word became the first name:`);
  splitNames.forEach((b) => console.log('  ' + b));
}
if (blankLast.length) {
  console.log(`\nWARNING: ${blankLast.length} row(s) have a blank last name. Guests look themselves up by first AND last name, so fill these in:`);
  blankLast.forEach((b) => console.log('  ' + b));
}
