// DEMO MODE ONLY. Loaded only when RSVP_ENDPOINT in src/config.ts is empty.
// These are fake sample parties so the form can be previewed. The real guest
// list lives only in the private Google Sheet and must never be added here.
import type { LookupResult, Party, SubmitPayload, SubmitResult } from './rsvp-types';

const DEMO_PARTIES: Party[] = [
  {
    partyId: 'DEMO-1',
    members: [
      { id: 'DEMO-1-1', firstName: 'Alex', lastName: 'Sample' },
      { id: 'DEMO-1-2', firstName: 'Jordan', lastName: 'Sample' },
    ],
    existing: null,
    song: '',
    message: '',
  },
  {
    partyId: 'DEMO-2',
    members: [{ id: 'DEMO-2-1', firstName: 'Taylor', lastName: 'Example' }],
    existing: null,
    song: '',
    message: '',
  },
];

// Same normalization as rsvp-backend/Code.gs.
function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function firstMatches(input: string, actual: string): boolean {
  if (input === actual) return true;
  if (input.length < 3 || actual.length < 3) return false;
  return actual.startsWith(input) || input.startsWith(actual);
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function demoLookup(first: string, last: string): Promise<LookupResult> {
  await wait(500);
  const f = normalize(first);
  const l = normalize(last);
  const matches = DEMO_PARTIES.filter((p) =>
    p.members.some((m) => normalize(m.lastName) === l && firstMatches(f, normalize(m.firstName))),
  ).slice(0, 5);
  return { ok: true, matches: structuredClone(matches) };
}

export async function demoSubmit(payload: SubmitPayload): Promise<SubmitResult> {
  await wait(600);
  // Kept in memory for this page view only, so a second lookup shows the prefill.
  const party = DEMO_PARTIES.find((p) => p.partyId === payload.partyId);
  if (party) {
    party.existing = payload.responses.map((r) => ({ ...r }));
    party.song = payload.song;
    party.message = payload.message;
  }
  return { ok: true };
}
