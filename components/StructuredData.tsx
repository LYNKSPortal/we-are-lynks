const siteUrl = 'https://www.wearelynks.com';

const organization = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': `${siteUrl}/#organization`,
  name: 'We Are LYNKS',
  url: siteUrl,
  logo: `${siteUrl}/new-logo.png`,
  email: 'support@wearelynks.com',
  telephone: '+44 7624 217466',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Unit 02, Hills Meadow Industrial Estate, Peel Road',
    addressLocality: 'Douglas',
    addressRegion: 'Isle of Man',
    postalCode: 'IM1 5EA',
    addressCountry: 'IM',
  },
  parentOrganization: {
    '@type': 'Organization',
    name: 'Yellowbush Limited',
  },
};

const localBusiness = {
  '@context': 'https://schema.org',
  '@type': 'ProfessionalService',
  '@id': `${siteUrl}/#localbusiness`,
  name: 'We Are LYNKS',
  url: siteUrl,
  image: `${siteUrl}/og-image.jpg`,
  logo: `${siteUrl}/new-logo.png`,
  description:
    'Isle of Man digital agency delivering bespoke web development, app development, branding, SEO, social media and marketing solutions.',
  email: 'support@wearelynks.com',
  telephone: '+44 7624 217466',
  priceRange: '££',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Unit 02, Hills Meadow Industrial Estate, Peel Road',
    addressLocality: 'Douglas',
    addressRegion: 'Isle of Man',
    postalCode: 'IM1 5EA',
    addressCountry: 'IM',
  },
  geo: {
    '@type': 'GeoCoordinates',
    latitude: 54.1509,
    longitude: -4.4814,
  },
  openingHoursSpecification: {
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    opens: '09:00',
    closes: '18:00',
  },
  areaServed: ['Isle of Man', 'United Kingdom'],
  sameAs: [],
};

const website = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${siteUrl}/#website`,
  name: 'We Are LYNKS',
  url: siteUrl,
  publisher: { '@id': `${siteUrl}/#organization` },
};

export default function StructuredData() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organization) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusiness) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(website) }}
      />
    </>
  );
}
