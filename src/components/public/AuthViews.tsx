import React, { useState } from 'react';
import { ArrowLeft, KeyRound, ShieldCheck, UserPlus } from 'lucide-react';
import { useHostel } from '../../context/HostelContext';
import { PublicPage } from '../../types/hostel';
import { IMAGE_ASSETS } from '../../data/seedData';
import { SafeImage } from '../common/BrandPrimitives';

interface AuthViewsProps {
  mode: 'login' | 'register' | 'forgot-password';
  preselectedHostelId?: string;
  onNavigate: (page: PublicPage) => void;
  onToast: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function AuthViews({ mode, preselectedHostelId, onNavigate, onToast }: AuthViewsProps) {
  const { state, login, submitJoiningRequest, requestPasswordReset } = useHostel();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [regForm, setRegForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    department: 'Computer Science & Engineering',
    yearOfStudy: '1st Year',
    preferredHostelId: preselectedHostelId || state.hostels[0]?.id || 'h-01',
    emergencyContactName: '',
    emergencyContactPhone: '',
    documentLabel: 'University_Admission_Letter.pdf',
    statement: '',
    password: '',
  });

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const res = login(email, password);
    if (!res.ok) {
      setErrorMsg(res.message);
      return;
    }
    onToast('success', res.message);
  };

  const quickFill = (targetEmail: string, targetPass: string) => {
    setEmail(targetEmail);
    setPassword(targetPass);
    setErrorMsg('');
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    const res = submitJoiningRequest(regForm);
    if (!res.ok) {
      setErrorMsg(res.message);
      return;
    }
    setSuccessMsg(res.message);
    onToast('success', res.message);
    setRegForm({
      ...regForm,
      fullName: '',
      email: '',
      phone: '',
      emergencyContactName: '',
      emergencyContactPhone: '',
      statement: '',
      password: '',
    });
  };

  const handleResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    const res = requestPasswordReset(resetEmail);
    if (!res.ok) {
      setErrorMsg(res.message);
      return;
    }
    setSuccessMsg(res.message);
  };

  return (
    <div className="min-h-screen bg-[#F4F6FA] dark:bg-[#0B1220] flex flex-col">
      <header className="h-16 bg-white dark:bg-[#0F172A] border-b border-slate-200 dark:border-slate-800 px-6 flex items-center justify-between">
        <button
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#142B4A] dark:text-white hover:text-[#0D9488]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to HOSTEL 360
        </button>
        <div className="flex items-center gap-4 text-xs font-medium">
          <button
            onClick={() => onNavigate('login')}
            className={mode === 'login' ? 'text-[#0D9488] font-semibold' : 'text-slate-600 dark:text-slate-300'}
          >
            Login
          </button>
          <button
            onClick={() => onNavigate('register')}
            className={mode === 'register' ? 'text-[#0D9488] font-semibold' : 'text-slate-600 dark:text-slate-300'}
          >
            Student Registration
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-5xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden grid lg:grid-cols-12 items-stretch">
          {/* Left editorial panel */}
          <div className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-[#142B4A] text-white p-8 relative overflow-hidden">
            <div className="relative z-10">
              <p className="text-xs font-semibold text-[#2DD4BF]">Role-Based Portal Access</p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight leading-snug">
                {mode === 'register'
                  ? 'Apply once. Keep one Student ID across all 10 hostels.'
                  : mode === 'forgot-password'
                  ? 'Secure password recovery workflow.'
                  : 'One Network. Ten Hostels. One Connected Experience.'}
              </h1>
              <p className="mt-3 text-sm text-slate-200 leading-relaxed">
                This interactive preview enforces role-based access for Union Leader, Wardens, and Students. Full PHP 8+ sessions, CSRF tokens, PDO prepared queries, and bcrypt password hashing are included in <span className="font-mono">/php-backend/</span>.
              </p>
            </div>
            <div className="mt-6 rounded-xl overflow-hidden border border-white/15 h-44 relative z-10">
              <SafeImage
                src={IMAGE_ASSETS.room}
                alt="Modern student hostel room"
                fallbackTitle="Connected Hostels"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="mt-6 flex items-center gap-2 text-xs text-slate-300 relative z-10">
              <ShieldCheck className="w-4 h-4 text-[#2DD4BF]" />
              <span>Protected RBAC · Full audit trail preserved</span>
            </div>
          </div>

          {/* Right form panel */}
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
            {mode === 'login' && (
              <div>
                <h2 className="text-2xl font-bold text-[#142B4A] dark:text-white">Sign in to HOSTEL 360</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Enter your credentials to redirect directly to your role dashboard.
                </p>

                {errorMsg && (
                  <div className="mt-4 px-4 py-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-sm text-rose-800 dark:text-rose-200">
                    {errorMsg}
                  </div>
                )}

                <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Email address</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@hostel360.demo"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-[#263238] dark:text-white"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Password</label>
                      <button
                        type="button"
                        onClick={() => onNavigate('forgot-password')}
                        className="text-xs font-medium text-[#0D9488] hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-[#263238] dark:text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-lg bg-[#142B4A] hover:bg-[#1C3A63] dark:bg-[#14B8A6] dark:hover:bg-[#0D9488] dark:text-[#0B192C] text-white text-sm font-semibold transition-colors"
                  >
                    Sign In
                  </button>
                </form>

                {/* Sandbox quick fill accounts clearly labeled as demo */}
                <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
                    Demo Preview Sandbox Accounts (click to populate credentials)
                  </p>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {[
                      { label: 'Union Leader (Super Admin)', email: 'admin@hostel360.demo', pass: 'Admin@360' },
                      { label: 'Warden — Emerald Residency', email: 'warden.emerald@hostel360.demo', pass: 'Warden@360' },
                      { label: 'Warden — Sapphire Hall', email: 'warden.sapphire@hostel360.demo', pass: 'Warden@360' },
                      { label: 'Student — Aaliya (H360-2024-0001)', email: 'aaliya.student@hostel360.demo', pass: 'Student@360' },
                    ].map((acc) => (
                      <button
                        key={acc.email}
                        type="button"
                        onClick={() => quickFill(acc.email, acc.pass)}
                        className="text-left px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#14B8A6] transition-colors"
                      >
                        <p className="text-xs font-semibold text-[#142B4A] dark:text-white">{acc.label}</p>
                        <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">{acc.email}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <p className="mt-6 text-xs text-center text-slate-500 dark:text-slate-400">
                  New student?{' '}
                  <button onClick={() => onNavigate('register')} className="font-semibold text-[#0D9488] hover:underline">
                    Submit a joining application
                  </button>
                </p>
              </div>
            )}

            {mode === 'register' && (
              <div>
                <div className="flex items-center gap-2 text-[#142B4A] dark:text-white">
                  <UserPlus className="w-5 h-5 text-[#14B8A6]" />
                  <h2 className="text-2xl font-bold">Student Joining Registration</h2>
                </div>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Your preferred hostel warden reviews this request. Upon first approval, your permanent Student ID is generated automatically.
                </p>

                {errorMsg && (
                  <div className="mt-4 px-4 py-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-sm text-rose-800 dark:text-rose-200">
                    {errorMsg}
                  </div>
                )}
                {successMsg && (
                  <div className="mt-4 px-4 py-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-sm text-emerald-900 dark:text-emerald-200">
                    {successMsg}
                  </div>
                )}

                <form onSubmit={handleRegisterSubmit} className="mt-5 space-y-3.5">
                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium mb-1">Full Name</label>
                      <input
                        type="text"
                        required
                        value={regForm.fullName}
                        onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Email Address</label>
                      <input
                        type="email"
                        required
                        value={regForm.email}
                        onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Phone Number</label>
                      <input
                        type="tel"
                        required
                        value={regForm.phone}
                        onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Preferred Hostel</label>
                      <select
                        value={regForm.preferredHostelId}
                        onChange={(e) => setRegForm({ ...regForm, preferredHostelId: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                      >
                        {state.hostels.map((h) => (
                          <option key={h.id} value={h.id}>
                            {h.name} ({Math.max(0, h.capacity - h.occupied)} free)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Department</label>
                      <input
                        type="text"
                        required
                        value={regForm.department}
                        onChange={(e) => setRegForm({ ...regForm, department: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Year of Study</label>
                      <select
                        value={regForm.yearOfStudy}
                        onChange={(e) => setRegForm({ ...regForm, yearOfStudy: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                      >
                        <option>1st Year</option>
                        <option>2nd Year</option>
                        <option>3rd Year</option>
                        <option>4th Year</option>
                        <option>1st Year PG</option>
                        <option>2nd Year PG</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Emergency Contact Name</label>
                      <input
                        type="text"
                        required
                        value={regForm.emergencyContactName}
                        onChange={(e) => setRegForm({ ...regForm, emergencyContactName: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Emergency Phone</label>
                      <input
                        type="tel"
                        required
                        value={regForm.emergencyContactPhone}
                        onChange={(e) => setRegForm({ ...regForm, emergencyContactPhone: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium mb-1">Verification Document Reference</label>
                      <input
                        type="text"
                        value={regForm.documentLabel}
                        onChange={(e) => setRegForm({ ...regForm, documentLabel: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Account Password (min 8 chars)</label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={regForm.password}
                        onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Joining Statement / Preference Note</label>
                    <textarea
                      rows={2}
                      value={regForm.statement}
                      onChange={(e) => setRegForm({ ...regForm, statement: e.target.value })}
                      placeholder="Brief note for the hostel warden..."
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-lg bg-[#142B4A] hover:bg-[#1C3A63] dark:bg-[#14B8A6] dark:text-[#0B192C] text-white text-sm font-semibold"
                  >
                    Submit Joining Application
                  </button>
                </form>
              </div>
            )}

            {mode === 'forgot-password' && (
              <div>
                <div className="flex items-center gap-2 text-[#142B4A] dark:text-white">
                  <KeyRound className="w-5 h-5 text-[#14B8A6]" />
                  <h2 className="text-2xl font-bold">Reset Password</h2>
                </div>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Enter your registered email address to request a password reset token.
                </p>

                {errorMsg && (
                  <div className="mt-4 px-4 py-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-sm text-rose-800 dark:text-rose-200">
                    {errorMsg}
                  </div>
                )}
                {successMsg && (
                  <div className="mt-4 px-4 py-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-sm text-emerald-900 dark:text-emerald-200">
                    {successMsg}
                  </div>
                )}

                <form onSubmit={handleResetSubmit} className="mt-6 space-y-4">
                  <div>
                    <label className="block text-xs font-medium mb-1.5">Registered Email</label>
                    <input
                      type="email"
                      required
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-lg bg-[#142B4A] text-white text-sm font-semibold hover:bg-[#1C3A63] dark:bg-[#14B8A6] dark:text-[#0B192C]"
                  >
                    Request Reset Link
                  </button>
                </form>
                <button
                  onClick={() => onNavigate('login')}
                  className="mt-5 text-xs font-semibold text-[#0D9488] hover:underline"
                >
                  Return to Sign In
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
