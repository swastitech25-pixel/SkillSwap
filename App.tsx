import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { MotionConfig } from 'motion/react';
import type {
  DifficultyLevel,
  SkillCategory,
  SkillOffer,
  ThemeMode,
  UserPreferences,
  WorkspacePayload,
} from './types/skillswap.ts';
import { api, setApiAccessToken } from './lib/api.ts';
import { subscribeToSkillSwapUpdates, supabaseBrowser } from './lib/supabaseClient.ts';
import { NavbarAndSidebar } from './components/NavbarAndSidebar.tsx';
import { DashboardHomeView } from './components/DashboardHomeView.tsx';
import { MarketplaceView } from './components/MarketplaceView.tsx';
import { WalletView } from './components/WalletView.tsx';
import { SessionsView } from './components/SessionsView.tsx';
import { MentorDeskView } from './components/MentorDeskView.tsx';
import { CalendarView } from './components/CalendarView.tsx';
import { LeaderboardView } from './components/LeaderboardView.tsx';
import { AnalyticsView } from './components/AnalyticsView.tsx';
import { ProfileView } from './components/ProfileView.tsx';
import { SettingsView } from './components/SettingsView.tsx';
import { AuthView, type AuthMode } from './components/AuthView.tsx';
import { BookingModal } from './components/BookingModal.tsx';
import { SkillDetailModal } from './components/SkillDetailModal.tsx';
import { AINavigator, type NavTab } from './components/AINavigator.tsx';
import { ToastContainer, type ToastMessage } from './components/ToastContainer.tsx';

const MEMBER_STORAGE_KEY = 'skillswap_selected_member';
const THEME_STORAGE_KEY = 'skillswap_theme';
const DEFAULT_DEMO_MEMBER = 'mem-rahul';

