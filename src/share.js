import { track, pageview } from '@vercel/analytics';
import { GAME_NAME } from './game.js';

/**
 * Logs an event two ways:
 *  - track(): Vercel "custom events" (shown on paid plans)
 *  - a virtual page view like /e/share: shows up as a "page" on the FREE plan,
 *    so you can count plays and shares without paying.
 */
export function logEvent(name, props) {
  try { track(name, props); } catch { /* ignore */ }
  try { pageview({ route: `/e/${name}`, path: `/e/${name}` }); } catch { /* ignore */ }
}

export function siteUrl() {
  return window.location.origin + '/';
}

export function grid(answers) {
  return answers.map((a) => (a.correct ? '🟩' : '🟥')).join('');
}

export function shareText({ score, rank, day, answers, seconds, practice }) {
  const label = practice ? 'a practice round of' : `today's`;
  return [
    `I scored ${score}/10 on ${label} ${GAME_NAME}${practice ? '' : ` (#${day})`} and earned "${rank.title}" ${rank.emoji}`,
    `${grid(answers)} in ${seconds}s`,
    '',
    'Spot the phishing emails in a fake office inbox. Takes 60 seconds, no sign-up.',
    'Can you beat me? 👇',
    siteUrl(),
    '',
    '#CyberSecurityAwareness #PhishingAwareness',
  ].join('\n');
}

export function linkedInUrl(text) {
  return 'https://www.linkedin.com/feed/?shareActive=true&text=' + encodeURIComponent(text);
}

export async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  }
}

/* ---------- 1200x1200 result card drawn on canvas ---------- */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawCard({ score, rank, day, answers, seconds, practice }) {
  const S = 1200;
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  const font = (w, px) => `${w} ${px}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;

  // background
  const g = ctx.createLinearGradient(0, 0, S, S);
  g.addColorStop(0, '#0b1f3a');
  g.addColorStop(1, '#123d6b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);

  // header
  ctx.fillStyle = '#ffd166';
  ctx.font = font(800, 64);
  ctx.textAlign = 'center';
  ctx.fillText('🎣 ' + GAME_NAME, S / 2, 150);
  ctx.fillStyle = '#b8cbe6';
  ctx.font = font(500, 36);
  ctx.fillText(practice ? 'Practice round' : `Daily inbox #${day}`, S / 2, 215);

  // white card
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, 100, 280, 1000, 680, 40);
  ctx.fill();

  ctx.fillStyle = '#0b1f3a';
  ctx.font = font(900, 220);
  ctx.fillText(`${score}/10`, S / 2, 530);
  ctx.font = font(800, 60);
  ctx.fillText(`${rank.emoji} ${rank.title}`, S / 2, 640);

  // answer squares
  const sq = 64, gap = 18, total = answers.length * sq + (answers.length - 1) * gap;
  let x = (S - total) / 2;
  answers.forEach((a) => {
    ctx.fillStyle = a.correct ? '#1f9d55' : '#d64545';
    roundRect(ctx, x, 710, sq, sq, 12);
    ctx.fill();
    x += sq + gap;
  });
  ctx.fillStyle = '#4a5a70';
  ctx.font = font(500, 38);
  ctx.fillText(`Finished in ${seconds}s`, S / 2, 880);

  // footer
  ctx.fillStyle = '#ffffff';
  ctx.font = font(700, 44);
  ctx.fillText('Can you beat me? 60 seconds, no sign-up.', S / 2, 1060);
  ctx.fillStyle = '#ffd166';
  ctx.font = font(600, 40);
  ctx.fillText(window.location.host, S / 2, 1125);
  return c;
}

export function cardBlob(data) {
  return new Promise((resolve) => drawCard(data).toBlob((b) => resolve(b), 'image/png'));
}
