import { EMAILS, TIPS } from './emails.js';

export const GAME_NAME = 'Phish Before Lunch';
export const ROUND_SIZE = 10;
export const ROUND_SECONDS = 60;
const LAUNCH = new Date(2026, 11, 1); // Day #1 = 1 Dec 2026 (local time)

export function todayKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function dayNumber(d = new Date()) {
  const start = new Date(LAUNCH.getFullYear(), LAUNCH.getMonth(), LAUNCH.getDate());
  const today = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.max(1, Math.round((today - start) / 86400000) + 1);
}

function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(arr, rand) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Same 10 emails for everyone on the same day; random ones for practice. */
export function buildRound(seed) {
  const rand = mulberry32(seed);
  const phishCount = 4 + Math.floor(rand() * 3); // 4 to 6 phish per round
  const phish = shuffle(EMAILS.filter((e) => e.phish), rand).slice(0, phishCount);
  const safe = shuffle(EMAILS.filter((e) => !e.phish), rand).slice(0, ROUND_SIZE - phishCount);
  return shuffle([...phish, ...safe], rand);
}

export const dailySeed = (n) => n * 7919 + 17;
export const tipForDay = (n) => TIPS[(n - 1) % TIPS.length];

export function rankFor(score) {
  if (score === 10) return { title: 'Chief Phishing Officer', emoji: '🏆' };
  if (score >= 8) return { title: 'Cyber-Savvy Manager', emoji: '🛡️' };
  if (score >= 6) return { title: 'Cautious Colleague', emoji: '🧐' };
  if (score >= 4) return { title: 'Reply-All Risk', emoji: '😬' };
  return { title: "IT's Favourite Ticket", emoji: '🎫' };
}

/* ---------- local storage (never throws) ---------- */
const KEY = 'pbl:v1';
export function loadStore() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || { days: {}, streak: 0, lastDay: 0, best: 0 };
  } catch {
    return { days: {}, streak: 0, lastDay: 0, best: 0 };
  }
}
export function saveDaily(store, day, result) {
  const next = { ...store, days: { ...store.days, [day]: result } };
  next.streak = store.lastDay === day - 1 ? store.streak + 1 : store.lastDay === day ? store.streak : 1;
  next.lastDay = day;
  next.best = Math.max(store.best || 0, result.score);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode */ }
  return next;
}
/** Streak shown on the home screen: drops to 0 if you skipped yesterday. */
export function liveStreak(store, today) {
  return store.lastDay >= today - 1 ? store.streak : 0;
}
