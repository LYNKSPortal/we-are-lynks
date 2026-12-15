import type { Metadata } from 'next';
import BookMeetingPageClient from './BookMeetingPageClient';

export const metadata: Metadata = {
  title: 'Book a Meeting',
  description:
    'Book a free consultation with We Are LYNKS — online via video call, over the phone, or in person on the Isle of Man. Let\'s discuss your project.',
  alternates: { canonical: '/book-a-meeting' },
  openGraph: {
    title: 'Book a Meeting | We Are LYNKS',
    description:
      'Schedule a free consultation — online, phone callback or in person — and let\'s talk about your project.',
  },
};

export default function BookAMeeting() {
  return <BookMeetingPageClient />;
}
