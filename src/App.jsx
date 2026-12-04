import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EMAILS } from './emails.js';
import {
  GAME_NAME, ROUND_SIZE, ROUND_SECONDS, buildRound, dailySeed, dayNumber,
  liveStreak, loadStore, rankFor, saveDaily, tipForDay,
} from './game.js';
import { cardBlob, copy, drawCard, linkedInUrl, logEvent, shareText } from './share.js';

const byId = Object.fromEntries(EMAILS.map((e) => [e.id, e]));

export default function App() {
  const today = useMemo(() => dayNumber(), []);
  const [store, setStore] = useState(loadStore);
  const [screen, setScreen] = useState('home'); // home | play | result
  const [round, setRound] = useState(null); // { emails, practice }
  const [result, setResult] = useState(null);

  const start = (practice) => {
    const seed = practice ? Math.floor(Math.random() * 1e9) : dailySeed(today);
    setRound({ emails: buildRound(seed), practice });
    setScreen('play');
    logEvent(practice ? 'practice_start' : 'daily_start');
  };

  const finish = (answers, seconds, practice) => {
    const score = answers.filter((a) => a.correct).length;
    const r = { score, seconds, answers, practice };
    if (!practice) setStore((s) => saveDaily(s, today, r));
    setResult(r);
    setScreen('result');
    logEvent('finish', { score, practice });
    window.scrollTo(0, 0);
  };

  const todays = store.days[today];

  return (
    <div className="app">
      {screen === 'home' && (
        <Home
          day={today}
          streak={liveStreak(store, today)}
          todays={todays}
          onStart={() => start(false)}
          onPractice={() => start(true)}
          onSeeResult={() => { setResult(todays); setScreen('result'); }}
        />
      )}
      {screen === 'play' && round && (
        <Play key={round.emails.map((e) => e.id).join()} round={round} onDone={finish} onQuit={() => setScreen('home')} />
      )}
      {screen === 'result' && result && (
        <Result
          result={result}
          day={today}
          streak={liveStreak(store, today)}
          onPractice={() => start(true)}
          onHome={() => setScreen('home')}
        />
      )}
      <footer className="foot">
        All emails are fictional. No data leaves your device except anonymous visit counts.
      </footer>
    </div>
  );
}

/* ---------------- HOME ---------------- */
function Home({ day, streak, todays, onStart, onPractice, onSeeResult }) {
  return (
    <main className="home">
      <div className="logo" aria-hidden="true">🎣</div>
      <h1>{GAME_NAME}</h1>
      <p className="tag">Your inbox has {ROUND_SIZE} new emails. Some are phishing. You have {ROUND_SECONDS} seconds before lunch.</p>

      <ul className="how">
        <li><span>👀</span> Read each email: sender, subject, link.</li>
        <li><span>✅</span> Tap <b>Safe</b> if it's legit office life.</li>
        <li><span>🎣</span> Tap <b>Phish</b> if it's a scam.</li>
      </ul>

      {todays ? (
        <>
          <div className="done-box">
            You cleared today's inbox: <b>{todays.score}/10</b>
            <br />New inbox in <Countdown />
          </div>
          <button className="btn primary" onClick={onSeeResult}>See & share my result</button>
          <button className="btn ghost" onClick={onPractice}>Play a practice round</button>
        </>
      ) : (
        <button className="btn primary big" onClick={onStart} autoFocus>
          Open today's inbox #{day}
        </button>
      )}

      <p className="meta">
        Same inbox for everyone today. {streak > 0 && <>🔥 {streak}-day streak.</>}
      </p>
    </main>
  );
}

function Countdown() {
  const calc = () => {
    const now = new Date();
    const mid = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const s = Math.max(0, Math.floor((mid - now) / 1000));
    return `${Math.floor(s / 3600)}h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}m`;
  };
  const [t, setT] = useState(calc);
  useEffect(() => {
    const id = setInterval(() => setT(calc()), 30000);
    return () => clearInterval(id);
  }, []);
  return <b>{t}</b>;
}

