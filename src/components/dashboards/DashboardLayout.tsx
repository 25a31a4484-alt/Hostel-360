import React, { useState } from 'react';
import {
  Bell,
  Building2,
  KeyRound,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { useHostel } from '../../context/HostelContext';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

interface DashboardLayoutProps {
  roleLabel: string;
  contextSubtitle: string;
  navItems: NavItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  onOpenAssistant: () => void;
  onToast: (type: 'success' | 'error' | 'info', message: string) => void;
  children: React.ReactNode;
}

export function DashboardLayout({
  roleLabel,
  contextSubtitle,
  navItems,
  activeTab,
  onSelectTab,
  onOpenAssistant,
  onToast,
  children,
}: DashboardLayoutProps) {
  const {
    currentUser,
    logout,
    darkMode,
    toggleDarkMode,
    visibleNotifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    changePassword,
  } = useHostel();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' });

  const activeLabel = navItems.find((n) => n.id === activeTab)?.label || 'Overview';

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (pwForm.next !== pwForm.confirm) {
      onToast('error', 'New passwords do not match.');
      return;
    }
    const res = changePassword(pwForm.current, pwForm.next);
    onToast(res.ok ? 'success' : 'error', res.message);
    if (res.ok) {
      setPwOpen(false);
      setPwForm({ current: '', next: '', confirm: '' });
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F4F6FA] dark:bg-[#0B1220] text-[#263238] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 bg-[#142B4A] text-white border-r border-[#0E213A] no-print">
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-white/10">
          <Building2 className="w-5 h-5 text-[#14B8A6] shrink-0" />
          <span className="text-base font-extrabold tracking-tight whitespace-nowrap">HOSTEL 360</span>
        </div>

        <div className="px-5 py-4 border-b border-white/10">
          <p className="text-[11px] font-medium text-[#2DD4BF]">{roleLabel}</p>
          <p className="mt-0.5 text-sm font-semibold truncate">{currentUser?.name}</p>
          <p className="text-xs text-slate-300 truncate">{contextSubtitle}</p>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#14B8A6] text-[#0B192C]'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className={`text-xs font-mono tabular-nums font-semibold px-1.5 py-0.5 rounded ${
                      active ? 'bg-[#0B192C]/15 text-[#0B192C]' : 'bg-white/15 text-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-1">
          <button
            onClick={() => setPwOpen(true)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-200 hover:bg-white/10"
          >
            <KeyRound className="w-4 h-4 shrink-0" />
            <span>Change Password</span>
          </button>
          <button
            onClick={logout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-rose-200 hover:bg-rose-500/20"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex bg-slate-950/50 no-print">
          <aside className="w-72 bg-[#142B4A] text-white flex flex-col h-full">
            <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
              <span className="font-extrabold tracking-tight">HOSTEL 360</span>
              <button onClick={() => setSidebarOpen(false)} className="p-1.5 text-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-5 py-3 border-b border-white/10">
              <p className="text-[11px] font-medium text-[#2DD4BF]">{roleLabel}</p>
              <p className="text-sm font-semibold">{currentUser?.name}</p>
              <p className="text-xs text-slate-300">{contextSubtitle}</p>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onSelectTab(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium ${
                      active ? 'bg-[#14B8A6] text-[#0B192C]' : 'text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span className="text-xs font-mono tabular-nums">{item.badge}</span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-white/10 flex gap-2">
              <button
                onClick={() => {
                  setSidebarOpen(false);
                  setPwOpen(true);
                }}
                className="flex-1 py-2 text-xs rounded-lg bg-white/10 text-white"
              >
                Password
              </button>
              <button onClick={logout} className="flex-1 py-2 text-xs rounded-lg bg-rose-500/20 text-rose-100">
                Sign Out
              </button>
            </div>
          </aside>
          <div className="flex-1" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white dark:bg-[#0F172A] border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {roleLabel} / <span className="text-[#142B4A] dark:text-white font-semibold">{activeLabel}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={onOpenAssistant}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#14B8A6] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#14B8A6]" />
              <span className="hidden sm:inline">Assistant</span>
            </button>
            <button
              onClick={toggleDarkMode}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#14B8A6]"
              aria-label="Toggle light or dark mode"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <div className="relative">
              <button
                onClick={() => setNotifOpen((v) => !v)}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#14B8A6] relative"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-mono font-semibold flex items-center justify-center">
                    {unreadNotificationCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#142B4A] dark:text-white">
                      Notifications ({unreadNotificationCount} unread)
                    </span>
                    <button
                      onClick={markAllNotificationsRead}
                      className="text-[11px] font-medium text-[#0D9488] hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {visibleNotifications.length === 0 ? (
                      <p className="p-4 text-xs text-slate-500">No notifications yet.</p>
                    ) : (
                      visibleNotifications.slice(0, 12).map((n) => {
                        const unread = currentUser ? !n.readBy.includes(currentUser.id) : false;
                        return (
                          <button
                            key={n.id}
                            onClick={() => markNotificationRead(n.id)}
                            className={`w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors ${
                              unread ? 'bg-[#14B8A6]/5' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                              <span className={unread ? 'font-semibold text-[#0D9488]' : ''}>{n.category}</span>
                              <span className="font-mono">{n.createdAt}</span>
                            </div>
                            <p className="mt-1 text-xs font-semibold text-[#142B4A] dark:text-white">{n.title}</p>
                            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 leading-snug">{n.message}</p>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>

      {/* Change Password Modal */}
      {pwOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4 no-print">
          <form
            onSubmit={handlePasswordChange}
            className="w-full max-w-sm bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#142B4A] dark:text-white">Change Password</h3>
              <button type="button" onClick={() => setPwOpen(false)} className="text-slate-500">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Current Password</label>
              <input
                type="password"
                required
                value={pwForm.current}
                onChange={(e) => setPwForm({ ...pwForm, current: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">New Password (min 8 chars)</label>
              <input
                type="password"
                required
                minLength={8}
                value={pwForm.next}
                onChange={(e) => setPwForm({ ...pwForm, next: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Confirm New Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={pwForm.confirm}
                onChange={(e) => setPwForm({ ...pwForm, confirm: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPwOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#142B4A] text-white dark:bg-[#14B8A6] dark:text-[#0B192C]">
                Update Password
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
