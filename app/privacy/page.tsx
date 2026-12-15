import type { Metadata } from 'next';
import Maintenance from '@/components/Maintenance';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  robots: { index: false, follow: false },
};

export default function Privacy() {
  return <Maintenance />;
}
