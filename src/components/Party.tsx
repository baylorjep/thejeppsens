'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';
import css from './Party.module.css';

/** Short buzz where the phone supports it (Android; iPhones ignore it). */
export function buzz(pattern: number | number[]) {
  try { navigator.vibrate?.(pattern); } catch {}
}

export const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

/** State that survives refreshes and screen timeouts, kept in this browser only. */
export function useStored<T>(key: string, fallback: T, valid: (v: T) => boolean) {
  const [value, setValue] = useState<T>(() => {
    try {
      const v = JSON.parse(localStorage.getItem(key) ?? '') as T;
      if (valid(v)) return v;
    } catch {}
    return fallback;
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }, [key, value]);
  return [value, setValue] as const;
}

/**
 * Title screen shared by the party games. On start the art flies off, the button drops,
 * and the title lands on the setup screen's logo underneath.
 */
export function Welcome({ theme, title, art, logoRef, leaving, onStart, onGone }: {
  theme: string;
  title: string;
  art: (ref: RefObject<SVGSVGElement | null>) => ReactNode;
  logoRef: RefObject<HTMLElement | null>;
  leaving: boolean;
  onStart: () => void;
  onGone: () => void;
}) {
  const screen = useRef<HTMLDivElement>(null);
  const artRef = useRef<SVGSVGElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const gone = useRef(onGone);
  useEffect(() => { gone.current = onGone; }, [onGone]);

  useLayoutEffect(() => {
    if (!leaving) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !logoRef.current) {
      gone.current();
      return;
    }
    const from = titleRef.current!.getBoundingClientRect();
    const to = logoRef.current.getBoundingClientRect();
    const keep = { fill: 'both' as const };
    const moves = [
      artRef.current!.animate(
        [{ transform: 'none', opacity: 1 }, { transform: 'translate(0, -30px) scale(1.06)', opacity: 1, offset: 0.3 }, { transform: 'translate(0, 140px) scale(0.6) rotate(-8deg)', opacity: 0 }],
        { duration: 620, easing: 'cubic-bezier(.4,0,.7,1)', ...keep },
      ),
      button.current!.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(24px)' }], { duration: 220, easing: 'ease-in', ...keep }),
      titleRef.current!.animate(
        [{ transform: 'none' }, { transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.height / from.height})` }],
        { duration: 560, delay: 320, easing: 'cubic-bezier(.65,0,.2,1)', ...keep },
      ),
      screen.current!.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, delay: 840, easing: 'ease-out', ...keep }),
    ];
    moves[3].onfinish = () => gone.current();
    return () => { for (const move of moves) move.cancel(); };
  }, [leaving, logoRef]);

  return (
    <div ref={screen} className={`${css.screen} ${theme} ${leaving ? css.leaving : ''}`}>
      <div className={`${css.frame} ${css.hello}`}>
        <header className={css.top}>
          <Link href="/" className={css.icon} aria-label="Home"><X size={22} /></Link>
        </header>
        <div className={`${css.art} ${css.drop}`}>{art(artRef)}</div>
        <h1 ref={titleRef} className={css.title}>{title}</h1>
        <button
          ref={button}
          className={css.primary}
          style={{ flex: 'none', ...(leaving ? { opacity: 1 } : {}) }}
          disabled={leaving}
          onClick={() => { buzz([12, 60, 20]); onStart(); }}
        >
          Start
        </button>
      </div>
    </div>
  );
}
