import type { Metadata } from 'next';
import ServicePageClient from './ServicePageClient';

const serviceMeta: Record<string, { title: string; description: string }> = {
  'web-development': {
    title: 'Web Development',
    description:
      'Bespoke website design and development from We Are LYNKS. Custom sites, e-commerce, CMS builds and web apps that drive business growth.',
  },
  'app-development': {
    title: 'App Development',
    description:
      'Native and cross-platform mobile app development for iOS and Android. Engaging, scalable apps designed and built by We Are LYNKS.',
  },
  'social-media': {
    title: 'Social Media Management',
    description:
      'Strategic social media management that builds community, drives engagement and grows your brand, covering content, scheduling and paid social by We Are LYNKS.',
  },
  ppc: {
    title: 'PPC Advertising',
    description:
      'Data-driven pay-per-click campaigns across Google and Meta that convert clicks into customers and maximise your ROI.',
  },
  seo: {
    title: 'SEO Services',
    description:
      'Data-driven SEO from We Are LYNKS. Technical audits, keyword strategy, on-page optimisation and local SEO that grows organic traffic.',
  },
  design: {
    title: 'Graphic Design',
    description:
      'Logos, branding, illustrations and visual identity design that brings your brand to life. Creative design services by We Are LYNKS.',
  },
  print: {
    title: 'Print Services',
    description:
      'Professional printing for business cards, stickers, leaflets, booklets, stationery and more, with high-quality materials and finishes.',
  },
  photography: {
    title: 'Photography',
    description:
      'Professional product, corporate and event photography that captures your brand essence and tells your story.',
  },
  videography: {
    title: 'Videography',
    description:
      'Cinematic video production. Brand films, social content, events and promotional videos that elevate your brand.',
  },
  'payment-integration': {
    title: 'Payment Integration',
    description:
      'Secure online card payments, bookings and gift cards for Isle of Man businesses, integrated with our partner Ripple, with transparent fees and no contract.',
  },
};

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const service = serviceMeta[id];
  if (!service) {
    return { title: 'Our Services' };
  }
  return {
    title: service.title,
    description: service.description,
    alternates: { canonical: `/services/${id}` },
    openGraph: {
      title: `${service.title} | We Are LYNKS`,
      description: service.description,
    },
  };
}

export default function ServicePage() {
  return <ServicePageClient />;
}
