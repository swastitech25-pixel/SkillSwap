import React, { useEffect, useState } from 'react';
import {
  Accessibility,
  Bell,
  BookOpen,
  Calendar,
  Check,
  Compass,
  Globe,
  HelpCircle,
  KeyRound,
  Lock,
  LogOut,
  Palette,
  RotateCcw,
  Save,
  Shield,
  Sparkles,
  User,
} from 'lucide-react';
import type {
  AvailabilityWindow,
  DateFormatPreference,
  FontSizePreference,
  Member,
  ProfileVisibility,
  SkillCategory,
  ThemeMode,
  TimeFormatPreference,
  UserPreferences,
} from '../types/skillswap.ts';
import { supabaseBrowser } from '../lib/supabaseClient.ts';
import { formatUserDate } from '../lib/dateFormat.ts';
import { Avatar } from './Avatar.tsx';
import type { NavTab } from './AINavigator.tsx';

export type SettingsSectionId =
  | 'profile'
  | 'notifications'
  | 'appearance'
  | 'language'
  | 'privacy'
  | 'accessibility'
  | 'learning'
  | 'help';

interface SettingsViewProps {
  currentMember: Member;
  preferences: UserPreferences;
  isAuthenticatedUser: boolean;
  supabaseAuthConfigured: boolean;
  onUpdateProfile: (updates: {
    name?: string;
    bio?: string;
    avatar_url?: string;
    roll_number?: string;
    department?: string;
    year_of_study?: string;
    teaching_skills?: string[];
    learning_interests?: string[];
  }) => Promise<void>;
  onSavePreferences: (
    updates: Partial<Omit<UserPreferences, 'member_id' | 'updated_at'>>,
    toastTitle?: string,
  ) => Promise<void>;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  onLogout: () => Promise<void>;
  onRequestReset: () => Promise<void>;
  onNavigate: (tab: NavTab) => void;
  onNotify: (type: 'success' | 'info' | 'error', title: string, message?: string) => void;
}

const SECTIONS: Array<{
  id: SettingsSectionId;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'profile', label: 'Profile & Account', desc: 'Identity, bio & password', icon: User },
  { id: 'notifications', label: 'Notifications', desc: 'Bookings & alert channels', icon: Bell },
  { id: 'appearance', label: 'Appearance', desc: 'Theme & typography scale', icon: Palette },
  { id: 'language', label: 'Language & Region', desc: 'Timezone, date & clock', icon: Globe },
  { id: 'privacy', label: 'Privacy & Security', desc: 'Visibility & account safety', icon: Shield },
  { id: 'accessibility', label: 'Accessibility', desc: 'Motion & high contrast', icon: Accessibility },
  { id: 'learning', label: 'Learning Preferences', desc: 'Goals, topics & schedule', icon: BookOpen },
  { id: 'help', label: 'Help & Support', desc: 'FAQs, rules & reset', icon: HelpCircle },
];

const BUILT_IN_AVATARS = [
  { label: 'Rahul', url: '/src/assets/images/avatar_rahul_sharma_1797238239566.jpg' },
  { label: 'Priya', url: '/src/assets/images/avatar_priya_verma_1797238240874.jpg' },
  { label: 'Aman', url: '/src/assets/images/avatar_aman_singh_1797238242447.jpg' },
  { label: 'Arjun', url: '/src/assets/images/avatar_arjun_mehta_1797238240265.jpg' },
  { label: 'Sneha', url: '/src/assets/images/avatar_sneha_gupta_1797238240564.jpg' },
];

const CATEGORIES: SkillCategory[] = [
  'Programming',
  'Web Development',
  'Design',
  'Mathematics',
  'Languages',
  'Music',
  'Communication',
  'Business',
];

const AVAILABILITY_WINDOWS: AvailabilityWindow[] = [
  'Weekday Mornings',
  'Weekday Afternoons',
  'Weekday Evenings',
  'Weekends',
];

