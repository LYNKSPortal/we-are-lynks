import type { Metadata } from 'next';
import QuotePageClient from './QuotePageClient';

export const metadata: Metadata = {
  title: 'Get a Quote',
  description:
    'Request a free, no-obligation quote from We Are LYNKS. Tell us about your project, budget and timeline and we will come back with transparent pricing.',
  alternates: { canonical: '/quote' },
  openGraph: {
    title: 'Get a Quote | We Are LYNKS',
    description:
      'Free, no-obligation quotes for websites, apps, branding and marketing — transparent pricing from an Isle of Man digital agency.',
  },
};

export default function Quote() {
  return <QuotePageClient />;
}
