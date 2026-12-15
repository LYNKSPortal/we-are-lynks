import type { Metadata } from 'next';
import Maintenance from '@/components/Maintenance';

export const metadata: Metadata = {
  title: 'Terms & Conditions',
  robots: { index: false, follow: false },
};

export default function Terms() {
  return <Maintenance />;
}
