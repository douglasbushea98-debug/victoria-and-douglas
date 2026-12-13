// Site-wide settings for the on-site RSVP.

/**
 * Google Apps Script web app URL (ends in /exec). See rsvp-backend/SETUP.md.
 * Leave empty to run the RSVP form in DEMO MODE with fake sample parties.
 */
export const RSVP_ENDPOINT = '';

/** Meal choices offered to attending guests. Edit this list to change the options. */
export const MEAL_OPTIONS: readonly string[] = ['Chicken', 'Steak'];

/** RSVP deadline, as shown to guests. */
export const RSVP_DEADLINE = 'September 30, 2027';

/** Only Zola link left on the site. */
export const REGISTRY_URL = 'https://www.zola.com/wedding/victoriaanddouglas2027/registry';
