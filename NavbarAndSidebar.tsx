import { useState } from 'react';
import {
  LayoutDashboard,
  Store,
  Wallet,
  BookOpenCheck,
  GraduationCap,
  CalendarDays,
  Trophy,
  BarChart3,
  UserCircle,
  Bell,
  Sun,
  Moon,
  RotateCcw,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  CheckCheck,
  Trash2,
  Database,
  AlertTriangle,
  Settings,
  LogIn,
  LogOut,
} from 'lucide-react';
import type { Member, NotificationItem, ThemeMode, UserPreferences } from '../types/skillswap.ts';
import { STUDENT_ROLL_NUMBER } from '../config/appConfig.ts';
import type { NavTab } from './AINavigator.tsx';
import { Avatar } from './Avatar.tsx';
import { SkillSwapLogo } from './BrandLogo.tsx';
import { formatUserTime } from '../lib/dateFormat.ts';

interface NavbarAndSidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  members: Member[];
  currentMember: Member;
  preferences?: UserPreferences;
  isAuthenticatedUser: boolean;
  onSwitchMember: (memberId: string) => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  onLogout: () => Promise<void>;
  notifications: NotificationItem[];
  onNotificationAction: (
    action: 'mark_read' | 'mark_all_read' | 'clear_all',
    notificationId?: string,
  ) => Promise<void>;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onRequestReset: () => Promise<void>;
  backendMode: 'supabase' | 'local-persistent';
  realtimeEnabled: boolean;
  children: React.ReactNode;
}

const NAV_GROUPS: Array<{
  heading: string;
  items: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }>;
}> = [
  {
    heading: 'Workspace',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'marketplace', label: 'Skill Marketplace', icon: Store },
      { id: 'wallet', label: 'Credit Wallet', icon: Wallet },
    ],
  },
  {
    heading: 'Sessions & Teaching',
    items: [
      { id: 'sessions', label: 'My Sessions', icon: BookOpenCheck },
      { id: 'mentor', label: 'Mentor Desk', icon: GraduationCap },
      { id: 'calendar', label: 'Calendar', icon: CalendarDays },
    ],
  },
  {
    heading: 'Community & Account',
    items: [
      { id: 'leaderboard', label: 'Top Mentors', icon: Trophy },
      { id: 'analytics', label: 'Analytics', icon: BarChart3 },
      { id: 'profile', label: 'Profile & Badges', icon: UserCircle },
      { id: 'settings', label: 'Settings', icon: Settings },
    ],
  },
];

