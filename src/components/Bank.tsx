'use client';

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import Link from 'next/link';
import { Check, ChevronLeft, Crown, Dices, GripVertical, Landmark, Minus, Play, Plus, RotateCcw, Undo2, UserPlus, X } from 'lucide-react';
import Confetti from 'react-confetti';
import { canBank, canRoll, replay, standings, undoTap, SAFE_ROLLS, type BankEvent, type BankGame, type BankPlayer, type Roll } from '@/lib/bank';
import css from './Bank.module.css';

const COLORS = ['#ffd166', '#ff8fab', '#7bdff2', '#b8f2a0', '#cdb4ff', '#ffb06b', '#8ecaff', '#f3a6ff', '#6ee7c8', '#ff9b85'];
const KEYS: Roll[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 'x2'];
const ROUND_PAUSE = 2000; // how long the end of a round shows before the next one starts
const STORE = 'bank-game-v1';

interface Saved { players: BankPlayer[]; rounds: number; game: BankGame | null }

function load(): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(STORE) ?? '') as Saved;
    if (Array.isArray(s.players) && s.rounds > 0) {
      if (s.game) replay(s.game); // throws if the saved game is unusable
      return s;
    }
  } catch {}
  return { players: [], rounds: 10, game: null };
}

export default function Bank() {
  const [saved, setSaved] = useState(load);
  const [stage, setStage] = useState<'welcome' | 'leaving' | 'setup'>(saved.game ? 'setup' : 'welcome');
  const logoRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch {}
  }, [saved]);

  const { players, rounds, game } = saved;
  const start = () => setSaved((s) => ({ ...s, game: { players: s.players, rounds: s.rounds, events: [] } }));

  if (!game) {
    return (
      <>
        {stage !== 'welcome' && (
          <Setup
            logoRef={logoRef}
            onBack={() => setStage('welcome')}
            players={players}
            rounds={rounds}
            onPlayers={(update) => setSaved((s) => ({ ...s, players: update(s.players) }))}
            onRounds={(update) => setSaved((s) => ({ ...s, rounds: Math.min(50, Math.max(1, update(s.rounds))) }))}
            onStart={start}
          />
        )}
        {stage !== 'setup' && (
          <Welcome logoRef={logoRef} leaving={stage === 'leaving'} onStart={() => setStage('leaving')} onGone={() => setStage('setup')} />
        )}
      </>
    );
  }

  return (
    <Table
      game={game}
      onEvents={(update) => setSaved((s) => (s.game ? { ...s, game: { ...s.game, events: update(s.game.events) } } : s))}
      onExit={() => setSaved((s) => ({ ...s, game: null }))}
      onAgain={start}
    />
  );
}

/* ───────────────────────── Welcome ───────────────────────── */

const PIPS: Record<number, [number, number][]> = {
  1: [[32, 32]],
  2: [[18, 18], [46, 46]],
  3: [[18, 18], [32, 32], [46, 46]],
  4: [[18, 18], [46, 18], [18, 46], [46, 46]],
  5: [[18, 18], [46, 18], [32, 32], [18, 46], [46, 46]],
  6: [[18, 18], [18, 32], [18, 46], [46, 18], [46, 32], [46, 46]],
};

function BigDie({ face, color, edge, ref }: { face: number; color: string; edge: string; ref: RefObject<SVGGElement | null> }) {
  return (
    <g ref={ref} className={css.die}>
      <rect y="7" width="64" height="64" rx="15" fill="#063c31" />
      <rect y="5" width="64" height="64" rx="15" fill={edge} />
      <rect width="64" height="64" rx="15" fill={color} />
      {PIPS[face].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="6.2" fill="#0b5d4b" />)}
    </g>
  );
}

