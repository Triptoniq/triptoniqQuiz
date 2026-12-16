// Customer records, vouchers and voucher settings live in Supabase (see supabase/setup.sql),
// so every phone and the admin dashboard share the same data.
const URL_BASE = 'https://vlyjqgcsqowahdyivthz.supabase.co';
const KEY = 'sb_publishable_CFdBGHdfjhlp6F2NehKR1Q_XgN1Ma_F'; // public by design; the database rules protect the data
// The Traveller's form (Google Apps Script web app) that players fill in after the quiz.
export const FORM_URL = 'https://script.google.com/a/macros/triptoniq.com/s/AKfycbyMc1DgEH9YMdpXoACo8SqpF6x32IKpsPLY_8hTHAs5Kg2erb7EGTrjlWL7UPxeTrTE/exec';

// Where older versions kept records on each device. Only read so they can be uploaded.
const LOCAL_CUSTOMERS = 'triptoniq_customers';
const LOCAL_CONFIG = 'triptoniq_voucher_config';

export const CATEGORIES = { domestic: 'Domestic Holiday', international: 'International Holiday' };

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

async function request(path, { token, headers, ...options } = {}) {
  let res;
  try {
    res = await fetch(URL_BASE + path, {
      ...options,
      signal: AbortSignal.timeout(15000),
      headers: { apikey: KEY, 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }), ...headers },
    });
  } catch {
    throw new Error('Could not connect. Please check the internet and try again.');
  }
  const body = await res.json().catch(() => null); // writes return an empty body
  if (!res.ok) throw Object.assign(new Error(body?.message || body?.msg || 'Something went wrong. Please try again.'), { code: body?.code });
  return body;
}

/** Normalise a mobile number to digits (keeps a leading +) so duplicates are caught. */
export function cleanMobile(mobile) {
  return mobile.trim().replace(/[\s()-]/g, '');
}

export function isValidMobile(mobile) {
  return /^\+?\d{10,15}$/.test(cleanMobile(mobile));
}

/** Apps Script runs the form's HTML on a googleusercontent.com page; only messages from there are trusted. */
export function isFormOrigin(origin) {
  return /^https:\/\/[\w-]+(\.[\w-]+)*\.googleusercontent\.com$/.test(origin);
}

/** Random id for one game. Sending it again returns the same voucher, so retries are safe. */
export function newClaimId() {
  return [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** The database checks the claim, creates the code and saves the customer in one step. */
export async function issueVoucher({ id, preference, details, stats }) {
  try {
    return await request('/rest/v1/rpc/claim_voucher', {
      method: 'POST',
      body: JSON.stringify({ p: { ...details, ...stats, id, preference, mobile: cleanMobile(details.mobile) } }),
    });
  } catch (e) {
    // P0001 = a message written for the player in setup.sql. Anything else is technical.
    if (e.code && e.code !== 'P0001') throw new Error('Something went wrong. Please try again or ask our team for help.');
    throw e;
  }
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

// ---- Admin (signed in with a Supabase account; kept in memory only) ----
let session = null;

async function signIn(grantType, credentials) {
  const s = await request(`/auth/v1/token?grant_type=${grantType}`, { method: 'POST', body: JSON.stringify(credentials) });
  session = { token: s.access_token, refresh: s.refresh_token, expires: Date.now() + (s.expires_in - 60) * 1000 };
}

async function adminRequest(path, options) {
  if (!session) throw new Error('Please log in again.');
  if (Date.now() > session.expires) await signIn('refresh_token', { refresh_token: session.refresh });
  return request(path, { ...options, token: session.token });
}

export async function login(email, password) {
  await signIn('password', { email, password });
  if (!(await adminRequest('/rest/v1/admins?select=user_id')).length) {
    logout();
    throw new Error('This account is not an admin.');
  }
}

export function logout() {
  session = null;
}

/** All customers, newest first. Supabase returns at most 1000 rows per request. */
export async function loadCustomers() {
  const all = [];
  for (;;) {
    const page = await adminRequest(`/rest/v1/customers?order=playedAt.desc,id&limit=1000&offset=${all.length}`);
    all.push(...page);
    if (page.length < 1000) return all;
  }
}

/** Settings from the database, plus any saved on this device by the old version (cleared on save). */
export async function loadConfig() {
  const [{ config }] = await adminRequest('/rest/v1/settings?id=eq.1');
  const old = read(LOCAL_CONFIG, {});
  for (const cat of ['domestic', 'international']) { delete old[cat]?.terms; delete old[cat]?.terms4; } // outdated terms
  return {
    ...config,
    ...old,
    domestic: { ...config.domestic, ...old.domestic },
    international: { ...config.international, ...old.international },
  };
}

export async function saveConfig(config) {
  await adminRequest('/rest/v1/settings?id=eq.1', { method: 'PATCH', body: JSON.stringify({ config }) });
  localStorage.removeItem(LOCAL_CONFIG);
}

export const localCustomers = () => read(LOCAL_CUSTOMERS, []);

/** Upload records the old version left on this device. A backup copy stays on the device. */
export async function uploadLocalCustomers() {
  const columns = 'id,name,mobile,email,timeline,marketingConsent,score,correct,incorrect,skipped,voucherCategory,voucherCode,voucherValue,voucherTerms,expiresAt,playedAt';
  await adminRequest(`/rest/v1/customers?columns=${columns}`, {
    method: 'POST',
    headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
    body: JSON.stringify(localCustomers()),
  });
  localStorage.setItem(`${LOCAL_CUSTOMERS}_uploaded`, localStorage.getItem(LOCAL_CUSTOMERS));
  localStorage.removeItem(LOCAL_CUSTOMERS);
}
