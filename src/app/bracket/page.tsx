import type { Metadata, Viewport } from 'next';
import BracketLoader from '@/components/BracketLoader';

export const metadata: Metadata = {
  title: 'Bracket',
  description: 'Build a bracket and settle it one matchup at a time.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#1b2f6e',
};

export default function BracketPage() {
  return <BracketLoader />;
}