/* ---------------- PLAY ---------------- */
function Play({ round, onDone, onQuit }) {
  const { emails, practice } = round;
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [feedback, setFeedback] = useState(null); // { correct, why, phish }
  const [left, setLeft] = useState(ROUND_SECONDS * 1000);
  const used = useRef(0);
  const last = useRef(performance.now());
  const doneRef = useRef(false);

  const end = useCallback((finalAnswers) => {
    if (doneRef.current) return;
    doneRef.current = true;
    const filled = emails.map((e, i) => finalAnswers[i] || { id: e.id, correct: false, timeout: true });
    onDone(filled, Math.max(1, Math.round(used.current / 1000)), practice);
  }, [emails, onDone, practice]);

  // timer runs only while an email is waiting for an answer
  useEffect(() => {
    if (feedback) return undefined;
    last.current = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      used.current += now - last.current;
      last.current = now;
      const remaining = ROUND_SECONDS * 1000 - used.current;
      setLeft(remaining);
      if (remaining <= 0) { clearInterval(id); end(answers); }
    }, 100);
    return () => clearInterval(id);
  }, [feedback, answers, end]);

  const email = emails[idx];

  const answer = (saysPhish) => {
    if (feedback || doneRef.current) return;
    const correct = saysPhish === email.phish;
    const next = [...answers, { id: email.id, correct }];
    setAnswers(next);
    setFeedback({ correct, why: email.why, phish: email.phish });
    if (navigator.vibrate && !correct) navigator.vibrate(80);
  };

  const advance = useCallback(() => {
    if (!feedback) return;
    if (idx + 1 >= emails.length) { end(answers); return; }
    setFeedback(null);
    setIdx((i) => i + 1);
  }, [feedback, idx, emails.length, end, answers]);

  // auto-advance on correct answers, wait for a tap on wrong ones so the lesson lands
  useEffect(() => {
    if (!feedback || !feedback.correct) return undefined;
    const t = setTimeout(advance, 1800);
    return () => clearTimeout(t);
  }, [feedback, advance]);

  // keyboard: P / ← = phish, S / → = safe, Enter / Space = next
  useEffect(() => {
    const onKey = (e) => {
      if (feedback && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); advance(); return; }
      if (feedback) return;
      const k = e.key.toLowerCase();
      if (k === 'p' || e.key === 'ArrowLeft') answer(true);
      if (k === 's' || e.key === 'ArrowRight') answer(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const secs = Math.max(0, Math.ceil(left / 1000));
  const pct = Math.max(0, (left / (ROUND_SECONDS * 1000)) * 100);
  const score = answers.filter((a) => a.correct).length;

  return (
    <main className="play">
      <div className="hud">
        <button className="link" onClick={onQuit} aria-label="Quit to home">✕</button>
        <span>{practice ? 'Practice' : 'Inbox'} {idx + 1}/{emails.length}</span>
        <span aria-label={`Score ${score}`}>⭐ {score}</span>
        <span className={secs <= 10 ? 'warn' : ''} aria-live="off">⏱ {secs}s</span>
      </div>
      <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={ROUND_SECONDS} aria-valuenow={secs} aria-label="Time left">
        <div style={{ width: pct + '%' }} className={secs <= 10 ? 'warn' : ''} />
      </div>

      <article className={'mail' + (feedback ? (feedback.correct ? ' ok' : ' bad') : '')} key={email.id}>
        <div className="from">
          <div className="avatar" aria-hidden="true">{email.name[0]}</div>
          <div>
            <div className="name">{email.name}</div>
            <div className="addr">&lt;{email.from}&gt;</div>
          </div>
        </div>
        <h2 className="subject">{email.subject}</h2>
        <p className="body">{email.body}</p>
        {email.link && (
          <div className="linkbox"><span aria-hidden="true">🔗</span> Link goes to: <code>{email.link}</code></div>
        )}
      </article>

      <div aria-live="assertive" className="sr">
        {feedback && `${feedback.correct ? 'Correct' : 'Wrong'}. This was ${feedback.phish ? 'phishing' : 'safe'}. ${feedback.why}`}
      </div>

      {feedback ? (
        <div className={'feedback ' + (feedback.correct ? 'ok' : 'bad')}>
          <div className="verdict">
            {feedback.correct ? '✔ Nice!' : '✘ Oops!'} It was {feedback.phish ? 'a phish 🎣' : 'safe ✅'}
          </div>
          <p>{feedback.why}</p>
          <button className="btn primary" onClick={advance} autoFocus>
            {idx + 1 >= emails.length ? 'See my score' : 'Next email →'}
          </button>
        </div>
      ) : (
        <div className="choices">
          <button className="btn phish" onClick={() => answer(true)}>🎣 Phish</button>
          <button className="btn safe" onClick={() => answer(false)}>✅ Safe</button>
        </div>
      )}
      <p className="hint">Keyboard: P = Phish, S = Safe. The clock pauses while you read feedback.</p>
    </main>
  );
}

/* ---------------- RESULT ---------------- */
function Result({ result, day, streak, onPractice, onHome }) {
  const { score, seconds, answers, practice } = result;
  const rank = rankFor(score);
  const data = { score, rank, day, answers, seconds, practice };
  const text = shareText(data);
  const tip = tipForDay(day);
  const [msg, setMsg] = useState('');
  const [img, setImg] = useState('');
  const misses = answers.filter((a) => !a.correct).map((a) => ({ ...byId[a.id], timeout: a.timeout }));

  useEffect(() => {
    setImg(drawCard(data).toDataURL('image/png'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [score, seconds, practice]);

  const flash = (m) => { setMsg(m); setTimeout(() => setMsg(''), 4000); };

  const shareLinkedIn = async () => {
    await copy(text);
    logEvent('share', { method: 'linkedin' });
    flash('Post text copied. If LinkedIn opens empty, just paste it.');
    window.open(linkedInUrl(text), '_blank', 'noopener');
  };

  const copyText = async () => {
    const ok = await copy(text);
    logEvent('share', { method: 'copy' });
    flash(ok ? 'Copied! Paste it anywhere.' : 'Could not copy. Select the text below instead.');
  };

  const shareImage = async () => {
    const blob = await cardBlob(data);
    const file = new File([blob], 'phish-before-lunch-score.png', { type: 'image/png' });
    logEvent('share', { method: 'image' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], text });
        return;
      } catch { /* user cancelled, fall back to download */ }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    await copy(text);
    flash('Image saved and post text copied. Attach the image to your LinkedIn post.');
  };

  return (
    <main className="result">
      <p className="kicker">{practice ? 'Practice round' : `Daily inbox #${day}`}</p>
      <div className="score">{score}<small>/10</small></div>
      <h1 className="rank">{rank.emoji} {rank.title}</h1>
      <p className="grid" aria-label={`${score} correct out of 10`}>
        {answers.map((a, i) => <span key={i} className={a.correct ? 'g' : 'r'} />)}
      </p>
      <p className="meta">Finished in {seconds}s{!practice && streak > 0 && <> · 🔥 {streak}-day streak</>}</p>

      <section className="share">
        <button className="btn linkedin big" onClick={shareLinkedIn}>Share on LinkedIn</button>
        <div className="row">
          <button className="btn ghost" onClick={shareImage}>🖼 Score card</button>
          <button className="btn ghost" onClick={copyText}>📋 Copy text</button>
        </div>
        <p className="toast" role="status">{msg}</p>
        {img && <img className="card" src={img} alt={`Score card: ${score} out of 10, ${rank.title}`} />}
      </section>

      <section className="lesson">
        <h2>💡 Today's 10-second lesson</h2>
        <h3>{tip.title}</h3>
        <p>{tip.text}</p>
      </section>

      {misses.length > 0 && (
        <section className="review">
          <h2>What you missed</h2>
          {misses.map((m) => (
            <div className="miss" key={m.id}>
              <div className="miss-head">
                <b>{m.subject}</b>
                <span className={m.phish ? 'pill red' : 'pill green'}>{m.phish ? 'Phish' : 'Safe'}</span>
              </div>
              <div className="addr">{m.name} &lt;{m.from}&gt;</div>
              <p>{m.timeout ? '⏱ Ran out of time. ' : ''}{m.why}</p>
            </div>
          ))}
        </section>
      )}

      <section className="again">
        {!practice && <p>New inbox in <Countdown />. Come back tomorrow to keep your streak.</p>}
        <button className="btn primary" onClick={onPractice}>Play a practice round</button>
        <button className="btn link" onClick={onHome}>Back to start</button>
      </section>
    </main>
  );
}