export function NavbarAndSidebar({
  activeTab,
  onSelectTab,
  members,
  currentMember,
  preferences,
  isAuthenticatedUser,
  onSwitchMember,
  onOpenAuth,
  onLogout,
  notifications,
  onNotificationAction,
  theme,
  onToggleTheme,
  onRequestReset,
  backendMode,
  realtimeEnabled,
  children,
}: NavbarAndSidebarProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [dbGuideOpen, setDbGuideOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const handleConfirmReset = async () => {
    setResetting(true);
    try {
      await onRequestReset();
      setResetModalOpen(false);
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] dark:bg-[#141716] text-[#1C1C1A] dark:text-[#F3F1EC] flex flex-col">
      {/* Polished Sticky Top Navbar */}
      <header className="sticky top-0 z-30 h-16 border-b border-[#E6E2D8] dark:border-[#2E3431] bg-[#FAF8F5]/92 dark:bg-[#141716]/92 backdrop-blur-md px-4 lg:px-6 flex items-center justify-between gap-4">
        {/* Left: Mobile Drawer Trigger + Wordmark + Roll Number */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open navigation menu"
            className="lg:hidden p-2 rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] text-[#1C1C1A] dark:text-[#F3F1EC] hover:bg-[#F2EFE9] dark:hover:bg-[#242927]"
          >
            <Menu className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            className="flex items-center text-left whitespace-nowrap shrink-0 group transition-transform hover:scale-[1.01]"
          >
            <SkillSwapLogo variant="full" size="md" />
          </button>

          <span className="hidden sm:inline-block h-5 w-px bg-[#E6E2D8] dark:bg-[#2E3431]" aria-hidden="true" />

          <span className="hidden md:inline-block font-mono-tabular text-xs font-semibold text-[#D96B43] whitespace-nowrap shrink-0">
            ID {currentMember.roll_number || STUDENT_ROLL_NUMBER}
          </span>
        </div>

        {/* Right: Demo Switcher / Auth + Notifications + Dark Mode + Settings + Reset */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <div className="flex items-center gap-2 rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] px-2.5 py-1.5 shadow-sm hover:border-[#1E3F35]/40 transition-colors">
            <Avatar src={currentMember.avatar_url} name={currentMember.name} size="xs" />
            <select
              value={currentMember.id}
              onChange={(e) => onSwitchMember(e.target.value)}
              aria-label="Member Switcher"
              className="bg-transparent text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] focus:outline-none pr-1 max-w-[125px] sm:max-w-none cursor-pointer"
            >
              {members.map((m) => (
                <option
                  key={m.id}
                  value={m.id}
                  className="bg-white dark:bg-[#1C201E] text-[#1C1C1A] dark:text-[#F3F1EC]"
                >
                  {m.name} ({m.balance} cr){m.is_demo === false ? ' · Account' : ''}
                </option>
              ))}
            </select>
          </div>

          {isAuthenticatedUser ? (
            <button
              type="button"
              onClick={() => void onLogout()}
              title="Log Out"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] text-[#1C1C1A] dark:text-[#F3F1EC] hover:bg-[#F2EFE9] dark:hover:bg-[#242927] shadow-sm transition-colors whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5 text-[#D96B43]" />
              <span>Log Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-[#1E3F35] hover:bg-[#17322A] dark:bg-[#2A584A] text-white shadow-sm transition-colors whitespace-nowrap"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign In</span>
            </button>
          )}

          {/* Notification Centre */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label={`Notifications (${unreadCount} unread)`}
              className="relative p-2.5 rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] text-[#1C1C1A] dark:text-[#F3F1EC] hover:bg-[#F2EFE9] dark:hover:bg-[#242927] shadow-sm transition-colors"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D96B43] text-white font-mono-tabular text-[10px] font-bold inline-flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div
                role="dialog"
                aria-label="Notifications"
                className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] shadow-2xl overflow-hidden z-50"
              >
                <div className="px-4 py-3 border-b border-[#E6E2D8] dark:border-[#2E3431] flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                      Notifications
                    </h3>
                    <p className="text-[11px] text-[#66645E] dark:text-[#A6A39B]">
                      {unreadCount} unread for {currentMember.name}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => onNotificationAction('mark_all_read')}
                        title="Mark all as read"
                        className="p-1.5 rounded-lg text-xs text-[#1E3F35] dark:text-[#5FA88E] hover:bg-[#F2EFE9] dark:hover:bg-[#242927]"
                      >
                        <CheckCheck className="h-4 w-4" />
                      </button>
                    )}
                    {notifications.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onNotificationAction('clear_all')}
                        title="Clear all notifications"
                        className="p-1.5 rounded-lg text-xs text-[#66645E] hover:text-[#B43C3C] hover:bg-[#F2EFE9] dark:hover:bg-[#242927]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      aria-label="Close notifications"
                      className="p-1.5 rounded-lg text-[#66645E] hover:bg-[#F2EFE9] dark:hover:bg-[#242927]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-[#E6E2D8] dark:divide-[#2E3431]">
                  {notifications.length === 0 ? (
                    <div className="p-8 text-center text-xs text-[#66645E] dark:text-[#A6A39B]">
                      All caught up. New bookings, refunds, rewards, and achievements will appear here.
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          if (!n.is_read) {
                            void onNotificationAction('mark_read', n.id);
                          }
                        }}
                        className={`w-full text-left px-4 py-3 transition-colors hover:bg-[#FAF8F5] dark:hover:bg-[#242927] ${
                          !n.is_read ? 'bg-[#1E3F35]/5 dark:bg-[#2A584A]/15' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                            {n.title}
                          </span>
                          <span className="font-mono-tabular text-[10px] text-[#66645E] dark:text-[#A6A39B]">
                            {formatUserTime(n.created_at, preferences)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#66645E] dark:text-[#A6A39B] leading-relaxed">
                          {n.message}
                        </p>
                        {!n.is_read && (
                          <span className="mt-1 inline-block text-[10px] font-semibold text-[#D96B43]">
                            Unread · Click to mark read
                          </span>
                        )}
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="p-2.5 rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] text-[#1C1C1A] dark:text-[#F3F1EC] hover:bg-[#F2EFE9] dark:hover:bg-[#242927] shadow-sm transition-colors"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-[#E47E58]" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('settings')}
            aria-label="Open Settings"
            title="Settings & Preferences"
            className={`hidden sm:inline-flex p-2.5 rounded-xl border shadow-sm transition-colors ${
              activeTab === 'settings'
                ? 'border-[#1E3F35] bg-[#1E3F35] text-white dark:border-[#2A584A] dark:bg-[#2A584A]'
                : 'border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] text-[#1C1C1A] dark:text-[#F3F1EC] hover:bg-[#F2EFE9] dark:hover:bg-[#242927]'
            }`}
          >
            <Settings className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setResetModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] text-[#1C1C1A] dark:text-[#F3F1EC] hover:bg-[#F2EFE9] dark:hover:bg-[#242927] shadow-sm transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#D96B43]" />
            <span className="hidden md:inline">Reset Demo Data</span>
          </button>
        </div>
      </header>

      {/* Main Body Layout */}
      <div className="flex-1 flex min-w-0">
        {/* Desktop Collapsible Sidebar */}
        <aside
          className={`hidden lg:flex flex-col justify-between border-r border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] transition-all duration-200 shrink-0 ${
            sidebarCollapsed ? 'w-[76px]' : 'w-64'
          }`}
        >
          <div className="p-3 space-y-4">
            <div className="flex items-center justify-between px-2 pt-1">
              {!sidebarCollapsed && (
                <span className="text-[11px] font-semibold text-[#66645E] dark:text-[#A6A39B]">
                  Navigation
                </span>
              )}
              <button
                type="button"
                onClick={() => setSidebarCollapsed((c) => !c)}
                aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="p-1.5 rounded-lg text-[#66645E] hover:text-[#1C1C1A] dark:text-[#A6A39B] dark:hover:text-[#F3F1EC] hover:bg-[#F2EFE9] dark:hover:bg-[#242927]"
              >
                {sidebarCollapsed ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </button>
            </div>

            <nav aria-label="Primary Sidebar" className="space-y-5">
              {NAV_GROUPS.map((group) => (
                <div key={group.heading} className="space-y-1">
                  {!sidebarCollapsed && (
                    <p className="px-3 text-[11px] font-medium text-[#66645E] dark:text-[#A6A39B]">
                      {group.heading}
                    </p>
                  )}
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectTab(item.id)}
                        title={sidebarCollapsed ? item.label : undefined}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#1E3F35] text-white dark:bg-[#2A584A] shadow-sm'
                            : 'text-[#66645E] dark:text-[#A6A39B] hover:text-[#1C1C1A] dark:hover:text-[#F3F1EC] hover:bg-[#F2EFE9] dark:hover:bg-[#242927]'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
          </div>

          <div className="p-3 border-t border-[#E6E2D8] dark:border-[#2E3431] space-y-2">
            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={() => onSelectTab('profile')}
                className="w-full flex items-center justify-between gap-2 rounded-xl bg-[#FAF8F5] dark:bg-[#141716] border border-[#E6E2D8] dark:border-[#2E3431] px-3 py-2.5 text-left hover:border-[#1E3F35]/40 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar src={currentMember.avatar_url} name={currentMember.name} size="sm" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] truncate">
                      {currentMember.name}
                    </p>
                    <p className="font-mono-tabular text-[11px] text-[#1E3F35] dark:text-[#5FA88E] font-medium">
                      {currentMember.balance} credits
                    </p>
                  </div>
                </div>
              </button>
            )}

            <button
              type="button"
              onClick={() => setDbGuideOpen(true)}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#66645E] dark:text-[#A6A39B] hover:text-[#1C1C1A] dark:hover:text-[#F3F1EC] hover:bg-[#F2EFE9] dark:hover:bg-[#242927] transition-colors"
            >
              <Database className="h-4 w-4 shrink-0 text-[#1E3F35] dark:text-[#5FA88E]" />
              {!sidebarCollapsed && (
                <span className="truncate">
                  {backendMode === 'supabase' ? 'Supabase Connected' : 'Supabase Setup Guide'}
                </span>
              )}
            </button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-black/50" onClick={() => setMobileNavOpen(false)} />
            <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-[#1C201E] h-full border-r border-[#E6E2D8] dark:border-[#2E3431] p-4 flex flex-col justify-between z-10 overflow-y-auto">
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-[#E6E2D8] dark:border-[#2E3431]">
                  <div>
                    <SkillSwapLogo variant="full" size="sm" />
                    <p className="mt-1 font-mono-tabular text-[11px] text-[#D96B43]">
                      ID {currentMember.roll_number || STUDENT_ROLL_NUMBER}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileNavOpen(false)}
                    aria-label="Close navigation menu"
                    className="p-2 rounded-lg text-[#66645E] hover:bg-[#F2EFE9] dark:hover:bg-[#242927]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <nav className="mt-4 space-y-4">
                  {NAV_GROUPS.map((group) => (
                    <div key={group.heading} className="space-y-1">
                      <p className="px-3 text-[11px] font-medium text-[#66645E] dark:text-[#A6A39B]">
                        {group.heading}
                      </p>
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        const active = activeTab === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              onSelectTab(item.id);
                              setMobileNavOpen(false);
                            }}
                            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                              active
                                ? 'bg-[#1E3F35] text-white dark:bg-[#2A584A]'
                                : 'text-[#66645E] dark:text-[#A6A39B] hover:bg-[#F2EFE9] dark:hover:bg-[#242927]'
                            }`}
                          >
                            <Icon className="h-4 w-4 shrink-0" />
                            <span>{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </nav>
              </div>

              <div className="mt-4 space-y-2">
                {isAuthenticatedUser ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileNavOpen(false);
                      void onLogout();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold border border-[#E6E2D8] dark:border-[#2E3431] text-[#B43C3C] dark:text-rose-300"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Log Out</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileNavOpen(false);
                      onOpenAuth('login');
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold bg-[#1E3F35] text-white dark:bg-[#2A584A]"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>Sign In / Create Account</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    setDbGuideOpen(true);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium border border-[#E6E2D8] dark:border-[#2E3431] text-[#1C1C1A] dark:text-[#F3F1EC]"
                >
                  <Database className="h-4 w-4 text-[#1E3F35] dark:text-[#5FA88E]" />
                  <span>
                    {backendMode === 'supabase' ? 'Supabase Connected' : 'Supabase Setup Guide'}
                  </span>
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-[1380px] mx-auto w-full pb-24">
          {children}
        </main>
      </div>

      {/* Reset Demo Data Confirmation Dialog */}
      {resetModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-[#D96B43] shrink-0 mt-0.5" />
              <div>
                <h3 className="font-display text-lg font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  Reset Demo Data?
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#66645E] dark:text-[#A6A39B]">
                  This will restore all 5 demo members, reset credit wallets to their clean seeded state, re-seed all 14 skill offers and future 7-day slots, and restore the past-start-time Booked session in Rahul’s Mentor Desk. Any custom bookings or offers you created will be cleared.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                disabled={resetting}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] text-[#1C1C1A] dark:text-[#F3F1EC]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                disabled={resetting}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#D96B43] hover:bg-[#C35B35] text-white disabled:opacity-50"
              >
                {resetting ? 'Restoring...' : 'Confirm Reset'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Supabase Configuration Guide Modal */}
      {dbGuideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  Supabase PostgreSQL Configuration
                </h3>
                <p className="mt-1 text-xs text-[#66645E] dark:text-[#A6A39B]">
                  Current mode:{' '}
                  <strong className="text-[#1E3F35] dark:text-[#5FA88E]">
                    {backendMode === 'supabase'
                      ? `Connected to Supabase PostgreSQL${realtimeEnabled ? ' (Realtime Active)' : ''}`
                      : 'Local Persistent Server Store (ready for Supabase keys)'}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDbGuideOpen(false)}
                aria-label="Close setup guide"
                className="p-1.5 rounded-lg text-[#66645E] hover:bg-[#F2EFE9] dark:hover:bg-[#242927]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-[#1C1C1A] dark:text-[#E5E2DC] leading-relaxed">
              <p>
                1. Run <code className="font-mono-tabular px-1.5 py-0.5 rounded bg-[#F2EFE9] dark:bg-[#242927]">supabase/schema.sql</code> inside your Supabase Dashboard SQL Editor to create all 10 tables, constraints, RLS policies, and atomic PostgreSQL RPC functions.
              </p>
              <p>
                2. Add these server-side secrets in your deployment environment (never expose <code className="font-mono-tabular">SUPABASE_SERVICE_ROLE_KEY</code> in client code):
              </p>
              <pre className="rounded-xl bg-[#FAF8F5] dark:bg-[#141716] border border-[#E6E2D8] dark:border-[#2E3431] p-3 font-mono-tabular text-[11px] overflow-x-auto">
{`SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_ANON_KEY=your-anon-key
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key`}
              </pre>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setDbGuideOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#1E3F35] text-white dark:bg-[#2A584A]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