const TIMEZONES = [
  'Asia/Kolkata',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Singapore',
  'UTC',
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  currentMember,
  preferences,
  isAuthenticatedUser,
  supabaseAuthConfigured,
  onUpdateProfile,
  onSavePreferences,
  onOpenAuth,
  onLogout,
  onRequestReset,
  onNavigate,
  onNotify,
}) => {
  const [activeSection, setActiveSection] = useState<SettingsSectionId>('profile');

  // Account & Profile state
  const [name, setName] = useState(currentMember.name);
  const [bio, setBio] = useState(currentMember.bio);
  const [avatarUrl, setAvatarUrl] = useState(currentMember.avatar_url);
  const [rollNumber, setRollNumber] = useState(currentMember.roll_number);
  const [department, setDepartment] = useState(currentMember.department ?? 'Computer Science');
  const [yearOfStudy, setYearOfStudy] = useState(currentMember.year_of_study ?? 'Undergraduate');
  const [teachingSkills, setTeachingSkills] = useState(currentMember.teaching_skills.join(', '));
  const [learningInterests, setLearningInterests] = useState(
    currentMember.learning_interests.join(', '),
  );
  const [savingProfile, setSavingProfile] = useState(false);

  // Password change state
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  // Reset confirmation inline state
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [resettingDemo, setResettingDemo] = useState(false);

  useEffect(() => {
    setName(currentMember.name);
    setBio(currentMember.bio);
    setAvatarUrl(currentMember.avatar_url);
    setRollNumber(currentMember.roll_number);
    setDepartment(currentMember.department ?? 'Computer Science');
    setYearOfStudy(currentMember.year_of_study ?? 'Undergraduate');
    setTeachingSkills(currentMember.teaching_skills.join(', '));
    setLearningInterests(currentMember.learning_interests.join(', '));
  }, [currentMember]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await onUpdateProfile({
        name: name.trim(),
        bio: bio.trim(),
        avatar_url: avatarUrl.trim(),
        roll_number: rollNumber.trim(),
        department: department.trim(),
        year_of_study: yearOfStudy.trim(),
        teaching_skills: teachingSkills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        learning_interests: learningInterests
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabaseBrowser || !isAuthenticatedUser) {
      onNotify(
        'info',
        'Sign in required',
        'Password updates are available for signed-in Supabase student accounts.',
      );
      return;
    }
    if (newPassword.length < 8) {
      onNotify('error', 'Password too short', 'Use at least 8 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      onNotify('error', 'Passwords do not match', 'Please confirm the same password.');
      return;
    }

    setChangingPassword(true);
    try {
      const { error } = await supabaseBrowser.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setNewPassword('');
      setConfirmNewPassword('');
      onNotify('success', 'Password Updated', 'Your account password has been changed securely.');
    } catch (err) {
      onNotify(
        'error',
        'Password Update Failed',
        err instanceof Error ? err.message : 'Unable to update password.',
      );
    } finally {
      setChangingPassword(false);
    }
  };

  const toggleCategoryPref = (cat: SkillCategory) => {
    const exists = preferences.preferred_categories.includes(cat);
    const next = exists
      ? preferences.preferred_categories.filter((c) => c !== cat)
      : [...preferences.preferred_categories, cat];
    void onSavePreferences({ preferred_categories: next }, 'Learning categories updated');
  };

  const toggleAvailabilityPref = (win: AvailabilityWindow) => {
    const exists = preferences.preferred_availability.includes(win);
    const next = exists
      ? preferences.preferred_availability.filter((w) => w !== win)
      : [...preferences.preferred_availability, win];
    void onSavePreferences({ preferred_availability: next }, 'Preferred schedule updated');
  };

  const renderToggleRow = (
    label: string,
    description: string,
    checked: boolean,
    onChange: (next: boolean) => void,
  ) => (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#E6E2D8] bg-[#FAF8F5] p-4 dark:border-[#2E3431] dark:bg-[#141716]">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">{label}</p>
        <p className="mt-0.5 text-xs text-[#66645E] dark:text-[#A6A39B]">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
          checked
            ? 'border-[#1E3F35] bg-[#1E3F35] dark:border-[#2A584A] dark:bg-[#2A584A]'
            : 'border-[#D4CFC4] bg-[#E6E2D8] dark:border-[#3A423E] dark:bg-[#242927]'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E6E2D8] dark:border-[#2E3431] pb-5">
        <div>
          <p className="text-xs font-medium text-[#D96B43]">
            Account, Preferences & Personalization
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#1C1C1A] dark:text-[#F3F1EC]">
            Settings
          </h1>
          <p className="mt-1.5 text-sm text-[#66645E] dark:text-[#A6A39B]">
            Customize how SkillSwap looks, recommends skills, formats times, and protects your profile.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {isAuthenticatedUser ? (
            <button
              type="button"
              onClick={() => void onLogout()}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E6E2D8] bg-white px-4 py-2 text-xs font-semibold text-[#B43C3C] transition hover:bg-rose-50 dark:border-[#2E3431] dark:bg-[#1C201E] dark:text-rose-300 dark:hover:bg-rose-950/30"
            >
              <LogOut className="h-3.5 w-3.5" />
              Log Out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1E3F35] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#17322A] dark:bg-[#2A584A]"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Sign In / Create Account
            </button>
          )}
        </div>
      </div>

      {/* 12-Col Settings Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Navigation Column */}
        <aside className="lg:col-span-4 xl:col-span-3 rounded-2xl border border-[#E6E2D8] bg-white p-2.5 shadow-editorial dark:border-[#2E3431] dark:bg-[#1C201E]">
          <nav aria-label="Settings sections" className="grid grid-cols-2 lg:grid-cols-1 gap-1">
            {SECTIONS.map((sec) => {
              const Icon = sec.icon;
              const active = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveSection(sec.id)}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition ${
                    active
                      ? 'bg-[#1E3F35] text-white dark:bg-[#2A584A]'
                      : 'text-[#66645E] hover:bg-[#FAF8F5] hover:text-[#1C1C1A] dark:text-[#A6A39B] dark:hover:bg-[#242927] dark:hover:text-[#F3F1EC]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{sec.label}</p>
                    <p
                      className={`hidden sm:block text-[11px] truncate ${
                        active ? 'text-white/75' : 'text-[#66645E] dark:text-[#A6A39B]'
                      }`}
                    >
                      {sec.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Right Section Panel */}
        <section className="lg:col-span-8 xl:col-span-9 rounded-2xl border border-[#E6E2D8] bg-white p-6 sm:p-7 shadow-editorial dark:border-[#2E3431] dark:bg-[#1C201E] space-y-6">
          {/* 1. PROFILE & ACCOUNT */}
          {activeSection === 'profile' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E6E2D8] dark:border-[#2E3431] pb-5">
                <div className="flex items-center gap-4">
                  <Avatar src={avatarUrl} name={name} size="xl" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                        {currentMember.name}
                      </h2>
                      <span className="rounded-lg border border-[#E6E2D8] bg-[#FAF8F5] px-2.5 py-0.5 text-[11px] font-semibold text-[#1E3F35] dark:border-[#2E3431] dark:bg-[#242927] dark:text-[#7FD1B2]">
                        {isAuthenticatedUser ? 'Authenticated Student' : 'Demo Profile'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#66645E] dark:text-[#A6A39B] font-mono-tabular">
                      Member since {formatUserDate(currentMember.created_at, preferences)} ·{' '}
                      {currentMember.email || `ID ${currentMember.id}`}
                    </p>
                  </div>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1C1C1A] outline-none focus:border-[#1E3F35] dark:border-[#2E3431] dark:bg-[#141716] dark:text-[#F3F1EC]"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                      Student ID / Roll Number
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={rollNumber}
                      onChange={(e) => setRollNumber(e.target.value)}
                      className="w-full rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] px-3.5 py-2.5 text-sm font-mono-tabular text-[#1C1C1A] outline-none focus:border-[#1E3F35] dark:border-[#2E3431] dark:bg-[#141716] dark:text-[#F3F1EC]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                      Department / Major
                    </label>
                    <input
                      type="text"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="w-full rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1C1C1A] outline-none focus:border-[#1E3F35] dark:border-[#2E3431] dark:bg-[#141716] dark:text-[#F3F1EC]"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                      Academic Standing
                    </label>
                    <select
                      value={yearOfStudy}
                      onChange={(e) => setYearOfStudy(e.target.value)}
                      className="w-full rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1C1C1A] outline-none focus:border-[#1E3F35] dark:border-[#2E3431] dark:bg-[#141716] dark:text-[#F3F1EC]"
                    >
                      <option value="1st Year Undergraduate">1st Year Undergraduate</option>
                      <option value="2nd Year Undergraduate">2nd Year Undergraduate</option>
                      <option value="3rd Year Undergraduate">3rd Year Undergraduate</option>
                      <option value="Final Year Undergraduate">Final Year Undergraduate</option>
                      <option value="Graduate Student">Graduate Student</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                    Profile Bio
                  </label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1C1C1A] outline-none focus:border-[#1E3F35] dark:border-[#2E3431] dark:bg-[#141716] dark:text-[#F3F1EC]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                    Profile Photo (Pick Preset or Paste Image URL)
                  </label>
                  <div className="flex flex-wrap items-center gap-2.5 mb-2.5">
                    {BUILT_IN_AVATARS.map((item) => (
                      <button
                        key={item.url}
                        type="button"
                        onClick={() => setAvatarUrl(item.url)}
                        className={`rounded-xl p-1 border transition ${
                          avatarUrl === item.url
                            ? 'border-[#D96B43] ring-2 ring-[#D96B43]/30'
                            : 'border-[#E6E2D8] dark:border-[#2E3431] opacity-75 hover:opacity-100'
                        }`}
                        title={item.label}
                      >
                        <Avatar src={item.url} name={item.label} size="sm" />
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    placeholder="https://... or built-in avatar path"
                    className="w-full rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] px-3.5 py-2 text-xs font-mono-tabular text-[#1C1C1A] outline-none focus:border-[#1E3F35] dark:border-[#2E3431] dark:bg-[#141716] dark:text-[#F3F1EC]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                      Teaching Skills (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={teachingSkills}
                      onChange={(e) => setTeachingSkills(e.target.value)}
                      className="w-full rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1C1C1A] outline-none focus:border-[#1E3F35] dark:border-[#2E3431] dark:bg-[#141716] dark:text-[#F3F1EC]"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                      Learning Interests (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={learningInterests}
                      onChange={(e) => setLearningInterests(e.target.value)}
                      className="w-full rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1C1C1A] outline-none focus:border-[#1E3F35] dark:border-[#2E3431] dark:bg-[#141716] dark:text-[#F3F1EC]"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1E3F35] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#17322A] disabled:opacity-50 dark:bg-[#2A584A]"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {savingProfile ? 'Saving Profile...' : 'Save Account Details'}
                  </button>
                </div>
              </form>

              {/* Password Change Card */}
              <div className="border-t border-[#E6E2D8] pt-6 dark:border-[#2E3431]">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  <Lock className="h-4 w-4 text-[#D96B43]" />
                  Change Password
                </h3>
                {isAuthenticatedUser ? (
                  <form onSubmit={handleChangePassword} className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                    <div>
                      <label className="mb-1 block text-xs text-[#66645E] dark:text-[#A6A39B]">
                        New Password (8+ chars)
                      </label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1C1A] outline-none focus:border-[#1E3F35] dark:border-[#2E3431] dark:bg-[#141716] dark:text-[#F3F1EC]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-[#66645E] dark:text-[#A6A39B]">
                        Confirm Password
                      </label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        className="w-full rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1C1A] outline-none focus:border-[#1E3F35] dark:border-[#2E3431] dark:bg-[#141716] dark:text-[#F3F1EC]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={changingPassword}
                      className="rounded-xl bg-[#D96B43] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#C35B35] disabled:opacity-50"
                    >
                      {changingPassword ? 'Updating...' : 'Update Password'}
                    </button>
                  </form>
                ) : (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] p-4 dark:border-[#2E3431] dark:bg-[#141716]">
                    <p className="text-xs text-[#66645E] dark:text-[#A6A39B]">
                      You are exploring in Demo Member mode.{' '}
                      {supabaseAuthConfigured
                        ? 'Sign in or create a personal student account to manage your own password.'
                        : 'Configure Supabase Auth credentials to enable password-protected student accounts.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenAuth('signup')}
                      className="rounded-lg border border-[#1E3F35]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#1E3F35] dark:border-[#7FD1B2]/30 dark:bg-[#1C201E] dark:text-[#7FD1B2]"
                    >
                      Register Account
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 2. NOTIFICATIONS */}
          {activeSection === 'notifications' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  Notification Preferences
                </h2>
                <p className="mt-1 text-xs text-[#66645E] dark:text-[#A6A39B]">
                  Choose which live workspace alerts appear in your notification centre. Saved automatically per member.
                </p>
              </div>
              <div className="space-y-3 pt-2">
                {renderToggleRow(
                  'Booking Confirmations & Learner Requests',
                  'Receive alerts when you book a session or when a peer books your workshop.',
                  preferences.notify_bookings,
                  (v) => void onSavePreferences({ notify_bookings: v }, 'Notification setting saved'),
                )}
                {renderToggleRow(
                  'Upcoming Session Reminders',
                  'Highlight upcoming sessions starting within 24 hours on your dashboard.',
                  preferences.notify_reminders,
                  (v) => void onSavePreferences({ notify_reminders: v }, 'Notification setting saved'),
                )}
                {renderToggleRow(
                  'Cancellation & Credit Refunds',
                  'Notify immediately when a session is cancelled or credits are refunded.',
                  preferences.notify_cancellations,
                  (v) => void onSavePreferences({ notify_cancellations: v }, 'Notification setting saved'),
                )}
                {renderToggleRow(
                  'Achievement Badge Milestones',
                  'Receive notifications when you unlock teaching or learning badges.',
                  preferences.notify_achievements,
                  (v) => void onSavePreferences({ notify_achievements: v }, 'Notification setting saved'),
                )}
                {renderToggleRow(
                  'Weekly Learning Digest',
                  'Include weekly goal progress summaries in your workspace insights.',
                  preferences.notify_digest,
                  (v) => void onSavePreferences({ notify_digest: v }, 'Notification setting saved'),
                )}
              </div>
            </div>
          )}

          {/* 3. APPEARANCE */}
          {activeSection === 'appearance' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  Appearance & Typography
                </h2>
                <p className="mt-1 text-xs text-[#66645E] dark:text-[#A6A39B]">
                  Applies immediately across the entire SkillSwap interface.
                </p>
              </div>

              <div>
                <p className="mb-3 text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  Color Theme
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {(
                    [
                      {
                        id: 'light' as ThemeMode,
                        title: 'Editorial Warm Paper (Light)',
                        desc: 'Crisp warm ivory canvas (#FAF8F5) with deep sage accents.',
                        previewBg: 'bg-[#FAF8F5] border-[#E6E2D8] text-[#1C1C1A]',
                      },
                      {
                        id: 'dark' as ThemeMode,
                        title: 'Studio Charcoal (Dark)',
                        desc: 'Low-glare forest obsidian canvas (#141716) for night study.',
                        previewBg: 'bg-[#141716] border-[#2E3431] text-[#F3F1EC]',
                      },
                    ] as const
                  ).map((item) => {
                    const active = preferences.theme === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => void onSavePreferences({ theme: item.id }, `Switched to ${item.id} theme`)}
                        className={`rounded-2xl border p-4 text-left transition ${
                          active
                            ? 'border-[#1E3F35] ring-2 ring-[#1E3F35]/20 dark:border-[#7FD1B2] dark:ring-[#7FD1B2]/20'
                            : 'border-[#E6E2D8] dark:border-[#2E3431] hover:border-[#1E3F35]/40'
                        }`}
                      >
                        <div className={`mb-3 h-16 rounded-xl border p-3 ${item.previewBg}`}>
                          <div className="h-2.5 w-16 rounded bg-[#1E3F35]" />
                          <div className="mt-2 h-2 w-24 rounded bg-[#D96B43]/70" />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                            {item.title}
                          </span>
                          {active && <Check className="h-4 w-4 text-[#1E3F35] dark:text-[#7FD1B2]" />}
                        </div>
                        <p className="mt-1 text-xs text-[#66645E] dark:text-[#A6A39B]">{item.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-3 text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  Reading Font Size
                </p>
                <div className="grid grid-cols-3 gap-3">
                  {(
                    [
                      { id: 'small' as FontSizePreference, label: 'Compact', sample: '14.5px' },
                      { id: 'medium' as FontSizePreference, label: 'Balanced (Default)', sample: '16px' },
                      { id: 'large' as FontSizePreference, label: 'Comfortable', sample: '17.8px' },
                    ] as const
                  ).map((opt) => {
                    const active = preferences.font_size === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          void onSavePreferences({ font_size: opt.id }, `Font size set to ${opt.label}`)
                        }
                        className={`rounded-xl border px-4 py-3 text-left transition ${
                          active
                            ? 'border-[#1E3F35] bg-[#1E3F35]/8 text-[#1E3F35] dark:border-[#7FD1B2] dark:bg-[#7FD1B2]/12 dark:text-[#7FD1B2]'
                            : 'border-[#E6E2D8] bg-[#FAF8F5] text-[#1C1C1A] dark:border-[#2E3431] dark:bg-[#141716] dark:text-[#F3F1EC]'
                        }`}
                      >
                        <p className="text-xs font-semibold">{opt.label}</p>
                        <p className="mt-0.5 font-mono-tabular text-[11px] opacity-75">{opt.sample}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 4. LANGUAGE & REGION */}
          {activeSection === 'language' && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  Language, Date & Time Region
                </h2>
                <p className="mt-1 text-xs text-[#66645E] dark:text-[#A6A39B]">
                  Controls how session dates, wallet timestamps, and calendar schedules are formatted.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                    Language
                  </label>
                  <select
                    value={preferences.language}
                    onChange={(e) =>
                      void onSavePreferences({ language: e.target.value }, 'Language preference saved')
                    }
                    className="w-full rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1C1C1A] dark:border-[#2E3431] dark:bg-[#141716] dark:text-[#F3F1EC]"
                  >
                    <option value="en-US">English (US)</option>
                    <option value="en-GB">English (UK)</option>
                    <option value="en-IN">English (India)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                    Timezone
                  </label>
                  <select
                    value={preferences.timezone}
                    onChange={(e) =>
                      void onSavePreferences({ timezone: e.target.value }, 'Timezone saved')
                    }
                    className="w-full rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1C1C1A] dark:border-[#2E3431] dark:bg-[#141716] dark:text-[#F3F1EC]"
                  >
                    {TIMEZONES.map((tz) => (
                      <option key={tz} value={tz}>
                        {tz}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                    Date Format
                  </label>
                  <select
                    value={preferences.date_format}
                    onChange={(e) =>
                      void onSavePreferences(
                        { date_format: e.target.value as DateFormatPreference },
                        'Date format updated',
                      )
                    }
                    className="w-full rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1C1C1A] dark:border-[#2E3431] dark:bg-[#141716] dark:text-[#F3F1EC]"
                  >
                    <option value="MMM d, yyyy">Dec 14, 2026 (MMM d, yyyy)</option>
                    <option value="dd/MM/yyyy">14/12/2026 (dd/MM/yyyy)</option>
                    <option value="yyyy-MM-dd">2026-12-14 (yyyy-MM-dd)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                    Clock Format
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: '12h' as TimeFormatPreference, label: '12-hour (2:30 PM)' },
                        { id: '24h' as TimeFormatPreference, label: '24-hour (14:30)' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          void onSavePreferences({ time_format: opt.id }, `Clock set to ${opt.id}`)
                        }
                        className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                          preferences.time_format === opt.id
                            ? 'border-[#1E3F35] bg-[#1E3F35] text-white dark:border-[#2A584A] dark:bg-[#2A584A]'
                            : 'border-[#E6E2D8] bg-[#FAF8F5] text-[#1C1C1A] dark:border-[#2E3431] dark:bg-[#141716] dark:text-[#F3F1EC]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] p-4 dark:border-[#2E3431] dark:bg-[#141716] flex items-center justify-between text-xs">
                <span className="text-[#66645E] dark:text-[#A6A39B]">Live Preview:</span>
                <span className="font-mono-tabular font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  {formatUserDate(new Date().toISOString(), preferences)} ·{' '}
                  {new Date().toLocaleTimeString('en-US', {
                    timeZone: preferences.timezone || undefined,
                    hour: 'numeric',
                    minute: '2-digit',
                    hour12: preferences.time_format === '12h',
                  })}
                </span>
              </div>
            </div>
          )}

          {/* 5. PRIVACY & SECURITY */}
          {activeSection === 'privacy' && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  Privacy & Account Security
                </h2>
                <p className="mt-1 text-xs text-[#66645E] dark:text-[#A6A39B]">
                  Your personal preferences, saved skills, and session history are strictly isolated to your member profile.
                </p>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  Who can see your campus profile details
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(
                    [
                      { id: 'campus' as ProfileVisibility, title: 'All Campus Peers', desc: 'Visible in directory' },
                      { id: 'mentors' as ProfileVisibility, title: 'Booked Mentors Only', desc: 'Limited to active peers' },
                      { id: 'private' as ProfileVisibility, title: 'Private Account', desc: 'Hides student ID publicly' },
                    ] as const
                  ).map((vis) => (
                    <button
                      key={vis.id}
                      type="button"
                      onClick={() =>
                        void onSavePreferences({ profile_visibility: vis.id }, 'Privacy visibility updated')
                      }
                      className={`rounded-xl border p-3.5 text-left transition ${
                        preferences.profile_visibility === vis.id
                          ? 'border-[#1E3F35] bg-[#1E3F35]/8 dark:border-[#7FD1B2] dark:bg-[#7FD1B2]/12'
                          : 'border-[#E6E2D8] bg-[#FAF8F5] dark:border-[#2E3431] dark:bg-[#141716]'
                      }`}
                    >
                      <p className="text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                        {vis.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#66645E] dark:text-[#A6A39B]">
                        {vis.desc}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {renderToggleRow(
                'Display Student ID Publicly',
                'Allow other members to view your Student ID / Roll Number badge.',
                preferences.show_roll_number,
                (v) => void onSavePreferences({ show_roll_number: v }, 'Student ID visibility saved'),
              )}

              {renderToggleRow(
                'Allow Direct Session Inquiries',
                'Let prospective learners send workshop questions before booking a slot.',
                preferences.allow_mentor_messages,
                (v) => void onSavePreferences({ allow_mentor_messages: v }, 'Messaging preference saved'),
              )}
            </div>
          )}

          {/* 6. ACCESSIBILITY */}
          {activeSection === 'accessibility' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  Accessibility Controls
                </h2>
                <p className="mt-1 text-xs text-[#66645E] dark:text-[#A6A39B]">
                  Tailor motion and visual contrast immediately without leaving your workspace.
                </p>
              </div>
              <div className="space-y-3 pt-2">
                {renderToggleRow(
                  'Reduced Motion',
                  'Disables transitions, hover lifts, and animated celebrations across the platform.',
                  preferences.reduced_motion,
                  (v) => void onSavePreferences({ reduced_motion: v }, v ? 'Reduced motion enabled' : 'Reduced motion disabled'),
                )}
                {renderToggleRow(
                  'High Contrast Mode',
                  'Strengthens hairline borders, secondary text legibility, and keyboard focus outlines.',
                  preferences.high_contrast,
                  (v) => void onSavePreferences({ high_contrast: v }, v ? 'High contrast enabled' : 'High contrast disabled'),
                )}
              </div>
            </div>
          )}

          {/* 7. LEARNING PREFERENCES */}
          {activeSection === 'learning' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  Personalized Learning Preferences
                </h2>
                <p className="mt-1 text-xs text-[#66645E] dark:text-[#A6A39B]">
                  Your selections here immediately personalize Skill Marketplace and Dashboard recommendations.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                    Weekly Learning Goal
                  </label>
                  <span className="font-mono-tabular text-sm font-semibold text-[#1E3F35] dark:text-[#7FD1B2]">
                    {preferences.weekly_goal_sessions} session
                    {preferences.weekly_goal_sessions === 1 ? '' : 's'} / week
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={preferences.weekly_goal_sessions}
                  onChange={(e) =>
                    void onSavePreferences(
                      { weekly_goal_sessions: Number(e.target.value) },
                      'Weekly learning goal updated',
                    )
                  }
                  className="w-full accent-[#1E3F35]"
                />
                <div className="mt-1 flex justify-between text-[11px] font-mono-tabular text-[#66645E] dark:text-[#A6A39B]">
                  <span>1 session</span>
                  <span>5 sessions</span>
                  <span>10 sessions</span>
                </div>
              </div>

              <div>
                <p className="mb-2.5 text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  Preferred Skill Categories ({preferences.preferred_categories.length} selected)
                </p>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((cat) => {
                    const selected = preferences.preferred_categories.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => toggleCategoryPref(cat)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                          selected
                            ? 'border-[#1E3F35] bg-[#1E3F35] text-white dark:border-[#2A584A] dark:bg-[#2A584A]'
                            : 'border-[#E6E2D8] bg-[#FAF8F5] text-[#66645E] hover:text-[#1C1C1A] dark:border-[#2E3431] dark:bg-[#141716] dark:text-[#A6A39B]'
                        }`}
                      >
                        <Sparkles className="h-3 w-3" />
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2.5 text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  Preferred Workshop Availability
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {AVAILABILITY_WINDOWS.map((win) => {
                    const selected = preferences.preferred_availability.includes(win);
                    return (
                      <button
                        key={win}
                        type="button"
                        onClick={() => toggleAvailabilityPref(win)}
                        className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs font-semibold transition ${
                          selected
                            ? 'border-[#D96B43] bg-[#D96B43]/10 text-[#B84C26] dark:border-[#E47E58] dark:text-[#F4B49D]'
                            : 'border-[#E6E2D8] bg-[#FAF8F5] text-[#66645E] dark:border-[#2E3431] dark:bg-[#141716] dark:text-[#A6A39B]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <Calendar className="h-3.5 w-3.5" />
                          {win}
                        </span>
                        {selected && <Check className="h-3.5 w-3.5" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 8. HELP & SUPPORT */}
          {activeSection === 'help' && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  Help, Platform Rules & Support
                </h2>
                <p className="mt-1 text-xs text-[#66645E] dark:text-[#A6A39B]">
                  Quick reference for how time credits, refunds, bookings, and demo reset work.
                </p>
              </div>

              <div className="space-y-3">
                {[
                  {
                    q: 'How is my Credit Wallet balance calculated?',
                    a: 'Every member starts with 10 credits. Your live balance is always 10 plus the signed sum of all verified booking deductions, teaching rewards, and cancellation refunds in your ledger.',
                  },
                  {
                    q: 'How do cancellation refunds work?',
                    a: 'Cancelling 2 hours or more before the scheduled session start returns 100% of your credits. Cancelling within 2 hours of start time returns 50% rounded down (Math.floor).',
                  },
                  {
                    q: 'Why does a booking reject when I already have 3 booked sessions?',
                    a: 'To keep campus slots fair for everyone, each student can hold up to 3 active Booked learning sessions at once without overlapping times.',
                  },
                ].map((faq) => (
                  <div
                    key={faq.q}
                    className="rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] p-4 dark:border-[#2E3431] dark:bg-[#141716]"
                  >
                    <p className="text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">{faq.q}</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#66645E] dark:text-[#A6A39B]">
                      {faq.a}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6E2D8] bg-[#FAF8F5] p-4 dark:border-[#2E3431] dark:bg-[#141716]">
                <div className="flex items-center gap-3">
                  <Compass className="h-5 w-5 text-[#1E3F35] dark:text-[#7FD1B2]" />
                  <div>
                    <p className="text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                      Need help navigating or comparing sessions?
                    </p>
                    <p className="text-[11px] text-[#66645E] dark:text-[#A6A39B]">
                      Use the AI Navigator in the bottom-right corner or jump straight to your Wallet.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('wallet')}
                    className="rounded-xl border border-[#E6E2D8] bg-white px-3.5 py-2 text-xs font-semibold text-[#1C1C1A] dark:border-[#2E3431] dark:bg-[#1C201E] dark:text-[#F3F1EC]"
                  >
                    Open Wallet
                  </button>
                  {!confirmingReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmingReset(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#D96B43] px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset Demo Data
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={resettingDemo}
                      onClick={async () => {
                        setResettingDemo(true);
                        try {
                          await onRequestReset();
                          setConfirmingReset(false);
                        } finally {
                          setResettingDemo(false);
                        }
                      }}
                      className="rounded-xl bg-[#B43C3C] px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      {resettingDemo ? 'Restoring...' : 'Confirm Reset Now'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
