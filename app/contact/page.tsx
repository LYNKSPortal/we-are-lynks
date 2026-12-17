import type { Metadata } from 'next';
import ContactPageClient from './ContactPageClient';

export const metadata: Metadata = {
  title: 'Contact Us',
  description:
    'Get in touch with We Are LYNKS. Tell us about your project, whether it is web development, design, marketing or anything digital, and our team will respond within 24-48 hours.',
  alternates: { canonical: '/contact' },
  openGraph: {
    title: 'Contact We Are LYNKS | Isle of Man Digital Agency',
    description:
      'Ready to start your project? Send us a message and a member of our team will be in touch within 24-48 hours.',
  },
};

export default function Contact() {
  return <ContactPageClient />;
}
