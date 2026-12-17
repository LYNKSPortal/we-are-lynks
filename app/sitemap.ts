import type { MetadataRoute } from 'next';
import { sql } from '@/lib/db';

const siteUrl = 'https://www.wearelynks.com';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: siteUrl, changeFrequency: 'weekly', priority: 1 },
    { url: `${siteUrl}/services`, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${siteUrl}/portfolio`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${siteUrl}/about`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${siteUrl}/contact`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${siteUrl}/quote`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${siteUrl}/book-a-meeting`, changeFrequency: 'monthly', priority: 0.7 },
  ];

  const serviceIds = [
    'web-development',
    'app-development',
    'social-media',
    'ppc',
    'seo',
    'design',
    'print',
    'photography',
    'videography',
    'payment-integration',
  ];
  const serviceRoutes: MetadataRoute.Sitemap = serviceIds.map((id) => ({
    url: `${siteUrl}/services/${id}`,
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  let projectRoutes: MetadataRoute.Sitemap = [];
  try {
    const projects = await sql`
      SELECT id, updated_at FROM portfolio_projects WHERE is_published = true
    `;
    projectRoutes = projects.map((p: any) => ({
      url: `${siteUrl}/portfolio/${p.id}`,
      lastModified: p.updated_at ? new Date(p.updated_at) : undefined,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    }));
  } catch (error) {
    console.error('Sitemap: failed to fetch portfolio projects:', error);
  }

  return [...staticRoutes, ...serviceRoutes, ...projectRoutes];
}
