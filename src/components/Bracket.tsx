'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import Link from 'next/link';
import { Check, ChevronLeft, GitFork, GripVertical, Pencil, Play, Plus, RotateCcw, Shuffle, Trophy, Undo2, X } from 'lucide-react';
import Confetti from 'react-confetti';
import { beaten, build, champion, current, pick, roundName, roundProgress, MAX_ENTRIES, MIN_ENTRIES, type Entry, type Match, type Pick, type Seat, type Side } from '@/lib/bracket';
import { shuffle } from '@/lib/keep4';
import { Welcome, buzz, newId, useStored } from './Party';
import css from './Party.module.css';

const STORE = 'bracket-v2';
const PICK_PAUSE = 420; // the winner flashes gold before the next matchup comes in

interface Saved { entries: Entry[]; picks: Pick[] | null }
const valid = (s: Saved) => Array.isArray(s?.entries) && (s.picks === null || Array.isArray(s.picks));

export default function Bracket() {
  const [saved, setSaved] = useStored<Saved>(STORE, { entries: [], picks: null }, valid);
  const [stage, setStage] = useState<'welcome' | 'leaving' | 'setup'>(saved.picks ? 'setup' : 'welcome');
  const logoRef = useRef<HTMLDivElement>(null);
  const { entries, picks } = saved;

  if (!picks || entries.length < MIN_ENTRIES) {
    return (
      <>
        {stage !== 'welcome' && (
          <Setup
            logoRef={logoRef}
            entries={entries}
            onBack={() => setStage('welcome')}
            onEntries={(update) => setSaved((s) => ({ ...s, entries: update(s.entries) }))}
            onStart={() => setSaved((s) => ({ ...s, picks: [] }))}
          />
        )}
        {stage !== 'setup' && (
          <Welcome
            theme={css.bracket}
            title="Bracket"
            art={(ref) => <BracketArt svgRef={ref} />}
            logoRef={logoRef}
            leaving={stage === 'leaving'}
            onStart={() => setStage('leaving')}
            onGone={() => setStage('setup')}
          />
        )}
      </>
    );
  }

  return (
    <Game
      entries={entries}
      picks={picks}
      onPicks={(update) => setSaved((s) => ({ ...s, picks: s.picks ? update(s.picks) : s.picks }))}
      onEdit={() => { setStage('setup'); setSaved((s) => ({ ...s, picks: null })); }}
      onAgain={() => setSaved((s) => ({ ...s, picks: [] }))}
    />
  );
}

/* ───────────────────────── Start screen art ───────────────────────── */

function BracketArt({ svgRef }: { svgRef: RefObject<SVGSVGElement | null> }) {
  return (
    <svg ref={svgRef} viewBox="0 0 390 600" preserveAspectRatio="xMinYMid meet" style={{ width: '100%', height: '100%' }} aria-hidden="true">
      <g fill="none" stroke="#fff" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" opacity="0.9">
        <path d="M-20 90H70V190H150" /><path d="M-20 290H70V190" />
        <path d="M-20 350H70V450H150" /><path d="M-20 550H70V450" />
        <path d="M150 190H200V320H262" /><path d="M150 450H200V320" />
      </g>
      <g fill="#fff">
        <rect x="-20" y="64" width="72" height="52" rx="14" /><rect x="-20" y="264" width="72" height="52" rx="14" />
        <rect x="-20" y="324" width="72" height="52" rx="14" /><rect x="-20" y="524" width="72" height="52" rx="14" />
        <rect x="104" y="164" width="92" height="52" rx="14" /><rect x="104" y="424" width="92" height="52" rx="14" />
      </g>
      <rect x="246" y="276" width="168" height="96" rx="24" fill="#d9a93a" />
      <rect x="246" y="268" width="168" height="96" rx="24" fill="#ffd166" />
      <g transform="translate(286 290)" fill="none" stroke="#1b2f6e" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 4h30v18a15 15 0 0 1-30 0z" /><path d="M14 10H4a10 10 0 0 0 10 12" /><path d="M44 10h10a10 10 0 0 1-10 12" /><path d="M29 37v8M19 50h20" />
      </g>
    </svg>
  );
}

