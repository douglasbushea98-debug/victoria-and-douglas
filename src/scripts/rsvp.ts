// On-site RSVP: lookup -> party form -> thank-you.
// Talks to the Google Apps Script web app at RSVP_ENDPOINT (see rsvp-backend/),
// or runs in demo mode with fake sample parties when RSVP_ENDPOINT is empty.
import { MEAL_OPTIONS, RSVP_DEADLINE, RSVP_ENDPOINT } from '../config';
import type { ExistingResponse, LookupResult, Party, SubmitPayload, SubmitResult } from './rsvp-types';

const DEMO = RSVP_ENDPOINT === '';
const TIMEOUT_MS = 20000;
const NETWORK_ERROR =
  'We could not reach the RSVP service just now. Please check your connection and try again in a moment.';

const app = document.getElementById('rsvp-app');
if (app) init(app);

function init(root: HTMLElement) {
  const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const steps = {
    lookup: q<HTMLElement>('[data-step="lookup"]'),
    choose: q<HTMLElement>('[data-step="choose"]'),
    notfound: q<HTMLElement>('[data-step="notfound"]'),
    party: q<HTMLElement>('[data-step="party"]'),
    thanks: q<HTMLElement>('[data-step="thanks"]'),
  };
  type StepName = keyof typeof steps;

  const status = q<HTMLElement>('[data-rsvp-status]');
  const lookupForm = q<HTMLFormElement>('[data-lookup-form]');
  const firstInput = q<HTMLInputElement>('#rsvp-first');
  const lastInput = q<HTMLInputElement>('#rsvp-last');
  const lookupError = q<HTMLElement>('[data-lookup-error]');
  const lookupBtn = q<HTMLButtonElement>('[data-lookup-submit]');
  const chooseList = q<HTMLElement>('[data-choose-list]');
  const partyMount = q<HTMLElement>('[data-party-mount]');
  const thanksMount = q<HTMLElement>('[data-thanks-mount]');

  if (DEMO) q<HTMLElement>('[data-demo-banner]').hidden = false;
  root.removeAttribute('data-nojs');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function announce(msg: string) {
    status.textContent = '';
    // Re-set on the next frame so repeated identical messages are re-announced.
    requestAnimationFrame(() => (status.textContent = msg));
  }

  function show(name: StepName) {
    (Object.keys(steps) as StepName[]).forEach((k) => (steps[k].hidden = k !== name));
    const heading = steps[name].querySelector<HTMLElement>('[data-step-heading]');
    const top = root.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight * 0.6) {
      root.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }
    heading?.focus({ preventScroll: true });
  }

  function setBusy(btn: HTMLButtonElement, busy: boolean, busyLabel: string) {
    if (busy) {
      btn.dataset.label = btn.textContent ?? '';
      btn.textContent = busyLabel;
      btn.disabled = true;
      btn.setAttribute('aria-busy', 'true');
    } else {
      btn.textContent = btn.dataset.label ?? btn.textContent;
      btn.disabled = false;
      btn.removeAttribute('aria-busy');
    }
  }

  // ---------- Network ----------
  async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(url, { ...init, signal: ctrl.signal, redirect: 'follow' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as T;
    } finally {
      clearTimeout(timer);
    }
  }

  async function lookup(first: string, last: string): Promise<LookupResult> {
    if (DEMO) {
      const demo = await import('./rsvp-demo');
      return demo.demoLookup(first, last);
    }
    const url = new URL(RSVP_ENDPOINT);
    url.searchParams.set('action', 'lookup');
    url.searchParams.set('first', first);
    url.searchParams.set('last', last);
    return fetchJson<LookupResult>(url.toString());
  }

  async function submit(payload: SubmitPayload): Promise<SubmitResult> {
    if (DEMO) {
      const demo = await import('./rsvp-demo');
      return demo.demoSubmit(payload);
    }
    // text/plain keeps this a "simple" request (no CORS preflight), which Apps Script requires.
    return fetchJson<SubmitResult>(RSVP_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
    });
  }

  // ---------- Helpers ----------
  function el<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    attrs: Record<string, string | boolean> = {},
    ...children: (Node | string | null | undefined | false)[]
  ): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === false) continue;
      if (k === 'class') node.className = String(v);
      else if (k === 'text') node.textContent = String(v);
      else node.setAttribute(k, v === true ? '' : String(v));
    }
    for (const c of children) {
      if (c === null || c === undefined || c === false) continue;
      node.append(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return node;
  }

  function joinNames(names: string[]): string {
    if (names.length <= 1) return names.join('');
    if (names.length === 2) return `${names[0]} & ${names[1]}`;
    return `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`;
  }

  // ---------- Step 1: lookup ----------
  function showLookupError(msg: string) {
    lookupError.textContent = msg;
    lookupError.hidden = !msg;
  }

  lookupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const first = firstInput.value.trim();
    const last = lastInput.value.trim();
    firstInput.removeAttribute('aria-invalid');
    lastInput.removeAttribute('aria-invalid');
    if (!first || !last) {
      if (!first) firstInput.setAttribute('aria-invalid', 'true');
      if (!last) lastInput.setAttribute('aria-invalid', 'true');
      const msg = 'Please enter both your first and last name.';
      showLookupError(msg);
      announce(msg);
      (!first ? firstInput : lastInput).focus();
      return;
    }
    showLookupError('');
    setBusy(lookupBtn, true, 'Searching...');
    announce('Looking up your invitation...');
    try {
      const result = await lookup(first, last);
      if (!result || !result.ok) {
        const msg = result?.error || NETWORK_ERROR;
        showLookupError(msg);
        announce(msg);
        return;
      }
      const matches = result.matches ?? [];
      if (matches.length === 0) {
        announce('');
        show('notfound');
      } else if (matches.length === 1) {
        openParty(matches[0]);
      } else {
        renderChoices(matches);
      }
    } catch {
      showLookupError(NETWORK_ERROR);
      announce(NETWORK_ERROR);
    } finally {
      setBusy(lookupBtn, false, '');
    }
  });

  root.querySelectorAll<HTMLButtonElement>('[data-restart]').forEach((b) =>
    b.addEventListener('click', () => restart(false)),
  );

  function restart(clear: boolean) {
    if (clear) lookupForm.reset();
    thanksMount.replaceChildren();
    partyMount.replaceChildren();
    showLookupError('');
    announce('');
    show('lookup');
    firstInput.focus({ preventScroll: true });
  }

  // ---------- Multiple matches ----------
  function renderChoices(matches: Party[]) {
    chooseList.replaceChildren(
      ...matches.map((p) =>
        el(
          'li',
          {},
          (() => {
            const b = el('button', { type: 'button', class: 'rsvp-choice-btn' }, `Party of: ${p.members.map((m) => m.firstName).join(', ')}`);
            b.addEventListener('click', () => openParty(p));
            return b;
          })(),
        ),
      ),
    );
    announce(`We found ${matches.length} invitations with that name.`);
    show('choose');
  }

  // ---------- Step 2: party form ----------
  function openParty(party: Party) {
    const existing = new Map<string, ExistingResponse>((party.existing ?? []).map((r) => [r.id, r]));
    const hasExisting = existing.size > 0;
    const names = joinNames(party.members.map((m) => m.firstName));

    const form = el('form', { class: 'rsvp-form', novalidate: true });
    const heading = el('h3', { class: 'rsvp-step-title', tabindex: '-1', 'data-step-heading': true, text: `Welcome, ${names}` });
    form.append(
      heading,
      el('p', { class: 'rsvp-deadline', text: `Kindly reply by ${RSVP_DEADLINE}` }),
    );
    if (hasExisting) {
      form.append(el('p', { class: 'rsvp-note', text: 'We already have a reply from you; you can update it below.' }));
    }
    form.append(
      el(
        'p',
        { class: 'rsvp-help' },
        party.members.length > 1
          ? 'Please let us know for each guest on your invitation.'
          : 'Please let us know if you can join us.',
      ),
    );

    type Row = {
      id: string;
      name: string;
      yes: HTMLInputElement;
      no: HTMLInputElement;
      meals: HTMLInputElement[];
      mealBox: HTMLElement;
      dietary: HTMLInputElement;
      attError: HTMLElement;
      mealError: HTMLElement;
      fieldset: HTMLFieldSetElement;
    };
    const rows: Row[] = [];

    party.members.forEach((m, i) => {
      const prev = existing.get(m.id);
      const fullName = `${m.firstName} ${m.lastName}`.trim();
      const attName = `rsvp-att-${i}`;
      const mealName = `rsvp-meal-${i}`;
      const attErrId = `rsvp-att-err-${i}`;
      const mealErrId = `rsvp-meal-err-${i}`;

      const radio = (name: string, value: string, label: string, checked: boolean, describedBy: string) => {
        const input = el('input', { type: 'radio', name, value, 'aria-describedby': describedBy, checked });
        return { input, label: el('label', { class: 'rsvp-option' }, input, el('span', { text: label })) };
      };

      const yes = radio(attName, 'yes', 'Joyfully accepts', prev?.attending === true, attErrId);
      const no = radio(attName, 'no', 'Regretfully declines', prev?.attending === false, attErrId);
      const attError = el('p', { class: 'rsvp-error', id: attErrId, hidden: true });

      const mealRadios = MEAL_OPTIONS.map((opt) => radio(mealName, opt, opt, prev?.attending === true && prev.meal === opt, mealErrId));
      const mealError = el('p', { class: 'rsvp-error', id: mealErrId, hidden: true });
      const dietaryId = `rsvp-diet-${i}`;
      const dietary = el('input', {
        type: 'text',
        id: dietaryId,
        class: 'rsvp-input',
        maxlength: '300',
        autocomplete: 'off',
      });
      dietary.value = prev?.attending ? prev.dietary ?? '' : '';

      const mealBox = el(
        'div',
        { class: 'rsvp-meal', hidden: prev?.attending !== true },
        el(
          'fieldset',
          { class: 'rsvp-subfieldset' },
          el('legend', { class: 'rsvp-label' }, 'Meal choice ', el('span', { class: 'rsvp-req', text: '(required)' })),
          el('div', { class: 'rsvp-options' }, ...mealRadios.map((r) => r.label)),
          mealError,
        ),
        el(
          'div',
          { class: 'rsvp-field' },
          el('label', { class: 'rsvp-label', for: dietaryId }, 'Dietary restrictions or allergies ', el('span', { class: 'rsvp-opt', text: '(optional)' })),
          dietary,
        ),
      );

      const fieldset = el(
        'fieldset',
        { class: 'rsvp-guest' },
        el('legend', { class: 'rsvp-guest-name', text: fullName }),
        el('div', { class: 'rsvp-options', role: 'radiogroup', 'aria-label': `Will ${m.firstName} attend?` }, yes.label, no.label),
        attError,
        mealBox,
      );

      const row: Row = {
        id: m.id,
        name: fullName,
        yes: yes.input,
        no: no.input,
        meals: mealRadios.map((r) => r.input),
        mealBox,
        dietary,
        attError,
        mealError,
        fieldset,
      };
      const onAtt = () => {
        row.mealBox.hidden = !row.yes.checked;
        row.attError.hidden = true;
        if (!row.yes.checked) {
          row.mealError.hidden = true;
          row.meals.forEach((x) => x.removeAttribute('aria-invalid'));
        }
        row.yes.removeAttribute('aria-invalid');
        row.no.removeAttribute('aria-invalid');
      };
      yes.input.addEventListener('change', onAtt);
      no.input.addEventListener('change', onAtt);
      row.meals.forEach((r) =>
        r.addEventListener('change', () => {
          row.mealError.hidden = true;
          row.meals.forEach((x) => x.removeAttribute('aria-invalid'));
        }),
      );
      rows.push(row);
      form.append(fieldset);
    });

    const song = el('input', { type: 'text', id: 'rsvp-song', class: 'rsvp-input', maxlength: '200', autocomplete: 'off' });
    song.value = party.song ?? '';
    const message = el('textarea', { id: 'rsvp-message', class: 'rsvp-input rsvp-textarea', rows: '4', maxlength: '1500' });
    message.value = party.message ?? '';

    const formError = el('p', { class: 'rsvp-error rsvp-form-error', hidden: true });
    const sendBtn = el('button', { type: 'submit', class: 'btn btn-wine rsvp-submit', text: 'Send RSVP' });

    form.append(
      el(
        'div',
        { class: 'rsvp-extras' },
        el(
          'div',
          { class: 'rsvp-field' },
          el('label', { class: 'rsvp-label', for: 'rsvp-song' }, 'Song request ', el('span', { class: 'rsvp-opt', text: '(optional)' })),
          song,
        ),
        el(
          'div',
          { class: 'rsvp-field' },
          el('label', { class: 'rsvp-label', for: 'rsvp-message' }, 'A note for the couple ', el('span', { class: 'rsvp-opt', text: '(optional)' })),
          message,
        ),
      ),
      formError,
      el(
        'div',
        { class: 'rsvp-actions' },
        sendBtn,
        (() => {
          const b = el('button', { type: 'button', class: 'rsvp-link', text: 'Not you? Search again' });
          b.addEventListener('click', () => restart(true));
          return b;
        })(),
      ),
    );

    let validationShown = false;
    form.addEventListener('change', () => {
      if (!validationShown) return;
      const count = rows.filter((r) => (!r.yes.checked && !r.no.checked) || (r.yes.checked && !r.meals.some((m) => m.checked))).length;
      if (count === 0) {
        formError.hidden = true;
        validationShown = false;
        return;
      }
      formError.textContent = count === 1 ? 'Almost there! One answer still needs a reply.' : `Almost there! ${count} answers still need a reply.`;
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      formError.hidden = true;
      validationShown = false;
      let firstInvalid: HTMLElement | null = null;
      let count = 0;
      for (const r of rows) {
        r.attError.hidden = true;
        r.mealError.hidden = true;
        if (!r.yes.checked && !r.no.checked) {
          r.attError.textContent = `Please let us know if ${r.name.split(' ')[0]} can make it.`;
          r.attError.hidden = false;
          r.yes.setAttribute('aria-invalid', 'true');
          r.no.setAttribute('aria-invalid', 'true');
          firstInvalid ??= r.yes;
          count++;
        } else if (r.yes.checked && !r.meals.some((m) => m.checked)) {
          r.mealError.textContent = `Please choose a meal for ${r.name.split(' ')[0]}.`;
          r.mealError.hidden = false;
          r.meals.forEach((m) => m.setAttribute('aria-invalid', 'true'));
          firstInvalid ??= r.meals[0];
          count++;
        }
      }
      if (firstInvalid) {
        const msg = count === 1 ? 'Almost there! One answer still needs a reply.' : `Almost there! ${count} answers still need a reply.`;
        formError.textContent = msg;
        formError.hidden = false;
        validationShown = true;
        announce(msg);
        firstInvalid.focus();
        return;
      }

      const responses: ExistingResponse[] = rows.map((r) => {
        const attending = r.yes.checked;
        return {
          id: r.id,
          attending,
          meal: attending ? r.meals.find((m) => m.checked)?.value ?? '' : '',
          dietary: attending ? r.dietary.value.trim() : '',
        };
      });
      const payload: SubmitPayload = {
        action: 'submit',
        partyId: party.partyId,
        responses,
        song: song.value.trim(),
        message: message.value.trim(),
      };

      setBusy(sendBtn, true, 'Sending...');
      announce('Sending your RSVP...');
      try {
        const res = await submit(payload);
        if (!res || !res.ok) {
          const msg = res?.error
            ? `Sorry, we could not save your reply: ${res.error} Please try again.`
            : NETWORK_ERROR;
          formError.textContent = msg;
          formError.hidden = false;
          announce(msg);
          return;
        }
        renderThanks(party, rows.map((r) => r.name), payload);
      } catch {
        const msg = `${NETWORK_ERROR} Your answers are still here.`;
        formError.textContent = msg;
        formError.hidden = false;
        announce(msg);
      } finally {
        setBusy(sendBtn, false, '');
      }
    });

    partyMount.replaceChildren(form);
    announce(hasExisting ? 'We found your invitation. We already have a reply from you; you can update it below.' : 'We found your invitation.');
    show('party');
  }

  // ---------- Step 3: thank-you ----------
  function renderThanks(party: Party, names: string[], payload: SubmitPayload) {
    const attendingCount = payload.responses.filter((r) => r.attending).length;
    const anyAttending = attendingCount > 0;
    const single = payload.responses.length === 1;
    const allAttending = attendingCount === payload.responses.length;
    const heading = el('h3', {
      class: 'rsvp-step-title',
      tabindex: '-1',
      'data-step-heading': true,
      text: anyAttending ? 'Thank you!' : 'Thank you for letting us know',
    });
    const lead = anyAttending
      ? `We are so happy ${single || !allAttending ? 'you' : 'you all'} will be celebrating with us. We cannot wait to see you on December 3, 2027!`
      : `We will miss ${single ? 'you' : 'you all'} dearly, and we are so grateful you let us know. You will be in our hearts on the day.`;

    const list = el(
      'ul',
      { class: 'rsvp-summary' },
      ...payload.responses.map((r, i) =>
        el(
          'li',
          {},
          el('span', { class: 'rsvp-summary-name', text: names[i] ?? party.members[i]?.firstName ?? '' }),
          el(
            'span',
            { class: 'rsvp-summary-detail' },
            r.attending ? `Joyfully accepts · ${r.meal}` : 'Regretfully declines',
            r.attending && r.dietary ? el('span', { class: 'block', text: `Dietary notes: ${r.dietary}` }) : null,
          ),
        ),
      ),
    );
    const extras = el('dl', { class: 'rsvp-summary-extras' });
    if (payload.song) extras.append(el('dt', { text: 'Song request' }), el('dd', { text: payload.song }));
    if (payload.message) extras.append(el('dt', { text: 'Your note' }), el('dd', { text: payload.message }));

    const again = el('button', {
      type: 'button',
      class: 'rsvp-link',
      text: 'Need to change something? Just look yourself up again and resubmit, the latest reply counts.',
    });
    again.addEventListener('click', () => restart(false));

    thanksMount.replaceChildren(
      heading,
      el('p', { class: 'rsvp-lead', text: lead }),
      DEMO ? el('p', { class: 'rsvp-note', text: 'Preview mode: this reply was not saved.' }) : null,
      el('h4', { class: 'rsvp-label rsvp-summary-title', text: 'Your reply' }),
      list,
      extras.childElementCount ? extras : null,
      el('p', { class: 'rsvp-again' }, again),
    );
    // Party data is no longer needed on screen.
    partyMount.replaceChildren();
    announce(anyAttending ? 'Thank you! Your RSVP has been received.' : 'Thank you for letting us know. Your RSVP has been received.');
    show('thanks');
  }
}
