'use client';

import { useSession, signOut } from 'next-auth/react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { Users, Mail, FileText, LogOut, LayoutDashboard, Briefcase, Calendar, Receipt, Sun, Moon, Inbox, FileSignature, Target } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const linkClass = (href: string) =>
    `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
      pathname === href
        ? 'bg-gray-800 text-[#dbf72c]'
        : 'text-gray-300 hover:bg-gray-800 hover:text-[#dbf72c]'
    }`;
  const [light, setLight] = useState(false);

  useEffect(() => {
    setLight(localStorage.getItem('admin-theme') === 'light');
  }, []);

  const toggleTheme = () => {
    const next = !light;
    setLight(next);
    localStorage.setItem('admin-theme', next ? 'light' : 'dark');
  };

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/admin/login');
    }
  }, [status, router]);

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-[#0c0f17] flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  return (
    <div className={`min-h-screen bg-[#0c0f17] ${light ? 'admin-light' : ''}`}>
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-gray-900 border-r border-gray-800 flex flex-col">
        <div className="p-6 border-b border-gray-800">
          <img src="/new-logo.png" alt="We Are LYNKS" className="h-10 w-auto" />
        </div>

        <nav className="px-4 py-4 space-y-2 flex-1 overflow-y-auto">
          <Link
            href="/admin/dashboard"
            className={linkClass("/admin/dashboard")}
          >
            <LayoutDashboard size={20} />
            <span>Dashboard</span>
          </Link>
          <Link
            href="/admin/dashboard/queries"
            className={linkClass("/admin/dashboard/queries")}
          >
            <Inbox size={20} />
            <span>Queries</span>
          </Link>
          <Link
            href="/admin/dashboard/newsletter"
            className={linkClass("/admin/dashboard/newsletter")}
          >
            <Mail size={20} />
            <span>Newsletter</span>
          </Link>
          <Link
            href="/admin/dashboard/meetings"
            className={linkClass("/admin/dashboard/meetings")}
          >
            <Calendar size={20} />
            <span>Meetings</span>
          </Link>
          <Link
            href="/admin/dashboard/contacts"
            className={linkClass("/admin/dashboard/contacts")}
          >
            <Users size={20} />
            <span>Contacts</span>
          </Link>
          <Link
            href="/admin/dashboard/leads"
            className={linkClass("/admin/dashboard/leads")}
          >
            <Target size={20} />
            <span>Leads</span>
          </Link>
          <Link
            href="/admin/dashboard/quotes"
            className={linkClass("/admin/dashboard/quotes")}
          >
            <FileText size={20} />
            <span>Quotes</span>
          </Link>
          <Link
            href="/admin/dashboard/invoices"
            className={linkClass("/admin/dashboard/invoices")}
          >
            <Receipt size={20} />
            <span>Invoices</span>
          </Link>
          <Link
            href="/admin/dashboard/proposals"
            className={linkClass("/admin/dashboard/proposals")}
          >
            <FileSignature size={20} />
            <span>Proposals</span>
          </Link>
          <Link
            href="/admin/dashboard/portfolio"
            className={linkClass("/admin/dashboard/portfolio")}
          >
            <Briefcase size={20} />
            <span>Portfolio</span>
          </Link>
        </nav>

        <div className="p-4 space-y-2 border-t border-gray-800">
          <button
            onClick={toggleTheme}
            className="flex items-center gap-3 w-full px-4 py-3 rounded-lg text-gray-300 hover:bg-gray-800 hover:text-[#dbf72c] transition-colors"
          >
            {light ? <Moon size={20} /> : <Sun size={20} />}
            <span>{light ? 'Dark Mode' : 'Light Mode'}</span>
          </button>
          <button
            onClick={() => signOut({ callbackUrl: '/admin/login' })}
            className="flex items-center gap-3 w-full px-4 py-3 rounded-lg text-gray-300 hover:bg-gray-800 hover:text-red-400 transition-colors"
          >
            <LogOut size={20} />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="ml-64 p-8">
        {children}
      </div>
    </div>
  );
}
