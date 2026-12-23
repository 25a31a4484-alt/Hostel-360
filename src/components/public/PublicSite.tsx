import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Menu,
  MessageSquare,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { useHostel } from '../../context/HostelContext';
import { IMAGE_ASSETS } from '../../data/seedData';
import { PublicPage } from '../../types/hostel';
import { SafeImage, StatusText } from '../common/BrandPrimitives';

interface PublicSiteProps {
  page: PublicPage;
  onNavigate: (page: PublicPage, preselectedHostelId?: string) => void;
  onOpenAssistant: () => void;
  onToast: (type: 'success' | 'error' | 'info', message: string) => void;
}

function getHostelImage(slot: 'campus' | 'room' | 'dining' | 'lounge'): string {
  switch (slot) {
    case 'room':
      return IMAGE_ASSETS.room;
    case 'dining':
      return IMAGE_ASSETS.dining;
    case 'lounge':
      return IMAGE_ASSETS.lounge;
    default:
      return IMAGE_ASSETS.campus;
  }
}

export function PublicSite({ page, onNavigate, onOpenAssistant, onToast }: PublicSiteProps) {
  const { state, darkMode, toggleDarkMode, submitContactMessage } = useHostel();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hostelFilter, setHostelFilter] = useState<'All' | 'Men' | 'Women' | 'Co-Ed Postgraduate'>('All');
  const [hostelSearch, setHostelSearch] = useState('');
  const [contactForm, setContactForm] = useState({ name: '', email: '', subject: '', message: '' });

  const totalCapacity = useMemo(() => state.hostels.reduce((sum, h) => sum + h.capacity, 0), [state.hostels]);
  const totalOccupied = useMemo(() => state.hostels.reduce((sum, h) => sum + h.occupied, 0), [state.hostels]);
  const totalAvailable = Math.max(0, totalCapacity - totalOccupied);

  const filteredHostels = useMemo(() => {
    return state.hostels.filter((h) => {
      const matchesType = hostelFilter === 'All' || h.type === hostelFilter;
      const q = hostelSearch.trim().toLowerCase();
      const matchesQuery =
        !q ||
        h.name.toLowerCase().includes(q) ||
        h.location.toLowerCase().includes(q) ||
        h.zone.toLowerCase().includes(q) ||
        h.facilities.some((f) => f.toLowerCase().includes(q));
      return matchesType && matchesQuery;
    });
  }, [state.hostels, hostelFilter, hostelSearch]);

  const handleNav = (target: PublicPage) => {
    setMobileMenuOpen(false);
    onNavigate(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitContactMessage(contactForm);
    onToast(res.ok ? 'success' : 'error', res.message);
    if (res.ok) setContactForm({ name: '', email: '', subject: '', message: '' });
  };

  const navItems: Array<{ label: string; target: PublicPage }> = [
    { label: 'Home', target: 'home' },
    { label: 'About', target: 'about' },
    { label: 'Features', target: 'features' },
    { label: 'Hostels', target: 'hostels' },
    { label: 'How It Works', target: 'how-it-works' },
    { label: 'Contact', target: 'contact' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6FA] dark:bg-[#0B1220] text-[#263238] dark:text-slate-100">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            onClick={() => handleNav('home')}
            className="text-lg font-extrabold tracking-tight text-[#142B4A] dark:text-white whitespace-nowrap shrink-0"
          >
            HOSTEL 360
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            {navItems.slice(0, 5).map((item) => (
              <button
                key={item.target}
                onClick={() => handleNav(item.target)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  page === item.target
                    ? 'text-[#142B4A] dark:text-white border-[#14B8A6]'
                    : 'border-transparent hover:text-[#142B4A] dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => handleNav('login')}
              className="hidden sm:inline-flex px-4 py-2 text-xs font-semibold text-white bg-[#142B4A] hover:bg-[#1C3A63] dark:bg-[#14B8A6] dark:hover:bg-[#0D9488] dark:text-[#0B192C] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] px-6 py-4 space-y-2">
            {navItems.map((item) => (
              <button
                key={item.target}
                onClick={() => handleNav(item.target)}
                className="block w-full text-left py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800/70"
              >
                {item.label}
              </button>
            ))}
            <div className="pt-3 flex gap-3">
              <button
                onClick={() => handleNav('login')}
                className="flex-1 py-2.5 text-sm font-semibold rounded-lg bg-[#142B4A] text-white"
              >
                Sign In
              </button>
              <button
                onClick={() => handleNav('register')}
                className="flex-1 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-[#142B4A] dark:text-white"
              >
                Register
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {page === 'home' && (
          <>
            {/* Hero Section */}
            <section className="bg-white dark:bg-[#0F172A] border-b border-slate-200 dark:border-slate-800">
              <div className="max-w-7xl mx-auto px-6 py-12 lg:py-16">
                <div className="grid lg:grid-cols-12 gap-10 items-stretch">
                  <div className="lg:col-span-6 flex flex-col justify-center">
                    <p className="text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF] mb-3">
                      Centralized Multi-Hostel Network · 10 Connected Residences
                    </p>
                    <h1
                      className="text-[#142B4A] dark:text-white font-bold tracking-tight leading-[1.08]"
                      style={{ fontSize: 'clamp(2.25rem, 4vw, 3.6rem)', textWrap: 'balance' }}
                    >
                      One Network. Ten Hostels. One Connected Experience.
                    </h1>
                    <p className="mt-5 text-base leading-relaxed text-slate-600 dark:text-slate-300 max-w-xl">
                      HOSTEL 360 unites 10 independent university hostels under a single operational platform. Students keep one permanent Student ID across every hostel transfer, while wardens and the union leader manage admissions, rooms, complaints, and payments with full audit history.
                    </p>
                    <div className="mt-8 flex flex-wrap items-center gap-4">
                      <button
                        onClick={() => handleNav('register')}
                        className="px-6 py-3 rounded-lg bg-[#142B4A] hover:bg-[#1C3A63] dark:bg-[#14B8A6] dark:hover:bg-[#0D9488] dark:text-[#0B192C] text-white text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                      >
                        Apply for Admission
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleNav('hostels')}
                        className="px-4 py-3 text-sm font-semibold text-[#142B4A] dark:text-slate-200 hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors whitespace-nowrap shrink-0"
                      >
                        View All 10 Hostels
                      </button>
                    </div>
                  </div>
                  <div className="lg:col-span-6">
                    <div className="h-full min-h-[280px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
                      <SafeImage
                        src={IMAGE_ASSETS.campus}
                        alt="HOSTEL 360 connected campus residences courtyard"
                        fallbackTitle="HOSTEL 360 Connected Campus"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                </div>

                {/* Full-width 4-column network metrics strip below hero */}
                <div className="mt-12 pt-8 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 lg:grid-cols-4 gap-8">
                  <div>
                    <p className="text-3xl font-bold font-mono tabular-nums text-[#142B4A] dark:text-white">
                      {state.hostels.length}
                    </p>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Connected independent hostels</p>
                  </div>
                  <div>
                    <p className="text-3xl font-bold font-mono tabular-nums text-[#142B4A] dark:text-white">
                      {totalCapacity.toLocaleString('en-IN')}
                    </p>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Total bed capacity (demo data)</p>
                  </div>
                  <div>
                    <p className="text-3xl font-bold font-mono tabular-nums text-[#0D9488] dark:text-[#2DD4BF]">
                      {totalAvailable.toLocaleString('en-IN')}
                    </p>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Currently available seats</p>
                  </div>
                  <div>
                    <p className="text-3xl font-bold font-mono tabular-nums text-[#142B4A] dark:text-white">1 ID</p>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Permanent across every transfer</p>
                  </div>
                </div>
              </div>
            </section>

            {/* Core Capabilities — Asymmetric Bento */}
            <section className="max-w-7xl mx-auto px-6 py-16">
              <div className="max-w-2xl mb-10">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#142B4A] dark:text-white">
                  Built for real multi-hostel operations
                </h2>
                <p className="mt-3 text-slate-600 dark:text-slate-300">
                  Every workflow links the Union Leader, individual hostel wardens, and residents around one authoritative student identity.
                </p>
              </div>
              <div className="grid md:grid-cols-3 gap-6">
                <div className="md:col-span-2 bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-7">
                  <p className="text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF]">01. Signature Workflow</p>
                  <h3 className="mt-2 text-xl font-bold text-[#142B4A] dark:text-white">
                    Permanent Unique Student ID & Centralized Transfers
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300 max-w-2xl">
                    Upon first joining approval, the system assigns an immutable identifier such as <span className="font-mono font-semibold text-[#142B4A] dark:text-white">H360-2026-0006</span>. When a resident transfers from Lotus Courtyard Hostel to Emerald Residency, the same ID carries forward while prior room allocations and departure dates remain permanently archived.
                  </p>
                  <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 border-t border-slate-100 dark:border-slate-800 text-xs">
                    <div>
                      <span className="font-semibold text-[#142B4A] dark:text-white block">1. Student Applies</span>
                      <span className="text-slate-500 dark:text-slate-400 mt-0.5 block">Selects target hostel & reason</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#142B4A] dark:text-white block">2. Capacity Checked</span>
                      <span className="text-slate-500 dark:text-slate-400 mt-0.5 block">Destination warden reviews beds</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#142B4A] dark:text-white block">3. Atomic Update</span>
                      <span className="text-slate-500 dark:text-slate-400 mt-0.5 block">Old record closed, new opened</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#142B4A] dark:text-white block">4. ID Preserved</span>
                      <span className="text-slate-500 dark:text-slate-400 mt-0.5 block">All parties notified instantly</span>
                    </div>
                  </div>
                </div>

                <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-7 flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF]">02. Digital Identity</p>
                    <h3 className="mt-2 text-lg font-bold text-[#142B4A] dark:text-white">
                      QR-Verified Student Cards
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      Residents carry a printable digital ID containing only their non-sensitive verification token, hostel, and room number.
                    </p>
                  </div>
                  <button
                    onClick={() => handleNav('login')}
                    className="mt-6 text-sm font-semibold text-[#142B4A] dark:text-[#2DD4BF] hover:underline inline-flex items-center gap-1.5"
                  >
                    Preview Student Portal <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-7">
                  <p className="text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF]">03. Operations</p>
                  <h3 className="mt-2 text-lg font-bold text-[#142B4A] dark:text-white">
                    Capacity-Safe Rooms & Fees
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    Wardens cannot allocate beyond room capacity or deactivate a hostel with active students. Fee receipts and pending dues stay synchronized across dashboards.
                  </p>
                </div>

                <div className="md:col-span-2 bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-7 flex flex-col sm:flex-row gap-6 items-start sm:items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF]">04. Complaint Triage & Insights</p>
                    <h3 className="mt-2 text-lg font-bold text-[#142B4A] dark:text-white">
                      Faster Resolution with Gemini-Assisted Categorization
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300 max-w-xl">
                      Students receive smart category suggestions across Food, Cleanliness, Maintenance, Facilities, and Security, while the Union Leader tracks escalations and network-wide summaries. Critical approvals always remain under human authority.
                    </p>
                  </div>
                  <button
                    onClick={onOpenAssistant}
                    className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold text-[#142B4A] dark:text-white hover:border-[#14B8A6] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <MessageSquare className="w-4 h-4 text-[#14B8A6]" />
                    Ask Hostel Assistant
                  </button>
                </div>
              </div>
            </section>

            {/* Benefits by Role */}
            <section className="bg-white dark:bg-[#0F172A] border-y border-slate-200 dark:border-slate-800">
              <div className="max-w-7xl mx-auto px-6 py-16">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#142B4A] dark:text-white mb-10">
                  Designed around three clear roles
                </h2>
                <div className="grid md:grid-cols-3 gap-10">
                  <div>
                    <h3 className="text-base font-bold text-[#142B4A] dark:text-white pb-3 border-b border-slate-200 dark:border-slate-800">
                      For Students
                    </h3>
                    <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                      <li className="flex gap-2.5"><CheckCircle2 className="w-4 h-4 text-[#14B8A6] shrink-0 mt-0.5" />One permanent Student ID across all 10 hostels</li>
                      <li className="flex gap-2.5"><CheckCircle2 className="w-4 h-4 text-[#14B8A6] shrink-0 mt-0.5" />Digital QR card, receipts, and full stay timeline</li>
                      <li className="flex gap-2.5"><CheckCircle2 className="w-4 h-4 text-[#14B8A6] shrink-0 mt-0.5" />Tracked hostel transfer requests and complaint updates</li>
                      <li className="flex gap-2.5"><CheckCircle2 className="w-4 h-4 text-[#14B8A6] shrink-0 mt-0.5" />Submit food, cleanliness, and facility ratings</li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#142B4A] dark:text-white pb-3 border-b border-slate-200 dark:border-slate-800">
                      For Wardens
                    </h3>
                    <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                      <li className="flex gap-2.5"><CheckCircle2 className="w-4 h-4 text-[#14B8A6] shrink-0 mt-0.5" />Isolated dashboard scoped to their assigned hostel</li>
                      <li className="flex gap-2.5"><CheckCircle2 className="w-4 h-4 text-[#14B8A6] shrink-0 mt-0.5" />Approve admissions and auto-issue permanent IDs</li>
                      <li className="flex gap-2.5"><CheckCircle2 className="w-4 h-4 text-[#14B8A6] shrink-0 mt-0.5" />Room capacity controls blocking over-allocation</li>
                      <li className="flex gap-2.5"><CheckCircle2 className="w-4 h-4 text-[#14B8A6] shrink-0 mt-0.5" />Incoming transfer review, fees, complaints, and notices</li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#142B4A] dark:text-white pb-3 border-b border-slate-200 dark:border-slate-800">
                      For Administration (Union Leader)
                    </h3>
                    <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                      <li className="flex gap-2.5"><CheckCircle2 className="w-4 h-4 text-[#14B8A6] shrink-0 mt-0.5" />Central visibility across all 10 hostels & wardens</li>
                      <li className="flex gap-2.5"><CheckCircle2 className="w-4 h-4 text-[#14B8A6] shrink-0 mt-0.5" />Search residents globally by permanent Student ID</li>
                      <li className="flex gap-2.5"><CheckCircle2 className="w-4 h-4 text-[#14B8A6] shrink-0 mt-0.5" />Escalate unresolved complaints and audit transfers</li>
                      <li className="flex gap-2.5"><CheckCircle2 className="w-4 h-4 text-[#14B8A6] shrink-0 mt-0.5" />Download CSV financial reports and PHP/MySQL package</li>
                    </ul>
                  </div>
                </div>
              </div>
            </section>

            {/* Preview of Connected Hostels */}
            <section className="max-w-7xl mx-auto px-6 py-16">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#142B4A] dark:text-white">
                    Connected hostels preview
                  </h2>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                    Sample demonstration records representing the 10-hostel network.
                  </p>
                </div>
                <button
                  onClick={() => handleNav('hostels')}
                  className="text-sm font-semibold text-[#142B4A] dark:text-[#2DD4BF] hover:underline inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  Browse all 10 hostels <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              <div className="grid md:grid-cols-3 gap-6">
                {state.hostels.slice(0, 3).map((h) => {
                  const avail = Math.max(0, h.capacity - h.occupied);
                  return (
                    <div
                      key={h.id}
                      className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col"
                    >
                      <div className="aspect-[4/3] overflow-hidden bg-slate-100 dark:bg-slate-900">
                        <SafeImage
                          src={getHostelImage(h.imageSlot)}
                          alt={`${h.name} residence facility`}
                          fallbackTitle={h.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-5 flex-1 flex flex-col">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {h.code} · {h.type} · {h.zone}
                        </p>
                        <h3 className="mt-1 text-lg font-bold text-[#142B4A] dark:text-white">{h.name}</h3>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 flex-1">{h.description}</p>
                        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                          <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                            {avail} seats available
                          </span>
                          <span className="font-mono font-semibold tabular-nums text-[#142B4A] dark:text-white">
                            ₹{h.monthlyFee.toLocaleString('en-IN')}/mo
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Bottom Call to Action */}
            <section className="max-w-7xl mx-auto px-6 pb-16">
              <div className="bg-[#142B4A] text-white rounded-2xl px-8 py-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                    Ready to explore all three connected dashboards?
                  </h2>
                  <p className="mt-2 text-sm text-slate-200 max-w-2xl">
                    Sign in using our interactive sandbox credentials for the Union Leader, any of the 10 Hostel Wardens, or a Student resident—or submit a new joining application right now.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3 shrink-0">
                  <button
                    onClick={() => handleNav('login')}
                    className="px-6 py-3 rounded-lg bg-[#14B8A6] hover:bg-[#0D9488] text-[#0B192C] text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    Open Portal Login
                  </button>
                  <button
                    onClick={() => handleNav('register')}
                    className="px-6 py-3 rounded-lg border border-white/30 hover:bg-white/10 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    Student Registration
                  </button>
                </div>
              </div>
            </section>
          </>
        )}

        {page === 'hostels' && (
          <section className="max-w-7xl mx-auto px-6 py-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
              <div>
                <p className="text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF]">Demo Directory · Live Capacity</p>
                <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#142B4A] dark:text-white">
                  10 Connected Hostels
                </h1>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
                  All records below are realistic sample data for demonstration. Students admitted to any hostel receive a permanent ID usable across the entire network.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={hostelSearch}
                    onChange={(e) => setHostelSearch(e.target.value)}
                    placeholder="Search hostel, zone, facility..."
                    className="pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111B2E] text-[#263238] dark:text-white w-64"
                  />
                </div>
                <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
                  {(['All', 'Men', 'Women', 'Co-Ed Postgraduate'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setHostelFilter(t)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        hostelFilter === t
                          ? 'bg-white dark:bg-[#142B4A] text-[#142B4A] dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-300 hover:text-[#142B4A] dark:hover:text-white'
                      }`}
                    >
                      {t === 'Co-Ed Postgraduate' ? 'PG Co-Ed' : t}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredHostels.map((h) => {
                const available = Math.max(0, h.capacity - h.occupied);
                const occPct = h.capacity > 0 ? Math.round((h.occupied / h.capacity) * 100) : 0;
                return (
                  <div
                    key={h.id}
                    className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[16/9] overflow-hidden bg-slate-100 dark:bg-slate-900">
                      <SafeImage
                        src={getHostelImage(h.imageSlot)}
                        alt={h.name}
                        fallbackTitle={h.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col">
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span>{h.code} · {h.type}</span>
                        <StatusText status={available > 0 ? h.status : 'Full'} />
                      </div>
                      <h2 className="mt-1.5 text-lg font-bold text-[#142B4A] dark:text-white">{h.name}</h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{h.location}</p>
                      <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{h.description}</p>
                      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">Facilities:</span>{' '}
                        {h.facilities.join(' · ')}
                      </p>
                      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">Warden:</span>{' '}
                        {h.wardenName} ({h.wardenPhone})
                      </p>
                      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                        <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                          <span className="text-slate-600 dark:text-slate-300">
                            {h.occupied}/{h.capacity} occupied ({occPct}%)
                          </span>
                          <span className="font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                            {available} seats free
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${occPct >= 90 ? 'bg-amber-500' : 'bg-[#14B8A6]'}`}
                            style={{ width: `${Math.min(100, occPct)}%` }}
                          />
                        </div>
                      </div>
                      <div className="mt-4 flex items-center justify-between">
                        <span className="text-sm font-bold font-mono tabular-nums text-[#142B4A] dark:text-white">
                          ₹{h.monthlyFee.toLocaleString('en-IN')}/mo
                        </span>
                        <button
                          onClick={() => onNavigate('register', h.id)}
                          className="px-3.5 py-2 rounded-lg bg-[#142B4A] hover:bg-[#1C3A63] dark:bg-[#14B8A6] dark:text-[#0B192C] text-white text-xs font-semibold transition-colors"
                        >
                          Apply Here
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {page === 'about' && (
          <section className="max-w-5xl mx-auto px-6 py-14 space-y-10">
            <div>
              <p className="text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF]">About the Platform</p>
              <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[#142B4A] dark:text-white">
                Unifying ten independent residences into one transparent network
              </h1>
              <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
                Traditionally, each campus hostel operates in isolation with paper registers, duplicated student IDs, and unrecorded transfers. HOSTEL 360 replaces fragmented spreadsheets with a single relational identity model: one permanent Student ID issued upon first approval that follows every resident across all 10 hostels for their entire academic tenure.
              </p>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
                <h2 className="text-lg font-bold text-[#142B4A] dark:text-white">Architectural Compatibility</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  This live preview runs as a responsive web interface paired with a complete, separate production source package inside <span className="font-mono">/php-backend/</span> featuring PHP 8+ REST endpoints, PDO prepared statements, session-based RBAC, CSRF protection, and a 16-table MySQL schema (<span className="font-mono">hostel360_db</span>) ready for local XAMPP and phpMyAdmin.
                </p>
              </div>
              <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
                <h2 className="text-lg font-bold text-[#142B4A] dark:text-white">Human-in-the-Loop Governance</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Gemini AI accelerates complaint classification, anonymized feedback synthesis, and management report summaries. Approval of hostel transfers, room allocations, and financial payment confirmations remain strictly under authorized human control.
                </p>
              </div>
            </div>
            <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
              <SafeImage
                src={IMAGE_ASSETS.lounge}
                alt="HOSTEL 360 quiet student study lounge"
                fallbackTitle="Study Lounge"
                className="w-full h-full object-cover"
              />
            </div>
          </section>
        )}

        {page === 'features' && (
          <section className="max-w-7xl mx-auto px-6 py-14">
            <h1 className="text-3xl font-bold tracking-tight text-[#142B4A] dark:text-white">Platform Capabilities</h1>
            <p className="mt-2 text-slate-600 dark:text-slate-300 max-w-2xl">
              Every module required for centralized multi-hostel governance, resident comfort, and transparent audits.
            </p>
            <div className="mt-10 grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                { num: '01', title: 'Permanent Student ID', text: 'Globally unique ID generated once upon first joining approval. Never changes or duplicates across transfers.' },
                { num: '02', title: 'Inter-Hostel Transfer Engine', text: 'Enforces single active allocation, blocks duplicate requests, checks destination room capacity, and archives history.' },
                { num: '03', title: 'Room & Bed Inventory', text: 'Floor-level room tracking with automatic occupancy adjustments and safeguards preventing over-allocation.' },
                { num: '04', title: 'QR Digital ID Card', text: 'Printable resident card embedding only a non-sensitive verification token for gate and mess verification.' },
                { num: '05', title: 'Complaints & Escalations', text: 'Category triage across Food, Cleanliness, Maintenance, Facilities, and Security with escalation to Union Leader.' },
                { num: '06', title: 'Payments & Receipts', text: 'Fee records, overdue tracking, payment confirmations, printable receipts, and downloadable CSV ledger reports.' },
                { num: '07', title: 'Reviews & Feedback', text: 'Separate ratings for food quality, cleanliness, and facilities with direct warden response threads.' },
                { num: '08', title: 'Role-Scoped Notifications', text: 'Targeted unread alerts for transfers, admissions, complaints, fee reminders, and hostel announcements.' },
                { num: '09', title: 'Gemini AI Analytics', text: 'Server-side AI complaint classification, anonymized review summaries, issue pattern insights, and report briefings.' },
              ].map((f) => (
                <div key={f.num} className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
                  <p className="text-xs font-mono font-semibold text-[#0D9488] dark:text-[#2DD4BF]">{f.num}</p>
                  <h2 className="mt-2 text-lg font-bold text-[#142B4A] dark:text-white">{f.title}</h2>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{f.text}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {page === 'how-it-works' && (
          <section className="max-w-5xl mx-auto px-6 py-14 space-y-8">
            <div>
              <p className="text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF]">End-to-End Lifecycle</p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#142B4A] dark:text-white">
                How permanent IDs and hostel transfers work
              </h1>
            </div>
            <div className="space-y-4">
              {[
                { step: 'Step 01', title: 'Student Submits Joining Application', desc: 'A prospective resident selects one of the 10 connected hostels, enters academic and emergency details, attaches verification documents, and creates account credentials.' },
                { step: 'Step 02', title: 'Warden Verifies & Issues Permanent ID', desc: 'The hostel warden reviews the application, verifies room bed availability, and approves admission. HOSTEL 360 generates one permanent ID (e.g., H360-2026-0006) and prevents duplicate email/profile records.' },
                { step: 'Step 03', title: 'Student Requests Inter-Hostel Transfer', desc: 'Later, if the resident needs to move closer to labs or upgrade rooms, they submit a transfer request choosing a destination hostel and clear reason. Only one active transfer is allowed at a time.' },
                { step: 'Step 04', title: 'Destination Warden Reviews Capacity', desc: 'The incoming warden sees the student’s existing permanent ID, previous hostel history, and real-time room availability before marking Under Review, Approving, or Rejecting with remarks.' },
                { step: 'Step 05', title: 'Atomic Database Transaction', desc: 'Upon approval, the previous active hostel history row is closed with a leaving date, a new active row is created, bed counts adjust in both hostels, the same Student ID remains untouched, and notifications go out to all parties.' },
              ].map((s) => (
                <div key={s.step} className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row gap-4">
                  <span className="text-xs font-mono font-semibold text-[#0D9488] dark:text-[#2DD4BF] whitespace-nowrap pt-1">{s.step}</span>
                  <div>
                    <h2 className="text-base font-bold text-[#142B4A] dark:text-white">{s.title}</h2>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="pt-4">
              <button
                onClick={() => handleNav('register')}
                className="px-6 py-3 rounded-lg bg-[#142B4A] text-white text-sm font-semibold hover:bg-[#1C3A63] dark:bg-[#14B8A6] dark:text-[#0B192C]"
              >
                Start a Joining Application
              </button>
            </div>
          </section>
        )}

        {page === 'contact' && (
          <section className="max-w-5xl mx-auto px-6 py-14 grid lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF]">Central Helpdesk</p>
              <h1 className="text-3xl font-bold tracking-tight text-[#142B4A] dark:text-white">Contact HOSTEL 360</h1>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Questions about admissions, inter-hostel transfers, or deploying the PHP 8+ / MySQL package on XAMPP? Send a note to the network desk.
              </p>
              <div className="pt-4 space-y-3 text-sm border-t border-slate-200 dark:border-slate-800">
                <p><span className="font-semibold text-[#142B4A] dark:text-white">Email:</span> {state.settings.supportEmail}</p>
                <p><span className="font-semibold text-[#142B4A] dark:text-white">Phone:</span> {state.settings.supportPhone}</p>
                <p><span className="font-semibold text-[#142B4A] dark:text-white">Office Hours:</span> Mon – Sat, 9:00 AM – 6:00 PM</p>
              </div>
            </div>
            <form
              onSubmit={handleContactSubmit}
              className="lg:col-span-7 bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
            >
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    value={contactForm.name}
                    onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">Email Address</label>
                  <input
                    type="email"
                    required
                    value={contactForm.email}
                    onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">Subject</label>
                <input
                  type="text"
                  value={contactForm.subject}
                  onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                  placeholder="Admission inquiry, transfer policy, technical support"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">Message</label>
                <textarea
                  rows={4}
                  required
                  value={contactForm.message}
                  onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-[#142B4A] hover:bg-[#1C3A63] dark:bg-[#14B8A6] dark:text-[#0B192C] text-white text-sm font-semibold"
              >
                Send Inquiry
              </button>
            </form>
          </section>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="bg-white dark:bg-[#0F172A] border-t border-slate-200 dark:border-slate-800 no-print">
        <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-[#142B4A] dark:text-white font-bold">
              <Building2 className="w-5 h-5 text-[#14B8A6]" />
              <span>HOSTEL 360</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              One Network. Ten Hostels. One Connected Experience. · Sample demo data shown in interactive preview.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-600 dark:text-slate-300">
            <button onClick={() => handleNav('about')} className="hover:text-[#142B4A] dark:hover:text-white">About</button>
            <button onClick={() => handleNav('hostels')} className="hover:text-[#142B4A] dark:hover:text-white">Hostels</button>
            <button onClick={() => handleNav('contact')} className="hover:text-[#142B4A] dark:hover:text-white">Contact</button>
            <button onClick={onOpenAssistant} className="hover:text-[#142B4A] dark:hover:text-white">Assistant</button>
            <button
              onClick={toggleDarkMode}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:border-[#14B8A6]"
              aria-label="Toggle color theme"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              {darkMode ? 'Light' : 'Dark'}
            </button>
            <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-[#14B8A6]" />
              PHP 8+ & MySQL package included
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