/** Title screen. On start the dice roll away and the title lands on the setup logo underneath. */
function Welcome({ logoRef, leaving, onStart, onGone }: {
  logoRef: RefObject<HTMLSpanElement | null>;
  leaving: boolean;
  onStart: () => void;
  onGone: () => void;
}) {
  const [faces, setFaces] = useState([3, 4]);
  const screen = useRef<HTMLDivElement>(null);
  const white = useRef<SVGGElement>(null);
  const gold = useRef<SVGGElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const gone = useRef(onGone);
  useEffect(() => { gone.current = onGone; }, [onGone]);

  useLayoutEffect(() => {
    if (!leaving) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gone.current();
      return;
    }
    const from = title.current!.getBoundingClientRect();
    const to = logoRef.current!.getBoundingClientRect();
    const box = white.current!.getBoundingClientRect();
    const away = Math.max(190, (window.innerWidth * 90) / box.width); // in die units, clear of the widest screen
    const keep = { fill: 'both' as const };
    const roll = (x: number, spin: number): Keyframe[] => [
      { transform: 'none', easing: 'cubic-bezier(.3,0,.6,1)' },
      { transform: `translate(0px, -34px) rotate(${spin * 0.3}deg)`, offset: 0.28, easing: 'cubic-bezier(.5,0,.9,.6)' },
      { transform: `translate(${x}px, 110px) rotate(${spin}deg)` },
    ];
    const moves = [
      white.current!.animate(roll(-away, -400), { duration: 720, ...keep }),
      gold.current!.animate(roll(away, 400), { duration: 720, delay: 70, ...keep }),
      button.current!.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(24px)' }], { duration: 220, easing: 'ease-in', ...keep }),
      title.current!.animate(
        [{ transform: 'none' }, { transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.height / from.height})` }],
        { duration: 560, delay: 380, easing: 'cubic-bezier(.65,0,.2,1)', ...keep },
      ),
      screen.current!.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay: 900, easing: 'ease-out', ...keep }),
    ];
    const flip = setInterval(() => setFaces([1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)]), 90);
    moves[4].onfinish = () => gone.current();
    return () => {
      clearInterval(flip);
      for (const move of moves) move.cancel();
    };
  }, [leaving, logoRef]);

  return (
    <div ref={screen} className={`${css.screen} ${css.safe} ${leaving ? css.leaving : ''}`}>
      <div className={`${css.frame} ${css.hello}`}>
        <header className={css.top}>
          <Link href="/" className={css.icon} aria-label="Home"><X size={22} /></Link>
        </header>
        <svg className={css.dice} viewBox="0 0 390 540" aria-hidden="true">
          <g className={css.drop} style={{ animationDelay: '120ms' }}>
            <g transform="translate(296 388) rotate(14) scale(3.75) translate(-32 -32)"><BigDie ref={gold} face={faces[1]} color="#ffd166" edge="#d9a93a" /></g>
          </g>
          <g className={css.drop}>
            <g transform="translate(140 196) rotate(-13) scale(4.06) translate(-32 -32)"><BigDie ref={white} face={faces[0]} color="#fff" edge="#b5cfc7" /></g>
          </g>
        </svg>
        <h1 ref={title} className={css.title}>Bank</h1>
        <button ref={button} className={css.primary} disabled={leaving} style={leaving ? { opacity: 1 } : undefined} onClick={() => { buzz([12, 60, 12, 60, 20]); onStart(); }}>Start</button>
      </div>
    </div>
  );
}

/* ───────────────────────── Setup ───────────────────────── */

function Setup({ logoRef, onBack, players, rounds, onPlayers, onRounds, onStart }: {
  logoRef: RefObject<HTMLSpanElement | null>;
  onBack: () => void;
  players: BankPlayer[];
  rounds: number;
  onPlayers: (update: (p: BankPlayer[]) => BankPlayer[]) => void;
  onRounds: (update: (n: number) => number) => void;
  onStart: () => void;
}) {
  const [name, setName] = useState('');
  const [drag, setDrag] = useState<{ id: string; dy: number } | null>(null);
  const grab = useRef({ y: 0, index: 0, scroll: 0 });
  const listRef = useRef<HTMLUListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const ROW = 64;

  const add = () => {
    const clean = name.trim();
    if (!clean) return;
    onPlayers((list) => {
      const color = COLORS.find((c) => !list.some((p) => p.color === c)) ?? COLORS[list.length % COLORS.length];
      return [...list, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, name: clean, color }];
    });
    setName('');
    inputRef.current?.focus();
    requestAnimationFrame(() => listRef.current?.scrollTo({ top: 1e6, behavior: 'smooth' }));
  };

  const move = (id: string, to: number) =>
    onPlayers((list) => {
      const from = list.findIndex((p) => p.id === id);
      const target = Math.max(0, Math.min(list.length - 1, to));
      if (from < 0 || from === target) return list;
      const copy = [...list];
      copy.splice(target, 0, copy.splice(from, 1)[0]);
      return copy;
    });

  const onDrag = (clientY: number, id: string) => {
    const list = listRef.current;
    if (!list) return;
    const box = list.getBoundingClientRect();
    if (clientY < box.top + 40) list.scrollTop -= 10;
    else if (clientY > box.bottom - 40) list.scrollTop += 10;

    const travel = clientY - grab.current.y + (list.scrollTop - grab.current.scroll);
    const index = Math.max(0, Math.min(players.length - 1, grab.current.index + Math.round(travel / ROW)));
    move(id, index);
    // Offset from the row's new resting place, so it stays under the finger.
    setDrag({ id, dy: travel - (index - grab.current.index) * ROW });
  };

  return (
    <div className={`${css.screen} ${css.safe}`}>
      <div className={css.frame}>
        <header className={css.top}>
          <button className={css.icon} aria-label="Back" onClick={onBack}><ChevronLeft size={24} /></button>
        </header>

        <h1 className={css.logo}><Landmark size={40} strokeWidth={2.4} aria-hidden /><span ref={logoRef}>Bank</span></h1>

        <form className={css.add} onSubmit={(e) => { e.preventDefault(); add(); }}>
          <input
            ref={inputRef}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name"
            aria-label="Player name"
            maxLength={14}
            autoComplete="off"
            autoCapitalize="words"
            enterKeyHint="done"
          />
          <button type="submit" aria-label="Add player" disabled={!name.trim()}><Plus size={24} strokeWidth={3} /></button>
        </form>

        <ul className={css.lineup} ref={listRef}>
          {players.map((p, i) => {
            const held = drag?.id === p.id;
            return (
              <li
                key={p.id}
                className={`${css.seat} ${held ? css.held : ''}`}
                style={held ? { transform: `translateY(${drag.dy}px) scale(1.02)` } : undefined}
              >
                <span
                  role="button"
                  tabIndex={0}
                  aria-label={`Move ${p.name}`}
                  className={css.grip}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    grab.current = { y: e.clientY, index: i, scroll: listRef.current?.scrollTop ?? 0 };
                    setDrag({ id: p.id, dy: 0 });
                  }}
                  onPointerMove={(e) => held && onDrag(e.clientY, p.id)}
                  onPointerUp={() => setDrag(null)}
                  onPointerCancel={() => setDrag(null)}
                  onLostPointerCapture={() => setDrag(null)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowUp') { e.preventDefault(); move(p.id, i - 1); }
                    if (e.key === 'ArrowDown') { e.preventDefault(); move(p.id, i + 1); }
                  }}
                >
                  <GripVertical size={22} />
                </span>
                <span className={css.chip} style={{ background: p.color }}>{i + 1}</span>
                <span className={css.seatName}>{p.name}</span>
                <button className={css.remove} aria-label={`Remove ${p.name}`} onClick={() => onPlayers((list) => list.filter((x) => x.id !== p.id))}>
                  <X size={20} />
                </button>
              </li>
            );
          })}
        </ul>

        <footer className={css.setupFoot}>
          <div className={css.stepper}>
            <button aria-label="Fewer rounds" disabled={rounds <= 1} onClick={() => onRounds((n) => n - 1)}><Minus size={20} strokeWidth={3} /></button>
            <div><strong>{rounds}</strong><span>rounds</span></div>
            <button aria-label="More rounds" disabled={rounds >= 50} onClick={() => onRounds((n) => n + 1)}><Plus size={20} strokeWidth={3} /></button>
          </div>
          <button className={css.primary} disabled={players.length < 2} onClick={onStart}>
            <Play size={22} fill="currentColor" />Start
          </button>
        </footer>
      </div>
    </div>
  );
}

/* ───────────────────────── Game ───────────────────────── */

function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let gone = false;
    const request = async () => {
      if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
      try {
        const got = await navigator.wakeLock.request('screen');
        if (gone) got.release().catch(() => {});
        else lock = got;
      } catch {}
    };
    request();
    document.addEventListener('visibilitychange', request);
    return () => {
      gone = true;
      document.removeEventListener('visibilitychange', request);
      lock?.release().catch(() => {});
    };
  }, []);
}

function useCountUp(value: number) {
  const [shown, setShown] = useState(value);
  const current = useRef(value);
  useEffect(() => {
    const from = current.current;
    if (from === value) return;
    const began = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - began) / 350));
      current.current = Math.round(from + (value - from) * (1 - (1 - t) ** 3));
      setShown(current.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return shown;
}

/** Slides leaderboard rows to their new spot when the ranking changes. */
function useRankSlide(step: number) {
  const ref = useRef<HTMLUListElement>(null);
  const tops = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const seen = new Map<string, number>();
    for (const row of ref.current?.querySelectorAll<HTMLElement>('[data-id]') ?? []) {
      const id = row.dataset.id!;
      const was = tops.current.get(id);
      seen.set(id, row.offsetTop);
      // A row only counts as moved if it crossed others, not if the list resized around it.
      if (!calm && was !== undefined && Math.abs(was - row.offsetTop) > 20) {
        row.animate([{ transform: `translateY(${was - row.offsetTop}px)` }, { transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
    }
    tops.current = seen;
  }, [step]);
  return ref;
}

const buzz = (pattern: number | number[]) => { try { navigator.vibrate?.(pattern); } catch {} };
const now = () => Date.now();
const fmt = (n: number) => n.toLocaleString('en-US');

function Table({ game, onEvents, onExit, onAgain }: {
  game: BankGame;
  onEvents: (update: (e: BankEvent[]) => BankEvent[]) => void;
  onExit: () => void;
  onAgain: () => void;
}) {
  const { players, rounds, events } = game;
  const s = replay(game);
  const [tab, setTab] = useState<'roll' | 'bank'>('roll');
  const [picked, setPicked] = useState<string[]>([]);
  const [leaving, setLeaving] = useState(false);
  const lastTap = useRef(0);
  const boardRef = useRankSlide(events.length);
  const pot = useCountUp(s.pot);
  useWakeLock();

  const between = s.phase === 'between';
  useEffect(() => {
    if (!between) return;
    const timer = setTimeout(() => {
      lastTap.current = now(); // ignore a tap that lands just as the keys come back
      onEvents((list) => [...list, { t: 'next' }]);
    }, ROUND_PAUSE);
    return () => clearTimeout(timer);
  }, [between, game, onEvents]);

  const live = s.rolls >= SAFE_ROLLS;
  const top = Math.max(...players.map((p) => s.scores[p.id]));
  const up = players[s.turn];
  const last = events[events.length - 1];
  const choices = picked.filter((id) => canBank(s, id));

  const send = (e: BankEvent) => {
    // A stray double tap should never count as two rolls.
    const at = now();
    if (at - lastTap.current < 300) return;
    lastTap.current = at;
    onEvents((list) => [...list, e]);
    setPicked([]);
    setTab('roll');
  };

  const roll = (v: Roll) => {
    if (!canRoll(s, v)) return;
    if (live && v === 7) buzz([80, 40, 160]);
    else buzz(v === 'x2' ? [20, 30, 20] : 12);
    send({ t: 'roll', v });
  };

  const undo = () => {
    lastTap.current = 0;
    onEvents(undoTap);
    setPicked([]);
    setTab('roll');
  };

  if (s.phase === 'done') return <Results players={players} scores={s.scores} onUndo={undo} onAgain={onAgain} onEdit={onExit} />;

  const mood = s.busted ? css.bust : between ? css.gold : live ? css.hot : css.safe;

  let pop = '';
  if (last?.t === 'roll' && !s.busted) {
    pop = last.v === 'x2' ? '×2' : `+${last.v === 7 ? 70 : last.v}`;
  }

  return (
    <div className={`${css.screen} ${mood}`}>
      <div className={`${css.frame} ${css.table}`}>
        <header className={css.top}>
          <button className={css.icon} aria-label="End game" onClick={() => setLeaving(true)}><X size={22} /></button>
          <span className={css.round} aria-label={`Round ${s.round} of ${rounds}`}>{s.round}<i>/{rounds}</i></span>
          <button className={css.icon} aria-label="Undo" disabled={!events.length} onClick={undo}><Undo2 size={22} /></button>
        </header>

        <section className={css.pot} aria-live="polite">
          <div key={events.length} className={`${css.amount} ${s.busted ? css.shake : last ? css.bump : ''}`} style={!between && fmt(s.pot).length > 5 ? { fontSize: `min(104px, ${115 / fmt(s.pot).length}vw)` } : undefined}>
            {s.busted ? <Dice7 /> : between ? <Landmark size={68} strokeWidth={2} aria-label="Everyone banked" /> : fmt(pot)}
          </div>
          {pop && <span key={`p${events.length}`} className={css.pop} aria-hidden>{pop}</span>}
          <div className={css.pips} aria-label={live ? 'Live' : `Safe roll ${s.rolls + 1} of ${SAFE_ROLLS}`}>
            {[0, 1, 2].map((i) => <span key={i} className={s.rolls > i ? css.used : ''} />)}
          </div>
          <div className={css.turn} style={{ color: up.color }}><Dices size={24} aria-hidden /><b>{up.name}</b></div>
        </section>

        <ul className={css.scores} ref={boardRef}>
          {standings(players, s.scores).map(({ player: p, rank }) => {
            const isUp = p.id === up.id;
            const out = p.id in s.banked;
            return (
              <li
                key={p.id}
                data-id={p.id}
                className={`${css.score} ${isUp ? css.up : ''} ${out && !between ? css.out : ''}`}
                style={isUp ? { background: p.color } : undefined}
                aria-current={isUp ? 'true' : undefined}
              >
                <span className={css.mark} style={{ background: isUp ? 'rgba(0,0,0,.14)' : p.color }}>{top > 0 ? rank : ''}</span>
                <span className={css.who}>
                  <span>{p.name}</span>
                  {top > 0 && rank === 1 && <Crown size={17} fill="currentColor" aria-label="Leading" />}
                  {isUp && <Dices size={18} aria-label="Up" />}
                  {out && <Landmark size={16} aria-label="Banked" />}
                </span>
                <span className={css.num}>
                  {out && <em>+{fmt(s.banked[p.id])}</em>}
                  {fmt(s.scores[p.id])}
                </span>
              </li>
            );
          })}
        </ul>

          <footer className={css.panel}>
            <div className={css.tabs} role="tablist">
              <button role="tab" aria-selected={tab === 'roll'} onClick={() => setTab('roll')}><Dices size={20} />Roll</button>
              <button role="tab" aria-selected={tab === 'bank'} disabled={between || s.pot === 0} onClick={() => setTab('bank')}><Landmark size={19} />Bank</button>
            </div>

            <div className={css.pad}>
              {tab === 'roll' ? (
                <div className={css.keys}>
                  {KEYS.map((v) => {
                    const tone = v === 7 ? (live ? css.danger : css.lucky) : v === 'x2' ? css.double : '';
                    return (
                      <button key={v} className={`${css.key} ${tone}`} disabled={!canRoll(s, v)} onClick={() => roll(v)} aria-label={v === 'x2' ? 'Doubles' : `${v}`}>
                        {v === 'x2' ? 'Doubles' : v}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className={css.banking}>
                  <div className={css.picks}>
                    {players.filter((p) => canBank(s, p.id)).map((p) => {
                      const on = choices.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          className={css.pick}
                          aria-pressed={on}
                          style={on ? { background: p.color, borderColor: p.color, color: '#14211d' } : { borderColor: p.color }}
                          onClick={() => setPicked((list) => (list.includes(p.id) ? list.filter((x) => x !== p.id) : [...list, p.id]))}
                        >
                          {on && <Check size={18} strokeWidth={3.5} />}<span>{p.name}</span>
                        </button>
                      );
                    })}
                  </div>
                  <button className={css.primary} disabled={!choices.length} onClick={() => { buzz([15, 40, 30]); send({ t: 'bank', ids: choices }); }}>
                    <Landmark size={22} />+{fmt(s.pot)}
                  </button>
                </div>
              )}
            </div>
          </footer>
      </div>

      {leaving && (
        <div className={css.veil} onClick={() => setLeaving(false)}>
          <div className={css.dialog} role="dialog" aria-modal="true" aria-label="End game?" onClick={(e) => e.stopPropagation()}>
            <b>End game?</b>
            <div>
              <button aria-label="Keep playing" autoFocus onClick={() => setLeaving(false)}><X size={26} /></button>
              <button aria-label="End game" className={css.yes} onClick={onExit}><Check size={26} strokeWidth={3} /></button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Two dice showing 3 + 4. */
function Dice7() {
  const die = (x: number, pips: [number, number][], turn: number) => (
    <g transform={`translate(${x} 8) rotate(${turn} 36 36)`}>
      <rect width="72" height="72" rx="16" fill="#fff" />
      {pips.map(([a, b]) => <circle key={`${a}${b}`} cx={a} cy={b} r="7.5" fill="#b3182f" />)}
    </g>
  );
  return (
    <svg width="184" height="88" viewBox="0 0 184 88" role="img" aria-label="Seven, round over">
      {die(10, [[19, 19], [36, 36], [53, 53]], -8)}
      {die(102, [[20, 20], [52, 20], [20, 52], [52, 52]], 9)}
    </svg>
  );
}

/* ───────────────────────── Results ───────────────────────── */

function Results({ players, scores, onUndo, onAgain, onEdit }: {
  players: BankPlayer[];
  scores: Record<string, number>;
  onUndo: () => void;
  onAgain: () => void;
  onEdit: () => void;
}) {
  const [size] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  const [calm] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const ranked = standings(players, scores);
  const best = scores[ranked[0].player.id];
  const winners = ranked.filter((r) => r.rank === 1).map((r) => r.player);

  return (
    <div className={`${css.screen} ${css.gold}`}>
      {!calm && <Confetti width={size.w} height={size.h} recycle={false} numberOfPieces={260} colors={COLORS} />}
      <div className={`${css.frame} ${css.podium}`}>
        <header className={css.top}>
          <span />
          <button className={css.icon} aria-label="Undo" onClick={onUndo}><Undo2 size={22} /></button>
        </header>
        <section className={css.champ}>
          <Crown size={64} strokeWidth={2.2} fill="#ffd166" color="#ffd166" aria-label="Winner" />
          <h2>{winners.map((p) => p.name).join(' & ')}</h2>
          <strong>{fmt(best)}</strong>
        </section>
        <ul className={css.scores}>
          {ranked.map(({ player: p, rank }) => (
            <li key={p.id} className={css.score}>
              <span className={css.mark} style={{ background: p.color }}>{rank}</span>
              <span className={css.who}><span>{p.name}</span></span>
              <span className={css.num}>{fmt(scores[p.id])}</span>
            </li>
          ))}
        </ul>
        <footer className={`${css.panel} ${css.again}`}>
          <button className={css.invite} aria-label="Edit players" onClick={onEdit}><UserPlus size={26} strokeWidth={2.4} /></button>
          <button className={css.primary} aria-label="Play again" onClick={onAgain}><RotateCcw size={26} strokeWidth={2.6} /></button>
        </footer>
      </div>
    </div>
  );
}
