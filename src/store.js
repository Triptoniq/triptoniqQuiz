// Customer records, voucher settings and admin PIN — all kept in this device's LocalStorage.
// ponytail: single-device storage. If several stall devices must share one customer list,
// move these functions to a small backend; the rest of the app only calls this file.

const CUSTOMERS_KEY = 'triptoniq_customers';
const CONFIG_KEY = 'triptoniq_voucher_config';
const PIN_KEY = 'triptoniq_admin_pin';

export const CATEGORIES = { domestic: 'Domestic Holiday', international: 'International Holiday' };
export const TIMELINES = ['Within 1 month', 'Within 3 months', 'Within 6 months', 'Just exploring'];

// Defaults used until the admin saves their own values.
export const DEFAULT_CONFIG = {
  domestic: {
    prefix: 'TQD',
    value: '₹5,000 OFF', // all 5 correct
    value4: '₹2,500 OFF', // 4 of 5 correct
    validityDays: 90,
    terms: 'Valid on domestic holiday packages above ₹30,000. One voucher per booking. Not exchangeable for cash. Cannot be combined with other offers.',
    terms4: 'Valid on domestic holiday packages above ₹25,000. One voucher per booking. Not exchangeable for cash. Cannot be combined with other offers.',
  },
  international: {
    prefix: 'TQI',
    value: '₹10,000 OFF',
    value4: '₹4,000 OFF',
    validityDays: 90,
    terms: 'Valid on international holiday packages above ₹75,000. One voucher per booking. Not exchangeable for cash. Cannot be combined with other offers.',
    terms4: 'Valid on international holiday packages above ₹75,000. One voucher per booking. Not exchangeable for cash. Cannot be combined with other offers.',
  },
  whatsappEnabled: false,
  whatsappCountryCode: '91', // added to 10-digit mobile numbers
};

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function loadConfig() {
  const saved = read(CONFIG_KEY, {});
  return {
    ...DEFAULT_CONFIG,
    ...saved,
    domestic: { ...DEFAULT_CONFIG.domestic, ...saved.domestic },
    international: { ...DEFAULT_CONFIG.international, ...saved.international },
  };
}

export function saveConfig(config) {
  localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
}

export function loadCustomers() {
  return read(CUSTOMERS_KEY, []);
}

/** Normalise a mobile number to digits (keeps a leading +) so duplicates are caught. */
export function cleanMobile(mobile) {
  return mobile.trim().replace(/[\s()-]/g, '');
}

export function isValidMobile(mobile) {
  return /^\+?\d{10,15}$/.test(cleanMobile(mobile));
}

export function hasClaimed(mobile) {
  const m = cleanMobile(mobile).replace(/^\+?91(?=\d{10}$)/, '');
  return loadCustomers().some((c) => c.mobile.replace(/^\+?91(?=\d{10}$)/, '') === m);
}

// No 0/O/1/I so codes are easy to read out at the counter.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomCode(prefix) {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return `${prefix}-${[...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join('')}`;
}

/**
 * Create the voucher for a player and save the full customer record in one step.
 * The voucher category always comes from the chosen preference, and the code is
 * re-rolled until it matches no code issued before on this device.
 */
export function issueVoucher({ preference, details, stats }) {
  if (!CATEGORIES[preference]) throw new Error(`Unknown preference: ${preference}`);
  const config = loadConfig();
  const settings = config[preference];
  const customers = loadCustomers();
  const used = new Set(customers.map((c) => c.voucherCode));

  let code;
  do code = randomCode(settings.prefix);
  while (used.has(code));

  const now = new Date();
  const expiry = new Date(now);
  expiry.setDate(expiry.getDate() + Number(settings.validityDays));

  const record = {
    id: crypto.randomUUID?.() ?? String(now.getTime()),
    name: details.name.trim(),
    mobile: cleanMobile(details.mobile),
    email: details.email.trim(),
    timeline: details.timeline,
    marketingConsent: details.consent,
    score: stats.score,
    correct: stats.correct,
    incorrect: stats.incorrect,
    skipped: stats.skipped,
    voucherCategory: preference,
    voucherCode: code,
    // Tier set by correct answers: 5/5 = full value & terms, 4/5 = reduced value & its own terms.
    voucherValue: stats.correct >= 5 ? settings.value : settings.value4,
    voucherTerms: stats.correct >= 5 ? settings.terms : settings.terms4,
    expiresAt: expiry.toISOString(),
    playedAt: now.toISOString(),
  };
  localStorage.setItem(CUSTOMERS_KEY, JSON.stringify([...customers, record]));
  return record;
}

export function formatDate(iso, withTime = false) {
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    ...(withTime && { hour: '2-digit', minute: '2-digit' }),
  });
}

export function toCSV(rows) {
  const columns = [
    ['Date & Time', (r) => formatDate(r.playedAt, true)],
    ['Name', (r) => r.name],
    ['Mobile', (r) => r.mobile],
    ['Email', (r) => r.email],
    ['Score', (r) => r.score],
    ['Correct', (r) => r.correct],
    ['Incorrect', (r) => r.incorrect],
    ['Skipped', (r) => r.skipped],
    ['Voucher Category', (r) => CATEGORIES[r.voucherCategory]],
    ['Voucher Code', (r) => r.voucherCode],
    ['Voucher Value', (r) => r.voucherValue],
    ['Expiry', (r) => formatDate(r.expiresAt)],
    ['Travel Timeline', (r) => r.timeline],
    ['Marketing Consent', (r) => (r.marketingConsent ? 'Yes' : 'No')],
  ];
  // Quote every cell; a leading ' stops Excel treating =, +, -, @ as formulas.
  const cell = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const lines = [columns.map(([h]) => cell(h)).join(','), ...rows.map((r) => columns.map(([, f]) => cell(f(r))).join(','))];
  return '﻿' + lines.join('\r\n'); // BOM so Excel shows ₹ correctly
}

// ---- Admin PIN (stored only as a SHA-256 hash) ----
async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`triptoniq:${text}`));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export const hasAdminPin = () => !!localStorage.getItem(PIN_KEY);
export async function setAdminPin(pin) {
  localStorage.setItem(PIN_KEY, await sha256(pin));
}
export async function checkAdminPin(pin) {
  return (await sha256(pin)) === localStorage.getItem(PIN_KEY);
}
