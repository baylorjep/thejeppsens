'use client';

import dynamic from 'next/dynamic';

// The game restores itself from localStorage, so it only renders in the browser.
const Bank = dynamic(() => import('./Bank'), {
  ssr: false,
  loading: () => <div style={{ position: 'fixed', inset: 0, background: '#0b5d4b' }} />,
});

export default function BankLoader() {
  return <Bank />;
}
