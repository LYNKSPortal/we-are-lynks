import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { sql } from '@/lib/db';
import HeroVideo from '@/components/HeroVideo';

export const metadata: Metadata = {
  title: 'Our Portfolio',
  description:
    'Explore websites, brands and digital experiences designed and built by We Are LYNKS for businesses across the Isle of Man and beyond.',
  alternates: { canonical: '/portfolio' },
  openGraph: {
    title: 'Portfolio | We Are LYNKS',
    description:
      'Real projects for real businesses. Browse the websites and brands we have designed and built.',
  },
};

interface Project {
  id: number;
  title: string;
  category: string;
  description: string | null;
  image_url: string | null;
  card_image_url: string | null;
  tags: string[] | null;
  client: string | null;
  project_date: string | null;
}

async function getProjects(): Promise<Project[]> {
  try {
    return await sql`
      SELECT * FROM portfolio_projects
      WHERE is_published = true
      ORDER BY created_at DESC
    `;
  } catch (error) {
    console.error('Error fetching portfolio projects:', error);
    return [];
  }
}

export const dynamic = 'force-dynamic';

export default async function Portfolio() {
  const projects = (await getProjects()).sort(() => Math.random() - 0.5);

  return (
    <div className="min-h-screen bg-[#0c0f17]">
      {/* Hero */}
      <section className="relative bg-[#0c0f17] text-white py-32 pt-56 border-b border-gray-800 overflow-hidden">
        <div className="absolute inset-0 w-full h-full overflow-hidden">
          <HeroVideo playbackId="R02oMQdSJTEZt300TrIL00Qghn3O6S02a01dv5f5AcFt4vZA" />
          <div className="absolute inset-0 bg-black/60"></div>
        </div>

        <div className="relative max-w-[1350px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-3xl md:text-6xl font-bold mb-6">Our Portfolio</h1>
            <p className="text-xl md:text-2xl text-gray-300 max-w-3xl mx-auto">
              A selection of recent projects we're proud of. Websites, branding and campaigns for clients across the Isle of Man and beyond.
            </p>
          </div>
        </div>
      </section>

      {/* Projects grid */}
      <section className="py-20">
        <div className="max-w-[1350px] mx-auto px-4 sm:px-6 lg:px-8">
          {projects.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-gray-400 text-xl">No projects to show yet. Check back soon.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {projects.map((project) => (
                <Link
                  key={project.id}
                  href={`/portfolio/${project.id}`}
                  className="group bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden hover:border-[#dbf72c]/50 transition-all duration-300 hover:shadow-xl hover:shadow-[#dbf72c]/10"
                >
                  <div className="relative h-64 overflow-hidden bg-gray-800">
                    {project.card_image_url || project.image_url ? (
                      <Image
                        src={(project.card_image_url || project.image_url)!}
                        alt={project.title}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-3xl md:text-4xl font-bold text-[#dbf72c]">{project.title.slice(0, 1)}</span>
                      </div>
                    )}
                  </div>
                  <div className="p-6">
                    <div className="flex flex-wrap gap-2 mb-3">
                      {(project.category || '').split(', ').filter(Boolean).map((service, i) => (
                        <span key={i} className="bg-[#dbf72c]/10 text-[#dbf72c] px-3 py-1 rounded-full text-xs font-semibold">
                          {service}
                        </span>
                      ))}
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-2 group-hover:text-[#dbf72c] transition-colors">
                      {project.title}
                    </h3>
                    {project.description && (
                      <p className="text-gray-400 text-sm leading-relaxed mb-4 line-clamp-2">
                        {project.description}
                      </p>
                    )}
                    <div className="flex items-center justify-end">
                      <span className="flex items-center gap-1 text-[#dbf72c] text-sm font-semibold">
                        View Project <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-gradient-to-br from-gray-900 to-gray-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl md:text-5xl font-bold text-white mb-6">
            Want to Be Our Next Project?
          </h2>
          <p className="text-xl text-gray-300 mb-8">
            Let's create something amazing together. Get in touch to discuss your project.
          </p>
          <Link
            href="/contact"
            className="inline-flex items-center justify-center gap-2 bg-[#dbf72c] text-[#0c0f17] px-8 py-4 rounded-full font-semibold text-lg hover:shadow-2xl hover:shadow-[#dbf72c]/50 transition-all duration-300"
          >
            Get In Touch
            <ExternalLink size={20} />
          </Link>
        </div>
      </section>
    </div>
  );
}
