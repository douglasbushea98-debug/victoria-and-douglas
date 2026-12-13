/**
 * Victoria & Douglas wedding RSVP backend (Google Apps Script web app).
 *
 * Paste this whole file into Extensions > Apps Script of your PRIVATE RSVP Google Sheet.
 * See SETUP.md for step-by-step instructions. No secrets and no guest data live in this file.
 *
 * Contract (used by src/scripts/rsvp.ts):
 *   GET  ?action=lookup&first=..&last=..
 *        -> {ok:true, matches:[{partyId, members:[{id, firstName, lastName}],
 *                               existing:[{id, attending, meal, dietary}] | null, song, message}]}
 *   POST (Content-Type text/plain) body {action:'submit', partyId, responses:[{id, attending, meal, dietary}], song, message}
 *        -> {ok:true}
 *   Errors -> {ok:false, error:'friendly message'}
 */

// Meal choices. Keep in sync with MEAL_OPTIONS in src/config.ts.
var MEAL_OPTIONS = ['Chicken', 'Steak'];

var GUESTS_SHEET = 'Guests';
var RESPONSES_SHEET = 'Responses';
var HISTORY_SHEET = 'History';

var GUEST_HEADERS = ['PartyID', 'FirstName', 'LastName', 'GuestID', 'Email', 'Phone', 'Address', 'Group', 'Notes'];
var RESPONSE_HEADERS = ['Timestamp', 'PartyID', 'GuestID', 'FirstName', 'LastName', 'Attending', 'Meal', 'Dietary', 'Song', 'Message'];

var MAX_MATCHES = 5;
var MIN_PREFIX = 3;
var RATE_LIMIT_PER_NAME = 20; // lookups of the same name...
var RATE_LIMIT_WINDOW_SEC = 600; // ...per 10 minutes
var MAX_LEN = { name: 80, dietary: 300, song: 200, message: 1500 };

/* ------------------------------------------------------------------ */
/* Setup helpers (run manually from the Apps Script editor)            */
/* ------------------------------------------------------------------ */

/** Creates the Guests, Responses and History sheets with headers if they are missing. Safe to run again. */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheet_(ss, GUESTS_SHEET, GUEST_HEADERS);
  ensureSheet_(ss, RESPONSES_SHEET, RESPONSE_HEADERS);
  ensureSheet_(ss, HISTORY_SHEET, RESPONSE_HEADERS);
}

/**
 * Optional: writes a permanent GuestID into every Guests row whose GuestID is blank
 * (PartyID-rowNumber). Run this once after importing guests and BEFORE any RSVPs come in,
 * so IDs never change if you later sort or insert rows.
 */
function fillGuestIds() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(GUESTS_SHEET);
  if (!sheet || sheet.getLastRow() < 2) return;
  var range = sheet.getRange(2, 1, sheet.getLastRow() - 1, 4);
  var values = range.getValues();
  for (var i = 0; i < values.length; i++) {
    var partyId = String(values[i][0]).trim();
    if (partyId && !String(values[i][3]).trim()) values[i][3] = partyId + '-' + (i + 2);
  }
  range.setValues(values);
}

function ensureSheet_(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

/* ------------------------------------------------------------------ */
/* Web app entry points                                                */
/* ------------------------------------------------------------------ */

function doGet(e) {
  try {
    var p = (e && e.parameter) || {};
    if (p.action === 'lookup') return json_(lookup_(p.first, p.last));
    return json_({ ok: true, service: 'rsvp' });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'Something went wrong on our side. Please try again in a moment.' });
  }
}

function doPost(e) {
  try {
    var body = {};
    try {
      body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    } catch (parseErr) {
      return json_({ ok: false, error: 'We could not read your reply.' });
    }
    if (body.action === 'submit') return json_(submit_(body));
    return json_({ ok: false, error: 'Unknown request.' });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'Something went wrong on our side. Please try again in a moment.' });
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ------------------------------------------------------------------ */
/* Lookup                                                              */
/* ------------------------------------------------------------------ */

/** trim, strip accents and punctuation, lowercase, collapse whitespace */
function normalize_(s) {
  return String(s == null ? '' : s)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function prefixMatch_(input, actual) {
  if (input.length < MIN_PREFIX || actual.length < MIN_PREFIX) return false;
  return actual.indexOf(input) === 0 || input.indexOf(actual) === 0;
}

function rateLimited_(key) {
  var cache = CacheService.getScriptCache();
  var k = 'rl:' + key.slice(0, 200);
  var n = Number(cache.get(k) || 0) + 1;
  cache.put(k, String(n), RATE_LIMIT_WINDOW_SEC);
  return n > RATE_LIMIT_PER_NAME;
}

/** Reads the Guests sheet into a list of {partyId, id, firstName, lastName}. */
function readGuests_() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(GUESTS_SHEET);
  if (!sheet || sheet.getLastRow() < 2) return [];
  var values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 4).getValues();
  var guests = [];
  for (var i = 0; i < values.length; i++) {
    var partyId = String(values[i][0]).trim();
    var firstName = String(values[i][1]).trim();
    var lastName = String(values[i][2]).trim();
    if (!partyId || (!firstName && !lastName)) continue;
    var id = String(values[i][3]).trim() || partyId + '-' + (i + 2);
    guests.push({ partyId: partyId, id: id, firstName: firstName, lastName: lastName });
  }
  return guests;
}

