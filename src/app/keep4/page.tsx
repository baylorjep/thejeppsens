import type { Metadata, Viewport } from 'next';
import Keep4Loader from '@/components/Keep4Loader';

export const metadata: Metadata = {
  title: 'Keep 4 / Cut 4',
  description: 'Eight picks, one at a time. Keep four, cut four.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#6a1d4c',
};

export default function Keep4Page() {
  return <Keep4Loader />;
}