export default function App() {
  const [selectedMemberId, setSelectedMemberId] = useState<string>(() => {
    try {
      return localStorage.getItem(MEMBER_STORAGE_KEY) || DEFAULT_DEMO_MEMBER;
    } catch {
      return DEFAULT_DEMO_MEMBER;
    }
  });

  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [marketplaceCategory, setMarketplaceCategory] = useState<'All' | SkillCategory>('All');
  const [workspace, setWorkspace] = useState<WorkspacePayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [lastActionError, setLastActionError] = useState<string | null>(null);

  const [isAuthenticatedUser, setIsAuthenticatedUser] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<AuthMode | null>(null);

  const [detailOffer, setDetailOffer] = useState<SkillOffer | null>(null);
  const [bookingOffer, setBookingOffer] = useState<SkillOffer | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (type: ToastMessage['type'], title: string, message?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, type, title, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    [],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadWorkspace = useCallback(
    async (memberIdToFetch = selectedMemberId, silent = false) => {
      if (!silent) setLoading(true);
      setFetchError(null);
      try {
        const data = await api.getWorkspace(memberIdToFetch);
        setWorkspace(data);
        setTheme(data.preferences?.theme ?? data.theme ?? 'light');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to connect to SkillSwap backend.';
        // If stored memberId belongs to an expired auth session, cleanly fall back to public demo member
        if (memberIdToFetch !== DEFAULT_DEMO_MEMBER && /auth|401|403/i.test(msg)) {
          try {
            localStorage.setItem(MEMBER_STORAGE_KEY, DEFAULT_DEMO_MEMBER);
          } catch {
            // ignore
          }
          setSelectedMemberId(DEFAULT_DEMO_MEMBER);
          return;
        }
        setFetchError(msg);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [selectedMemberId],
  );

  // Sync Supabase Auth session & recovery events cleanly
  useEffect(() => {
    if (!supabaseBrowser) return;

    let cancelled = false;
    void supabaseBrowser.auth.getSession().then(async ({ data }) => {
      if (cancelled) return;
      const token = data.session?.access_token ?? null;
      setApiAccessToken(token);
      setIsAuthenticatedUser(Boolean(token));
      if (token) {
        try {
          const synced = await api.syncAuthProfile();
          if (!cancelled) {
            setSelectedMemberId(synced.memberId);
          }
        } catch {
          // Ignore if workspace hasn't configured Supabase admin yet
        }
      }
    });

    const { data: sub } = supabaseBrowser.auth.onAuthStateChange(async (event, session) => {
      const token = session?.access_token ?? null;
      setApiAccessToken(token);
      setIsAuthenticatedUser(Boolean(token));

      if (event === 'PASSWORD_RECOVERY') {
        setAuthModalMode('recovery');
        return;
      }

      if (event === 'SIGNED_IN' && token) {
        try {
          const synced = await api.syncAuthProfile();
          setSelectedMemberId(synced.memberId);
        } catch {
          // Handled inside AuthView if interactive
        }
      } else if (event === 'SIGNED_OUT') {
        setSelectedMemberId(DEFAULT_DEMO_MEMBER);
      }
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Apply appearance & accessibility preferences immediately to <html>
  const activePrefs = workspace?.preferences;
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    root.classList.remove('font-size-small', 'font-size-medium', 'font-size-large');
    root.classList.add(`font-size-${activePrefs?.font_size ?? 'medium'}`);

    if (activePrefs?.reduced_motion) {
      root.classList.add('reduce-motion');
    } else {
      root.classList.remove('reduce-motion');
    }

    if (activePrefs?.high_contrast) {
      root.classList.add('high-contrast');
    } else {
      root.classList.remove('high-contrast');
    }

    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme, activePrefs?.font_size, activePrefs?.reduced_motion, activePrefs?.high_contrast]);

  useEffect(() => {
    void loadWorkspace(selectedMemberId);
  }, [selectedMemberId, loadWorkspace]);

  // Optional Supabase Realtime sync across tabs/devices
  useEffect(() => {
    const unsubscribe = subscribeToSkillSwapUpdates(() => {
      void loadWorkspace(selectedMemberId, true);
    });
    return unsubscribe;
  }, [selectedMemberId, loadWorkspace]);

  const handleSwitchMember = (memberId: string) => {
    setSelectedMemberId(memberId);
    try {
      localStorage.setItem(MEMBER_STORAGE_KEY, memberId);
    } catch {
      // Ignore storage errors
    }
    const nextMember = workspace?.members.find((m) => m.id === memberId);
    if (nextMember) {
      pushToast('info', `Switched to ${nextMember.name}`, `Live balance: ${nextMember.balance} credits`);
    }
  };

  const handleToggleTheme = async () => {
    const nextTheme: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    try {
      await api.saveThemePreference(selectedMemberId, nextTheme);
      await loadWorkspace(selectedMemberId, true);
    } catch {
      // Theme still persisted in localStorage
    }
  };

  const handleSavePreferences = async (
    updates: Partial<Omit<UserPreferences, 'member_id' | 'updated_at'>>,
    toastTitle?: string,
  ) => {
    if (updates.theme) {
      setTheme(updates.theme);
    }
    try {
      await api.saveUserPreferences(selectedMemberId, updates);
      await loadWorkspace(selectedMemberId, true);
      if (toastTitle) {
        pushToast('success', toastTitle);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save preferences.';
      pushToast('error', 'Preferences Error', msg);
    }
  };

  const handleToggleFavorite = async (offerId: string) => {
    try {
      const res = await api.toggleFavoriteOffer(selectedMemberId, offerId);
      const added = res.favorite_offer_ids.includes(offerId);
      await loadWorkspace(selectedMemberId, true);
      pushToast(
        'info',
        added ? 'Saved to Favourites' : 'Removed from Favourites',
        added ? 'Pinned to your personal Saved Favourites.' : undefined,
      );
    } catch (err) {
      pushToast('error', 'Favourite Update Failed', err instanceof Error ? err.message : 'Try again.');
    }
  };

  const handleOpenOfferDetails = (offer: SkillOffer) => {
    setDetailOffer(offer);
    void api
      .recordRecentlyViewedOffer(selectedMemberId, offer.id)
      .then(() => loadWorkspace(selectedMemberId, true))
      .catch(() => undefined);
  };

  const handleOpenOfferBooking = (offer: SkillOffer) => {
    setBookingOffer(offer);
    void api
      .recordRecentlyViewedOffer(selectedMemberId, offer.id)
      .then(() => loadWorkspace(selectedMemberId, true))
      .catch(() => undefined);
  };

  const handleBookSession = async (offerId: string, slotId: string) => {
    try {
      const res = await api.bookSession({
        learnerId: selectedMemberId,
        offerId,
        slotId,
      });
      setLastActionError(null);
      await loadWorkspace(selectedMemberId, true);
      pushToast(
        'success',
        `Session Booked (${res.bookingId})`,
        `Credits deducted. Updated balance: ${res.balance} credits.`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Booking failed.';
      setLastActionError(msg);
      pushToast('error', 'Booking Rejected', msg);
      throw err;
    }
  };

  const handleCancelBooking = async (bookingId: string) => {
    try {
      const res = await api.cancelBooking(bookingId, selectedMemberId);
      setLastActionError(null);
      await loadWorkspace(selectedMemberId, true);
      pushToast(
        'success',
        `Booking ${res.bookingId} Cancelled`,
        `Refunded ${res.refundAmount} credit${res.refundAmount === 1 ? '' : 's'}. Balance: ${res.balance} cr.`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to cancel booking.';
      setLastActionError(msg);
      pushToast('error', 'Cancellation Failed', msg);
    }
  };

  const handleCompleteSession = async (bookingId: string) => {
    try {
      const res = await api.completeSession(bookingId, selectedMemberId);
      setLastActionError(null);
      await loadWorkspace(selectedMemberId, true);
      pushToast(
        'success',
        'Session Marked Completed',
        `Earned +${res.creditsEarned} teaching credits! Balance: ${res.balance} cr.`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete session.';
      setLastActionError(msg);
      pushToast('error', 'Completion Rejected', msg);
    }
  };

  const handleSubmitRating = async (bookingId: string, score: number, comment: string) => {
    try {
      const res = await api.submitRating(bookingId, {
        learnerId: selectedMemberId,
        score,
        comment,
      });
      setLastActionError(null);
      await loadWorkspace(selectedMemberId, true);
      pushToast(
        'success',
        'Rating Submitted',
        `Offer rating updated to ${res.avgRating.toFixed(1)}★ (${res.reviewCount} reviews).`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to submit rating.';
      setLastActionError(msg);
      pushToast('error', 'Rating Failed', msg);
    }
  };

  const handleCreateOffer = async (payload: {
    title: string;
    description: string;
    category: SkillCategory;
    difficulty: DifficultyLevel;
    durationMinutes: 30 | 60;
    creditCost: number;
    slotStartTimes: string[];
  }) => {
    try {
      const res = await api.createOffer({
        mentorId: selectedMemberId,
        ...payload,
      });
      setLastActionError(null);
      await loadWorkspace(selectedMemberId, true);
      pushToast('success', `Skill Offer Published (${res.offerId})`, 'Your workshop is live in the Marketplace.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to publish skill offer.';
      setLastActionError(msg);
      pushToast('error', 'Publish Failed', msg);
      throw err;
    }
  };

  const handleSaveProfile = async (updates: {
    name?: string;
    bio?: string;
    avatar_url?: string;
    roll_number?: string;
    department?: string;
    year_of_study?: string;
    teaching_skills?: string[];
    learning_interests?: string[];
  }) => {
    try {
      await api.updateMemberProfile(selectedMemberId, updates);
      await loadWorkspace(selectedMemberId, true);
      pushToast('success', 'Profile Updated', 'Your account details and skills have been saved.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save profile.';
      pushToast('error', 'Profile Update Failed', msg);
    }
  };

  const handleNotificationAction = async (
    action: 'mark_read' | 'mark_all_read' | 'clear_all',
    notificationId?: string,
  ) => {
    try {
      await api.updateNotifications({
        memberId: selectedMemberId,
        action,
        notificationId,
      });
      await loadWorkspace(selectedMemberId, true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed updating notifications.';
      pushToast('error', 'Notification Error', msg);
    }
  };

  const handleResetDemoData = async () => {
    try {
      const { challengeToken } = await api.getResetChallenge();
      await api.resetDemoData(challengeToken);
      setLastActionError(null);
      await loadWorkspace(selectedMemberId, true);
      pushToast(
        'success',
        'Demo Data Restored',
        'All 5 demo members, 14 offers, slots, and seeded bookings have been reset.',
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Reset failed.';
      pushToast('error', 'Reset Failed', msg);
    }
  };

  const handleLogout = async () => {
    if (supabaseBrowser) {
      await supabaseBrowser.auth.signOut();
    }
    setApiAccessToken(null);
    setIsAuthenticatedUser(false);
    setSelectedMemberId(DEFAULT_DEMO_MEMBER);
    try {
      localStorage.setItem(MEMBER_STORAGE_KEY, DEFAULT_DEMO_MEMBER);
    } catch {
      // ignore
    }
    setActiveTab('dashboard');
    pushToast('info', 'Signed Out', 'Returned to public Demo Member workspace.');
  };

  if (loading && !workspace) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] dark:bg-[#141716] flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-8 space-y-4">
          <div className="h-6 w-36 rounded-lg bg-[#F2EFE9] dark:bg-[#242927] animate-pulse" />
          <div className="h-4 w-64 rounded-lg bg-[#F2EFE9] dark:bg-[#242927] animate-pulse" />
          <div className="h-24 w-full rounded-xl bg-[#F2EFE9] dark:bg-[#242927] animate-pulse" />
        </div>
      </div>
    );
  }

  if (fetchError && !workspace) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] dark:bg-[#141716] flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-8 text-center space-y-4">
          <h1 className="font-display text-2xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
            Connection Interrupted
          </h1>
          <p className="text-sm text-[#66645E] dark:text-[#A6A39B]">{fetchError}</p>
          <button
            type="button"
            onClick={() => void loadWorkspace(selectedMemberId)}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl bg-[#1E3F35] text-white dark:bg-[#2A584A]"
          >
            <RefreshCw className="h-4 w-4" />
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  if (!workspace) return null;

  const {
    members,
    currentMember,
    offers,
    bookings,
    ledger,
    reviews,
    notifications,
    achievements,
    leaderboard,
    analytics,
    recommendations,
    backendMode,
    realtimeEnabled,
    supabaseAuthConfigured,
    preferences,
    serverTime,
  } = workspace;

  const detailMentor = detailOffer
    ? members.find((m) => m.id === detailOffer.mentor_id)
    : undefined;

  const navigateToTab = (tab: NavTab) => {
    if (tab === 'marketplace') {
      setMarketplaceCategory('All');
    }
    setActiveTab(tab);
  };

  const handleExploreCategory = (category: SkillCategory) => {
    setMarketplaceCategory(category);
    setActiveTab('marketplace');
  };

  return (
    <MotionConfig reducedMotion={preferences.reduced_motion ? 'always' : 'user'}>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <NavbarAndSidebar
        activeTab={activeTab}
        onSelectTab={navigateToTab}
        members={members}
        currentMember={currentMember}
        preferences={preferences}
        isAuthenticatedUser={isAuthenticatedUser}
        onSwitchMember={handleSwitchMember}
        onOpenAuth={(mode) => setAuthModalMode(mode)}
        onLogout={handleLogout}
        notifications={notifications}
        onNotificationAction={handleNotificationAction}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onRequestReset={handleResetDemoData}
        backendMode={backendMode}
        realtimeEnabled={realtimeEnabled}
      >
        {activeTab === 'dashboard' && (
          <DashboardHomeView
            currentMember={currentMember}
            members={members}
            offers={offers}
            bookings={bookings}
            ledger={ledger}
            achievements={achievements}
            analytics={analytics}
            recommendations={recommendations}
            leaderboard={leaderboard}
            theme={theme}
            preferences={preferences}
            onNavigate={navigateToTab}
            onExploreCategory={handleExploreCategory}
            onViewDetails={handleOpenOfferDetails}
            onBookOffer={handleOpenOfferBooking}
            onExportNotice={pushToast}
          />
        )}

        {activeTab === 'marketplace' && (
          <MarketplaceView
            offers={offers}
            recommendations={recommendations}
            currentMember={currentMember}
            favoriteOfferIds={preferences.favorite_offer_ids}
            recentlyViewedIds={preferences.recently_viewed_ids}
            initialCategory={marketplaceCategory}
            onViewDetails={handleOpenOfferDetails}
            onBookSession={handleOpenOfferBooking}
            onToggleFavorite={handleToggleFavorite}
          />
        )}

        {activeTab === 'wallet' && (
          <WalletView
            currentMember={currentMember}
            ledger={ledger}
            analytics={analytics}
            preferences={preferences}
            onExportNotice={pushToast}
          />
        )}

        {activeTab === 'sessions' && (
          <SessionsView
            currentMember={currentMember}
            bookings={bookings}
            preferences={preferences}
            onCancelBooking={handleCancelBooking}
            onSubmitRating={handleSubmitRating}
            onGoToMarketplace={() => navigateToTab('marketplace')}
          />
        )}

        {activeTab === 'mentor' && (
          <MentorDeskView
            currentMember={currentMember}
            offers={offers}
            bookings={bookings}
            serverTime={serverTime}
            onCreateOffer={handleCreateOffer}
            onCompleteSession={handleCompleteSession}
          />
        )}

        {activeTab === 'calendar' && (
          <CalendarView
            currentMember={currentMember}
            bookings={bookings}
            serverTime={serverTime}
            onNavigateModule={(t) => navigateToTab(t)}
            onCompleteSession={handleCompleteSession}
            onExploreMarketplace={() => navigateToTab('marketplace')}
          />
        )}

        {activeTab === 'leaderboard' && (
          <LeaderboardView
            leaderboard={leaderboard}
            currentMemberId={currentMember.id}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsView
            currentMember={currentMember}
            analytics={analytics}
            theme={theme}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            currentMember={currentMember}
            members={members}
            analytics={analytics}
            achievements={achievements}
            leaderboard={leaderboard}
            reviews={reviews}
            preferences={preferences}
            onOpenSettings={() => navigateToTab('settings')}
            onSaveProfile={handleSaveProfile}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            currentMember={currentMember}
            preferences={preferences}
            isAuthenticatedUser={isAuthenticatedUser}
            supabaseAuthConfigured={supabaseAuthConfigured}
            onUpdateProfile={handleSaveProfile}
            onSavePreferences={handleSavePreferences}
            onOpenAuth={(mode) => setAuthModalMode(mode)}
            onLogout={handleLogout}
            onRequestReset={handleResetDemoData}
            onNavigate={navigateToTab}
            onNotify={pushToast}
          />
        )}
      </NavbarAndSidebar>

      {authModalMode && (
        <AuthView
          initialMode={authModalMode}
          supabaseAuthConfigured={supabaseAuthConfigured}
          onAuthenticated={async (memberId, msg) => {
            setAuthModalMode(null);
            setIsAuthenticatedUser(true);
            setSelectedMemberId(memberId);
            await loadWorkspace(memberId, true);
            pushToast('success', 'Authenticated', msg);
          }}
          onContinueDemo={() => {
            setAuthModalMode(null);
            pushToast('info', 'Demo Mode Active', `Continuing as ${currentMember.name}.`);
          }}
          onClose={() => setAuthModalMode(null)}
        />
      )}

      <SkillDetailModal
        offer={detailOffer}
        mentor={detailMentor}
        reviews={reviews}
        currentMemberId={currentMember.id}
        isFavorite={detailOffer ? preferences.favorite_offer_ids.includes(detailOffer.id) : false}
        onToggleFavorite={handleToggleFavorite}
        onClose={() => setDetailOffer(null)}
        onOpenBook={handleOpenOfferBooking}
      />

      <BookingModal
        offer={bookingOffer}
        currentMember={currentMember}
        activeBookings={bookings}
        serverTime={serverTime}
        onClose={() => setBookingOffer(null)}
        onConfirmBook={handleBookSession}
      />

      <AINavigator
        currentMember={currentMember}
        offers={offers}
        bookings={bookings}
        recommendations={recommendations}
        achievements={achievements}
        lastError={lastActionError}
        onNavigate={setActiveTab}
        onSelectOfferToBook={handleOpenOfferBooking}
      />
    </MotionConfig>
  );
}
