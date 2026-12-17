import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import TrustpilotWidget from '@/components/TrustpilotWidget';
import HeroVideo from '@/components/HeroVideo';
import { Code, Smartphone, Share2, Target, Palette, Printer, ArrowRight, Globe, Zap, Users, CreditCard } from 'lucide-react';

export const metadata: Metadata = {
  title: 'We Are LYNKS | Web Design, Development & Digital Marketing in the Isle of Man',
  description:
    'World-class IT and marketing solutions from the Isle of Man. Bespoke websites, apps, branding, SEO and campaigns that transform your digital presence.',
  alternates: { canonical: '/' },
};

export default function Home() {
  const services = [
    {
      id: 'web-development',
      icon: Code,
      title: 'Web Development',
      description: 'Custom websites built with cutting-edge technologies for optimal performance and user experience.',
    },
    {
      id: 'app-development',
      icon: Smartphone,
      title: 'App Development',
      description: 'Native and cross-platform mobile applications that scale from startups to enterprise.',
    },
    {
      id: 'social-media',
      icon: Share2,
      title: 'Social Media',
      description: 'Strategic social media management and content creation that drives engagement and growth.',
    },
    {
      id: 'ppc',
      icon: Target,
      title: 'PPC',
      description: 'Data-driven pay-per-click advertising campaigns that maximize your ROI and drive conversions.',
    },
    {
      id: 'design',
      icon: Palette,
      title: 'Design',
      description: 'Stunning visual design from logos to car wraps that brings your brand to life.',
    },
    {
      id: 'print',
      icon: Printer,
      title: 'Print',
      description: 'Professional print services including business cards, stickers, leaflets, and more.',
    },
  ];

  const rippleFees = [
    { name: 'Consumer Debit Card', rate: '1%', cardFee: '£1.00', txn: '£0.15', total: '£1.15', receive: '£98.85' },
    { name: 'Consumer Credit Card', rate: '1.2%', cardFee: '£1.20', txn: '£0.15', total: '£1.35', receive: '£98.65' },
    { name: 'Corporate Card', rate: '2.7%', cardFee: '£2.70', txn: '£0.15', total: '£2.85', receive: '£97.15' },
    { name: 'American Express', rate: '2.9%', cardFee: '£2.90', txn: '£0.15', total: '£3.05', receive: '£96.95' },
  ];
  const rippleMonthly = [
    ['100% Debit Cards', '£118.50'],
    ['100% Credit Cards', '£138.50'],
    ['100% Corporate Cards', '£288.50'],
    ['100% Amex', '£308.50'],
  ];
  const rippleTerms = [
    'Consumer debit: 1%',
    'Consumer credit: 1.2%',
    'Corporate cards: 2.7%',
    'American Express: 2.9%',
    'Transaction fee: 15p',
    'Monthly gateway fee: £3.50',
    'No contract required',
  ];

  const stats = [
    { icon: Globe, value: '3+', label: 'Countries Served' },
    { icon: Users, value: '300+', label: 'Happy Clients' },
    { icon: Zap, value: '500+', label: 'Projects Delivered' },
  ];

  return (
    <div className="min-h-screen bg-[#0c0f17]">
      <section className="relative bg-[#0c0f17] text-white overflow-hidden min-h-screen">
        <div className="absolute inset-0 w-full h-full overflow-hidden">
          <HeroVideo playbackId="R02oMQdSJTEZt300TrIL00Qghn3O6S02a01dv5f5AcFt4vZA" />
          <div className="absolute inset-0 bg-black/60"></div>
        </div>
        
        <div className="relative w-full py-24 md:py-32 min-h-screen flex flex-col justify-center">
          <div className="text-center space-y-8">
            <h1 className="text-4xl md:text-7xl font-bold tracking-tight">
              Transform Your <span className="text-[#dbf72c]">Digital</span>
              <span className="block">
                <span className="text-[#dbf72c]">Presence</span> Globally
              </span>
            </h1>
            <p className="text-xl md:text-2xl text-gray-300 max-w-3xl mx-auto">
              World-class IT and marketing solutions. From stunning websites to viral campaigns, 
              we deliver excellence across every digital touchpoint.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link
                href="/contact"
                className="group bg-[#dbf72c] text-[#0c0f17] px-8 py-4 rounded-full font-semibold text-lg hover:shadow-2xl hover:shadow-[#dbf72c]/50 transition-all duration-300 flex items-center gap-2"
              >
                Start Your Project
                <ArrowRight className="group-hover:translate-x-1 transition-transform" size={20} />
              </Link>
              <Link
                href="/portfolio"
                className="border-2 border-[#dbf72c] text-[#dbf72c] px-8 py-4 rounded-full font-semibold text-lg hover:bg-[#dbf72c] hover:text-[#0c0f17] transition-all duration-300"
              >
                View Our Work
              </Link>
            </div>
          </div>
        </div>

        <div className="relative max-w-[1350px] mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="bg-white/10 backdrop-blur-md rounded-2xl p-6 text-center border border-white/20">
                <stat.icon className="mx-auto mb-4" size={40} />
                <div className="text-3xl md:text-4xl font-bold mb-2 text-[#dbf72c]">{stat.value}</div>
                <div className="text-gray-300">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 bg-gradient-to-br from-gray-900 to-gray-800">
        <div className="max-w-[1350px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl md:text-5xl font-bold text-white mb-4">
              Our Services
            </h2>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">
              Comprehensive digital solutions tailored to elevate your brand and drive measurable results.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {services.map((service, index) => (
              <div
                key={index}
                className="group bg-gray-900/50 rounded-2xl p-8 hover:shadow-2xl hover:shadow-[#dbf72c]/20 transition-all duration-300 border border-gray-800 hover:border-[#dbf72c] flex flex-col"
              >
                <div className="bg-[#dbf72c] w-14 h-14 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <service.icon className="text-[#0c0f17]" size={28} />
                </div>
                <h3 className="text-2xl font-bold text-white mb-3">
                  {service.title}
                </h3>
                <p className="text-gray-400 mb-6 flex-grow">
                  {service.description}
                </p>
                <Link
                  href={`/services/${service.id}`}
                  className="inline-flex items-center gap-2 text-[#dbf72c] font-semibold hover:gap-3 transition-all"
                >
                  Learn More
                  <ArrowRight size={18} />
                </Link>
              </div>
            ))}
          </div>

          <div className="text-center mt-12">
            <Link
              href="/services"
              className="inline-flex items-center gap-2 text-[#dbf72c] font-semibold text-lg hover:gap-4 transition-all"
            >
              Explore All Services
              <ArrowRight size={20} />
            </Link>
          </div>
        </div>
      </section>

      {/* Payment Integration: standalone USP section */}
      <section className="py-20 bg-gray-950 border-y border-gray-800">
        <div className="max-w-[1200px] mx-auto px-6 sm:px-8 lg:px-8">
          <div className="text-center mb-16">
            <Image
              src="/ripple-payments-02.png"
              alt="Ripple, our payment processing partner"
              width={1429}
              height={446}
              className="mx-auto w-full max-w-60 h-auto mb-3"
            />
            <h2 className="text-3xl md:text-4xl md:text-5xl font-bold text-white mb-6">
              Payment Integration
            </h2>
            <p className="text-lg text-gray-400 max-w-2xl mx-auto leading-relaxed">
              It&rsquo;s no secret that on the Isle of Man it&rsquo;s difficult, sometimes close to impossible, to get payment
              integration sorted. Options businesses elsewhere take for granted simply don&rsquo;t exist here.
              That&rsquo;s where our wonderful partners Dan and Mark at <span className="text-[#dbf72c] font-semibold">Ripple</span> come in.
            </p>
          </div>

          <h3 className="text-2xl font-bold text-[#dbf72c] mb-2">RIPPLE Payment Processing Fees</h3>
          <p className="text-gray-400 mb-8">Here&rsquo;s a breakdown of Ripple&rsquo;s charges for orders placed through their payment portal. Example: £100 customer order.</p>

          {/* Desktop fee table */}
          <div className="hidden md:block bg-gray-900/50 rounded-2xl border border-gray-800 overflow-hidden mb-12">
            <table className="w-full">
              <thead className="bg-gray-800/50">
                <tr>
                  <th className="px-5 py-3 text-left text-sm font-semibold text-gray-300">Card type</th>
                  <th className="px-5 py-3 text-right text-sm font-semibold text-gray-300">Rate</th>
                  <th className="px-5 py-3 text-right text-sm font-semibold text-gray-300">Card fee</th>
                  <th className="px-5 py-3 text-right text-sm font-semibold text-gray-300">Transaction fee</th>
                  <th className="px-5 py-3 text-right text-sm font-semibold text-gray-300">Total fees</th>
                  <th className="px-5 py-3 text-right text-sm font-semibold text-[#dbf72c]">You receive</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {rippleFees.map((r, i) => (
                  <tr key={i}>
                    <td className="px-5 py-3 text-white font-medium">{r.name}</td>
                    <td className="px-5 py-3 text-gray-300 text-right">{r.rate}</td>
                    <td className="px-5 py-3 text-gray-300 text-right">{r.cardFee}</td>
                    <td className="px-5 py-3 text-gray-300 text-right">{r.txn}</td>
                    <td className="px-5 py-3 text-gray-300 text-right">{r.total}</td>
                    <td className="px-5 py-3 text-[#dbf72c] font-semibold text-right">{r.receive}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile fee cards */}
          <div className="md:hidden space-y-4 mb-12">
            {rippleFees.map((r, i) => (
              <div key={i} className="bg-gray-900/50 border border-gray-800 rounded-2xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-white font-semibold text-lg">{r.name}</span>
                  <span className="text-[#dbf72c] font-bold text-lg">{r.rate}</span>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-gray-400">Card fee</span><span className="text-gray-200">{r.cardFee}</span></div>
                  <div className="flex justify-between"><span className="text-gray-400">Transaction fee</span><span className="text-gray-200">{r.txn}</span></div>
                  <div className="flex justify-between"><span className="text-gray-400">Total fees</span><span className="text-gray-200">{r.total}</span></div>
                  <div className="flex justify-between border-t border-gray-800 pt-2"><span className="text-gray-400">You receive</span><span className="text-[#dbf72c] font-semibold">{r.receive}</span></div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
            <div className="bg-gray-900/50 rounded-2xl p-8 border border-gray-800">
              <h3 className="text-2xl font-bold text-white mb-2">Example: £10,000 Monthly Website Sales</h3>
              <p className="text-gray-400 mb-6">Based on 100 orders at £100 each, including the £3.50 monthly gateway fee:</p>
              <ul className="space-y-3">
                {rippleMonthly.map((row, i) => (
                  <li key={i} className="flex justify-between border-b border-gray-800 pb-3 last:border-0">
                    <span className="text-gray-300">{row[0]}</span>
                    <span className="text-[#dbf72c] font-semibold">{row[1]}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-gray-900/50 rounded-2xl p-8 border border-gray-800">
              <h3 className="text-2xl font-bold text-white mb-6">Ripple&rsquo;s Agreed Terms</h3>
              <ul className="space-y-3">
                {rippleTerms.map((t, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <Zap className="text-[#dbf72c] flex-shrink-0 mt-0.5" size={18} />
                    <span className="text-gray-300">{t}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="max-w-4xl mx-auto text-center">
            <p className="text-gray-300 text-base md:text-lg leading-relaxed mb-6">
              On a typical £100 website order paid by debit card, Ripple would charge £1.15, leaving you with £98.85.
              If you processed £10,000 per month entirely through debit cards, your total Ripple fees would be
              £118.50 per month, including the gateway fee.
            </p>
            <p className="text-gray-300 text-base md:text-lg leading-relaxed">
              We understand that people can get hung up on transaction fees, and rightly so. Every penny counts
              these days. But weigh it against the time you&rsquo;d otherwise spend doing it the old-school way:
              answering the phone, sending emails, sharing bank details, chasing and checking payments. That time
              costs you more than the fees ever will. We&rsquo;ve had clients who were completely bottlenecked by
              manual payments who are now pulling in thousands. Making the process flow properly makes all
              the difference.
            </p>
            <div className="bg-gray-900/50 border border-[#dbf72c]/40 rounded-2xl px-6 py-5 md:px-8 md:py-6 mt-8 mb-2">
              <p className="text-gray-200 text-base md:text-lg">
                To be 100% clear: we get <span className="text-[#dbf72c] font-semibold">no commission, no kickback, nothing</span>{' '}from Ripple. Not even a hug.
                We recommend them simply because they&apos;re good at what they do.
              </p>
            </div>
            <p className="text-gray-500 text-sm mt-4">
              Figures exclude any applicable VAT or additional charges.
            </p>
            <p className="text-gray-500 text-sm mb-8">
              Merchant fees do have a tendency of going up and down as payments fluctuate, so these figures were last
              updated on 17 December 2026. If you&apos;re interested, get in touch and we&apos;ll let you know if
              anything has changed since.
            </p>
            <Link
              href="/services/payment-integration"
              className="inline-flex items-center gap-2 text-[#dbf72c] font-semibold text-lg hover:gap-4 transition-all"
            >
              Learn more about Payment Integration
              <ArrowRight size={20} />
            </Link>
          </div>
        </div>
      </section>

      <section className="py-20 bg-[#0c0f17]">
        <div className="max-w-[1350px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl md:text-5xl font-bold text-white mb-4">
              Trusted by Our Clients
            </h2>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">
              See what our clients say about working with We Are LYNKS.
            </p>
          </div>
          <TrustpilotWidget businessUnitId={process.env.NEXT_PUBLIC_TRUSTPILOT_BUSINESS_UNIT_ID} />
        </div>
      </section>

      <section className="py-20 bg-gradient-to-br from-gray-900 to-gray-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl md:text-5xl font-bold mb-6">
            Ready to Transform Your Business?
          </h2>
          <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto">
            Join hundreds of satisfied clients worldwide who trust We Are LYNKS for their digital success.
          </p>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 bg-[#dbf72c] text-[#0c0f17] px-10 py-5 rounded-full font-semibold text-lg hover:shadow-2xl hover:shadow-[#dbf72c]/50 transition-all duration-300"
          >
            Get Started Today
            <ArrowRight size={20} />
          </Link>
        </div>
      </section>
    </div>
  );
}