/* ───────────────────────── Setup ───────────────────────── */

function Setup({ logoRef, entries, onBack, onEntries, onStart }: {
  logoRef: RefObject<HTMLDivElement | null>;
  entries: Entry[];
  onBack: () => void;
  onEntries: (update: (e: Entry[]) => Entry[]) => void;
  onStart: () => void;
}) {
  const [name, setName] = useState('');
  const [drag, setDrag] = useState<{ id: string; dy: number } | null>(null);
  const grab = useRef({ y: 0, index: 0, scroll: 0 });
  const listRef = useRef<HTMLUListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const ROW = 64;
  const full = entries.length >= MAX_ENTRIES;

  const add = () => {
    const clean = name.trim();
    if (!clean || full) return;
    onEntries((list) => [...list, { id: newId(), name: clean }]);
    setName('');
    inputRef.current?.focus();
    requestAnimationFrame(() => listRef.current?.scrollTo({ top: 1e6, behavior: 'smooth' }));
  };

  const move = (id: string, to: number) =>
    onEntries((list) => {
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
    const index = Math.max(0, Math.min(entries.length - 1, grab.current.index + Math.round(travel / ROW)));
    move(id, index);
    setDrag({ id, dy: travel - (index - grab.current.index) * ROW });
  };

  return (
    <div className={`${css.screen} ${css.bracket}`}>
      <div className={`${css.frame} ${css.setupGrid}`}>
        <header className={css.top}>
          <button className={css.icon} aria-label="Back" onClick={onBack}><ChevronLeft size={24} /></button>
          <button className={css.icon} aria-label="Shuffle seeds" disabled={entries.length < 2} onClick={() => { buzz(15); onEntries((list) => shuffle(list)); }}>
            <Shuffle size={22} />
          </button>
        </header>

        <div className={css.logo}><span ref={logoRef}>Bracket</span></div>

        <form className={css.add} onSubmit={(e) => { e.preventDefault(); add(); }}>
          <input
            ref={inputRef}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={full ? 'Full' : 'Add a name'}
            aria-label="Name"
            maxLength={24}
            autoComplete="off"
            autoCapitalize="words"
            enterKeyHint="done"
            disabled={full}
          />
          <button type="submit" aria-label="Add" disabled={!name.trim() || full}><Plus size={24} strokeWidth={3} /></button>
        </form>

        <ul className={`${css.lineup} ${css.scroll}`} ref={listRef}>
          {entries.map((p, i) => {
            const held = drag?.id === p.id;
            return (
              <li key={p.id} className={`${css.seat} ${held ? css.held : ''}`} style={held ? { transform: `translateY(${drag.dy}px) scale(1.02)` } : undefined}>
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
                <span className={css.seed} aria-label={`Seed ${i + 1}`}>{i + 1}</span>
                <span className={css.seatName}>{p.name}</span>
                <button className={css.remove} aria-label={`Remove ${p.name}`} onClick={() => onEntries((list) => list.filter((x) => x.id !== p.id))}>
                  <X size={20} />
                </button>
              </li>
            );
          })}
        </ul>

        <footer className={css.foot}>
          <button className={css.primary} disabled={entries.length < MIN_ENTRIES} onClick={onStart}>
            <Play size={22} fill="currentColor" />Start{entries.length > 0 && <small>{entries.length}</small>}
          </button>
        </footer>
      </div>
    </div>
  );
}

/* ───────────────────────── Game ───────────────────────── */

function Game({ entries, picks, onPicks, onEdit, onAgain }: {
  entries: Entry[];
  picks: Pick[];
  onPicks: (update: (p: Pick[]) => Pick[]) => void;
  onEdit: () => void;
  onAgain: () => void;
}) {
  const [chosen, setChosen] = useState<Side | null>(null);
  const [tree, setTree] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const rounds = build(entries, picks);
  const match = current(rounds);
  const champ = champion(rounds);

  const choose = (m: Match, side: Side) => {
    if (chosen) return;
    buzz(18);
    setChosen(side);
    timer.current = setTimeout(() => {
      setChosen(null);
      onPicks((p) => pick(entries, p, m.key, side));
    }, PICK_PAUSE);
  };
  const undo = () => {
    clearTimeout(timer.current);
    setChosen(null);
    onPicks((p) => p.slice(0, -1));
  };

  if (champ) {
    return (
      <>
        <Champion rounds={rounds} champ={champ} onUndo={undo} onTree={() => setTree(true)} onEdit={onEdit} onAgain={onAgain} />
        {tree && <TreeSheet rounds={rounds} live={null} onClose={() => setTree(false)} />}
      </>
    );
  }
  if (!match) return null;

  const { total, done } = roundProgress(rounds, match.round);
  const label = roundName(rounds, match.round);

  return (
    <div className={`${css.screen} ${css.bracket}`}>
      <div className={`${css.frame} ${css.wide}`}>
        <header className={css.top}>
          <button className={css.icon} aria-label="End bracket" onClick={() => (picks.length ? setLeaving(true) : onEdit())}><X size={22} /></button>
          <span className={css.label} aria-live="polite">{label}{total > 1 && <i> {done + 1}/{total}</i>}</span>
          <span style={{ display: 'flex', gap: 8 }}>
            <button className={`${css.icon} ${css.phoneOnly}`} aria-label="See bracket" onClick={() => setTree(true)}><GitFork size={22} style={{ transform: 'rotate(90deg)' }} /></button>
            <button className={css.icon} aria-label="Undo" disabled={!picks.length} onClick={undo}><Undo2 size={22} /></button>
          </span>
        </header>

        <div className={css.split}>
          <div className={css.play}>
            <div className={css.versus}>
              {(['a', 'b'] as const).map((side) => {
                const seat = match[side] as Seat;
                return (
                  <button
                    key={`${match.key}-${side}`}
                    className={`${css.card} ${chosen === side ? css.won : chosen ? css.lost : ''}`}
                    onClick={() => choose(match, side)}
                  >
                    <span className={css.cardSeed} aria-label={`Seed ${seat.seed}`}>{seat.seed}</span>
                    <span className={css.cardName}>{seat.entry.name}</span>
                  </button>
                );
              })}
              <span className={css.vs} aria-hidden>vs</span>
            </div>
            {total > 1 && total <= 16 && (
              <div className={css.dots} aria-hidden>
                {Array.from({ length: total }, (_, i) => <span key={i} className={i < done ? css.done : i === done ? css.now : ''} />)}
              </div>
            )}
          </div>
          <div className={`${css.treeWrap} ${css.scroll} ${css.wideTree}`}>
            <Tree rounds={rounds} live={match.key} />
          </div>
        </div>
      </div>

      {tree && <TreeSheet rounds={rounds} live={match.key} onClose={() => setTree(false)} />}
      {leaving && <EndConfirm onNo={() => setLeaving(false)} onYes={onEdit} />}
    </div>
  );
}

function EndConfirm({ onNo, onYes }: { onNo: () => void; onYes: () => void }) {
  return (
    <div className={css.veil} onClick={onNo}>
      <div className={css.dialog} role="dialog" aria-modal="true" aria-label="End bracket?" onClick={(e) => e.stopPropagation()}>
        <b>End bracket?</b>
        <div>
          <button aria-label="Keep playing" autoFocus onClick={onNo}><X size={26} /></button>
          <button aria-label="End bracket" className={css.yes} onClick={onYes}><Check size={26} strokeWidth={3} /></button>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── Tree ───────────────────────── */

function slotClass(m: Match, side: Side) {
  const seat = m[side];
  if (seat === null) return css.bye;
  if (seat === undefined) return css.tbd;
  if (!m.winner) return '';
  return m.winner.entry.id === seat.entry.id ? css.in : css.out;
}

function Tree({ rounds, live }: { rounds: Match[][]; live: string | null }) {
  const champ = champion(rounds);
  return (
    <div className={css.tree}>
      {rounds.map((round, r) => (
        <div key={r} className={css.col}>
          <div className={css.colName}>{roundName(rounds, r)}</div>
          <div className={css.games}>
            {round.map((m) => (
              <div key={m.key} className={`${css.game} ${m.key === live ? css.live : ''}`}>
                {(['a', 'b'] as const).map((side) => {
                  const seat = m[side];
                  return (
                    <div key={side} className={`${css.slot} ${slotClass(m, side)}`}>
                      <b>{seat ? seat.seed : ''}</b>
                      <span>{seat === null ? 'Bye' : seat?.entry.name ?? ''}</span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      ))}
      <div className={css.col}>
        <div className={css.colName} />
        <div className={css.games}>
          <div className={`${css.cup} ${champ ? css.crowned : ''}`}>{champ ? champ.entry.name : <Trophy size={40} aria-label="Champion" />}</div>
        </div>
      </div>
    </div>
  );
}

function TreeSheet({ rounds, live, onClose }: { rounds: Match[][]; live: string | null; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className={`${css.sheet} ${css.bracket}`} role="dialog" aria-modal="true" aria-label="Bracket" style={{ color: '#fff' }}>
      <div className={css.frame}>
        <header className={css.top}>
          <button className={css.icon} aria-label="Close" autoFocus onClick={onClose}><X size={22} /></button>
        </header>
        <div className={`${css.treeWrap} ${css.scroll}`}>
          <Tree rounds={rounds} live={live} />
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── Champion ───────────────────────── */

function Champion({ rounds, champ, onUndo, onTree, onEdit, onAgain }: {
  rounds: Match[][];
  champ: Seat;
  onUndo: () => void;
  onTree: () => void;
  onEdit: () => void;
  onAgain: () => void;
}) {
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight });
  useEffect(() => {
    buzz([30, 60, 30, 60, 80]);
    const onResize = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const wins = beaten(rounds, champ);

  return (
    <div className={`${css.screen} ${css.gold}`}>
      <Confetti width={size.w} height={size.h} recycle={false} numberOfPieces={260} colors={['#1b2f6e', '#ffffff', '#6a1d4c', '#7bdff2', '#ff8fab']} />
      <div className={css.frame}>
        <header className={css.top}>
          <Link href="/" className={css.icon} aria-label="Home"><X size={22} /></Link>
          <span style={{ display: 'flex', gap: 8 }}>
            <button className={css.icon} aria-label="See bracket" onClick={onTree}><GitFork size={22} style={{ transform: 'rotate(90deg)' }} /></button>
            <button className={css.icon} aria-label="Undo" onClick={onUndo}><Undo2 size={22} /></button>
          </span>
        </header>
        <div className={css.crown}>
          <Trophy className={css.trophy} size={120} strokeWidth={1.6} color="#1b2f6e" aria-hidden />
          <span className={css.cardSeed} style={{ alignSelf: 'flex-start', ['--ink' as string]: '#1b2f6e' }} aria-label={`Seed ${champ.seed}`}>{champ.seed}</span>
          <h1 className={css.champ}>{champ.entry.name}</h1>
          {wins.length > 0 && (
            <div className={css.chips} aria-label="Beat">
              {wins.map((s) => <span key={s.entry.id}>{s.entry.name}</span>)}
            </div>
          )}
        </div>
        <footer className={css.foot}>
          <button className={css.soft} aria-label="Edit names" onClick={onEdit}><Pencil size={24} /></button>
          <button className={css.primary} onClick={onAgain}><RotateCcw size={22} strokeWidth={2.5} />Again</button>
        </footer>
      </div>
    </div>
  );
}
