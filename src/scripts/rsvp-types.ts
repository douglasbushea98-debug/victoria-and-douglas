// Shapes shared by the RSVP front end and the Apps Script backend contract.

export interface Member {
  id: string;
  firstName: string;
  lastName: string;
}

export interface ExistingResponse {
  id: string;
  attending: boolean;
  meal: string;
  dietary: string;
}

export interface Party {
  partyId: string;
  members: Member[];
  existing: ExistingResponse[] | null;
  song: string;
  message: string;
}

export interface LookupResult {
  ok: boolean;
  matches?: Party[];
  error?: string;
}

export interface SubmitPayload {
  action: 'submit';
  partyId: string;
  responses: ExistingResponse[];
  song: string;
  message: string;
}

export interface SubmitResult {
  ok: boolean;
  error?: string;
}
