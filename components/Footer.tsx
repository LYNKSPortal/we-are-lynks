'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Mail, Phone, MapPin } from 'lucide-react';
import { useState, FormEvent } from 'react';

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const [formData, setFormData] = useState({ name: '', email: '' });
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus('loading');
    setMessage('');

    try {
      const response = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (response.ok) {
        setStatus('success');
        setMessage(data.message);
        setFormData({ name: '', email: '' });
      } else {
        setStatus('error');
        setMessage(data.error);
      }
    } catch (error) {
      setStatus('error');
      setMessage('Failed to subscribe. Please try again.');
    }
  };

  return (
    <footer className="bg-[#0c0f17] text-gray-300 border-t border-gray-800 w-full">
      <div className="px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 text-center">
          <div>
            <div className="mb-4 flex justify-center">
              <Image
                src="/new-logo.png"
                alt="We Are LYNKS Logo"
                width={3000}
                height={825}
                className="h-auto w-[300px]"
              />
            </div>
            <p className="text-sm text-gray-400 mb-4">
              Global IT & Marketing Solutions. We specialize in creating exceptional digital experiences that transform businesses worldwide. From cutting-edge web development to stunning design, we deliver innovative solutions that drive real results for our clients across the globe.
            </p>
            <div className="flex space-x-4 justify-center">
              <a href="#" className="hover:text-[#dbf72c] transition-colors" aria-label="Facebook">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
              </a>
              <a href="#" className="hover:text-[#dbf72c] transition-colors" aria-label="Twitter">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
                </svg>
              </a>
              <a href="#" className="hover:text-[#dbf72c] transition-colors" aria-label="Instagram">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                </svg>
              </a>
              <a href="#" className="hover:text-[#dbf72c] transition-colors" aria-label="LinkedIn">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                </svg>
              </a>
              <a href="#" className="hover:text-[#dbf72c] transition-colors" aria-label="YouTube">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                </svg>
              </a>
            </div>
          </div>

          <div className="max-w-xs mx-auto">
            <h3 className="text-white font-semibold mb-4">Our Newsletter</h3>
            <p className="text-sm text-gray-400 mb-4">
              Stay updated with our latest news:
            </p>
            <form onSubmit={handleSubmit} className="space-y-2">
              <input
                type="text"
                placeholder="Enter your name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                disabled={status === 'loading'}
                className="w-full px-4 py-2 rounded-lg bg-gray-800 border border-gray-700 text-white placeholder-gray-500 focus:outline-none focus:border-[#dbf72c] transition-colors text-sm disabled:opacity-50"
              />
              <input
                type="email"
                placeholder="Enter your email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
                disabled={status === 'loading'}
                className="w-full px-4 py-2 rounded-lg bg-gray-800 border border-gray-700 text-white placeholder-gray-500 focus:outline-none focus:border-[#dbf72c] transition-colors text-sm disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={status === 'loading'}
                className="w-full bg-[#dbf72c] text-[#0c0f17] px-4 py-2 rounded-lg font-semibold hover:shadow-lg hover:shadow-[#dbf72c]/50 transition-all duration-300 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {status === 'loading' ? 'Subscribing...' : 'Subscribe'}
              </button>
              {message && (
                <p className={`text-sm text-center ${status === 'success' ? 'text-[#dbf72c]' : 'text-red-400'}`}>
                  {message}
                </p>
              )}
            </form>
          </div>

          <div>
            <h3 className="text-white font-semibold mb-4">Quick Links</h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/" className="hover:text-[#dbf72c] transition-colors">Homepage</Link></li>
              <li><Link href="/services" className="hover:text-[#dbf72c] transition-colors">Our Services</Link></li>
              <li><Link href="/portfolio" className="hover:text-[#dbf72c] transition-colors">Portfolio</Link></li>
              <li><Link href="/about" className="hover:text-[#dbf72c] transition-colors">About Us</Link></li>
              <li><Link href="/contact" className="hover:text-[#dbf72c] transition-colors">Contact Us</Link></li>
              <li><Link href="/quote" className="hover:text-[#dbf72c] transition-colors">Get a Quote</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-white font-semibold mb-4">Book a Meeting</h3>
            <Image
              src="/calendly-neon-logo.png"
              alt="Calendly"
              width={3000}
              height={725}
              className="w-[225px] h-auto mb-4 mx-auto"
            />
            <p className="text-sm text-gray-400 mb-4">
              If you would like to book a meeting or would like to request a call back, please click below
            </p>
            <a
              href="https://calendly.com/wearelynks-support"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block bg-[#dbf72c] text-[#0c0f17] px-6 py-2 rounded-lg font-semibold hover:shadow-lg hover:shadow-[#dbf72c]/50 transition-all duration-300 text-sm"
            >
              Book Now
            </a>
          </div>
        </div>

      </div>
      <div className="border-t border-gray-800 mt-8 pt-8 px-4 sm:px-6 lg:px-8 pb-8">
        <div className="flex flex-col lg:flex-row justify-between items-center gap-4 text-sm text-gray-400">
          <p>&copy; {currentYear} We Are LYNKS. All rights reserved.</p>
          <div className="flex items-center gap-2 text-white font-medium">
            <span>Proud Manx Business</span>
            <Image
              src="/iom-flag-icon.png"
              alt="Isle of Man Flag"
              width={40}
              height={40}
              className="w-[40px] h-auto"
            />
          </div>
          <div className="flex gap-6">
            <Link href="/terms" className="hover:text-[#dbf72c] transition-colors">
              Terms & Conditions
            </Link>
            <Link href="/privacy" className="hover:text-[#dbf72c] transition-colors">
              Privacy Policy
            </Link>
          </div>
        </div>
        <p className="text-xs text-gray-500 text-center mt-6">
          We Are LYNKS is a trading name of YELLOWBUSH LIMITED, a company incorporated in the Isle of Man under the Companies Acts 1931&ndash;2004 (Company No. 132894C). Registered Office: Unit 02, Hills Meadow Industrial Estate, Peel Road, Douglas, IM1 5EA, Isle of Man.
        </p>
      </div>
    </footer>
  );
}
