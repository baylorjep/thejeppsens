'use client';

import dynamic from 'next/dynamic';

// The game restores itself from localStorage, so it only renders in the browser.
const Bracket = dynamic(() => import('./Bracket'), {
  ssr: false,
  loading: () => <div style={{ position: 'fixed', inset: 0, background: '#1b2f6e' }} />,
});

export default function BracketLoader() {
  return <Bracket />;
}
