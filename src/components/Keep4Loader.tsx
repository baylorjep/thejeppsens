'use client';

import dynamic from 'next/dynamic';

// The game restores itself from localStorage, so it only renders in the browser.
const Keep4 = dynamic(() => import('./Keep4'), {
  ssr: false,
  loading: () => <div style={{ position: 'fixed', inset: 0, background: '#6a1d4c' }} />,
});

export default function Keep4Loader() {
  return <Keep4 />;
}