/** Latest response per GuestID from the Responses sheet. */
function readResponses_() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(RESPONSES_SHEET);
  var byId = {};
  if (!sheet || sheet.getLastRow() < 2) return byId;
  var values = sheet.getRange(2, 1, sheet.getLastRow() - 1, RESPONSE_HEADERS.length).getValues();
  for (var i = 0; i < values.length; i++) {
    var r = values[i];
    var id = String(r[2]).trim();
    if (!id) continue;
    var ts = r[0] instanceof Date ? r[0].getTime() : 0;
    if (byId[id] && byId[id].ts > ts) continue;
    byId[id] = {
      ts: ts,
      attending: String(r[5]).trim().toLowerCase() === 'yes',
      meal: unescapeCell_(r[6]),
      dietary: unescapeCell_(r[7]),
      song: unescapeCell_(r[8]),
      message: unescapeCell_(r[9]),
    };
  }
  return byId;
}

function lookup_(first, last) {
  var f = normalize_(first);
  var l = normalize_(last);
  if (!f || !l) return { ok: false, error: 'Please enter both your first and last name.' };
  if (rateLimited_(f + '|' + l)) {
    return { ok: false, error: 'Too many tries for that name. Please wait a few minutes and try again.' };
  }

  var guests = readGuests_();
  var exactParties = [];
  var partialParties = [];
  for (var i = 0; i < guests.length; i++) {
    var g = guests[i];
    if (normalize_(g.lastName) !== l) continue;
    var gf = normalize_(g.firstName);
    if (gf === f) {
      if (exactParties.indexOf(g.partyId) === -1) exactParties.push(g.partyId);
    } else if (prefixMatch_(f, gf)) {
      if (partialParties.indexOf(g.partyId) === -1) partialParties.push(g.partyId);
    }
  }
  var partyIds = exactParties.concat(partialParties.filter(function (p) { return exactParties.indexOf(p) === -1; }));
  partyIds = partyIds.slice(0, MAX_MATCHES);
  if (!partyIds.length) return { ok: true, matches: [] };

  var responses = readResponses_();
  var matches = partyIds.map(function (pid) {
    // Only the members of this matched party are returned, never the wider list.
    var members = guests.filter(function (g) { return g.partyId === pid; });
    var existing = [];
    var latest = null;
    members.forEach(function (m) {
      var r = responses[m.id];
      if (!r) return;
      existing.push({ id: m.id, attending: r.attending, meal: r.meal, dietary: r.dietary });
      if (!latest || r.ts > latest.ts) latest = r;
    });
    return {
      partyId: pid,
      members: members.map(function (m) { return { id: m.id, firstName: m.firstName, lastName: m.lastName }; }),
      existing: existing.length ? existing : null,
      song: latest ? latest.song : '',
      message: latest ? latest.message : '',
    };
  });
  return { ok: true, matches: matches };
}

/* ------------------------------------------------------------------ */
/* Submit                                                              */
/* ------------------------------------------------------------------ */

function clean_(v, max) {
  return String(v == null ? '' : v).replace(/\s+$/g, '').trim().slice(0, max);
}

// Stop text that starts with = + - @ from being treated as a spreadsheet formula.
function escapeCell_(s) {
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}
function unescapeCell_(v) {
  return String(v == null ? '' : v);
}

function submit_(body) {
  var partyId = String(body.partyId || '').trim();
  var responses = Array.isArray(body.responses) ? body.responses : [];
  if (!partyId || !responses.length) return { ok: false, error: 'Your reply was incomplete.' };

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: 'We are busy saving other replies.' };
  try {
    var members = readGuests_().filter(function (g) { return g.partyId === partyId; });
    if (!members.length) return { ok: false, error: 'We could not find your invitation.' };

    var byId = {};
    members.forEach(function (m) { byId[m.id] = m; });

    var seen = {};
    var rows = [];
    var now = new Date();
    var song = escapeCell_(clean_(body.song, MAX_LEN.song));
    var message = escapeCell_(clean_(body.message, MAX_LEN.message));

    for (var i = 0; i < responses.length; i++) {
      var r = responses[i] || {};
      var id = String(r.id || '').trim();
      var member = byId[id];
      if (!member) return { ok: false, error: 'Your reply included a guest who is not on this invitation.' };
      if (seen[id]) return { ok: false, error: 'Your reply listed a guest twice.' };
      seen[id] = true;
      if (typeof r.attending !== 'boolean') return { ok: false, error: 'Please answer for every guest.' };
      var meal = '';
      var dietary = '';
      if (r.attending) {
        meal = String(r.meal || '').trim();
        if (MEAL_OPTIONS.indexOf(meal) === -1) return { ok: false, error: 'Please choose a meal for every guest attending.' };
        dietary = escapeCell_(clean_(r.dietary, MAX_LEN.dietary));
      }
      rows.push([now, partyId, id, member.firstName, member.lastName, r.attending ? 'Yes' : 'No', meal, dietary, song, message]);
    }
    if (rows.length !== members.length) return { ok: false, error: 'Please answer for every guest on your invitation.' };

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var respSheet = ensureSheet_(ss, RESPONSES_SHEET, RESPONSE_HEADERS);
    var histSheet = ensureSheet_(ss, HISTORY_SHEET, RESPONSE_HEADERS);

    // Upsert: one current row per guest in Responses.
    var rowById = {};
    if (respSheet.getLastRow() >= 2) {
      var ids = respSheet.getRange(2, 3, respSheet.getLastRow() - 1, 1).getValues();
      for (var j = 0; j < ids.length; j++) {
        var gid = String(ids[j][0]).trim();
        if (gid) rowById[gid] = j + 2;
      }
    }
    rows.forEach(function (row) {
      var existingRow = rowById[row[2]];
      if (existingRow) {
        respSheet.getRange(existingRow, 1, 1, row.length).setValues([row]);
      } else {
        respSheet.appendRow(row);
      }
    });

    // History keeps every submission.
    histSheet.getRange(histSheet.getLastRow() + 1, 1, rows.length, RESPONSE_HEADERS.length).setValues(rows);
    SpreadsheetApp.flush();
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}
