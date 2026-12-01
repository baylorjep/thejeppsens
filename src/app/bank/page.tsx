import type { Metadata, Viewport } from 'next';
import BankLoader from '@/components/BankLoader';

export const metadata: Metadata = {
  title: 'Bank',
  description: 'Scorekeeper for the dice game Bank.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0b5d4b',
};

export default function BankPage() {
  return <BankLoader />;
}
