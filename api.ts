import type {
  DifficultyLevel,
  SkillCategory,
  ThemeMode,
  UserPreferences,
  WorkspacePayload,
} from '../types/skillswap.ts';

let activeAccessToken: string | null = null;

export function setApiAccessToken(token: string | null): void {
  activeAccessToken = token;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const authHeaders: Record<string, string> = activeAccessToken
    ? { Authorization: `Bearer ${activeAccessToken}` }
    : {};

  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
      ...(init?.headers ?? {}),
    },
  });

  const text = await res.text();
  let parsed: Record<string, unknown> = {};
  try {
    parsed = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    throw new Error(res.ok ? 'Invalid response from server.' : `Server error (${res.status})`);
  }

  if (!res.ok) {
    const errMsg =
      typeof parsed['error'] === 'string'
        ? parsed['error']
        : `Request failed with status ${res.status}`;
    throw new Error(errMsg);
  }

  return parsed as T;
}

export const api = {
  syncAuthProfile(payload?: {
    name?: string;
    studentId?: string;
    department?: string;
    yearOfStudy?: string;
  }): Promise<{ memberId: string }> {
    return requestJson('/api/auth/sync-profile', {
      method: 'POST',
      body: JSON.stringify(payload ?? {}),
    });
  },

  getWorkspace(memberId: string): Promise<WorkspacePayload> {
    return requestJson<WorkspacePayload>(
      `/api/workspace?memberId=${encodeURIComponent(memberId)}`,
    );
  },

  bookSession(payload: {
    learnerId: string;
    offerId: string;
    slotId: string;
  }): Promise<{ bookingId: string; balance: number }> {
    return requestJson('/api/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  cancelBooking(
    bookingId: string,
    memberId: string,
  ): Promise<{ bookingId: string; refundAmount: number; balance: number }> {
    return requestJson(`/api/bookings/${encodeURIComponent(bookingId)}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ memberId }),
    });
  },

  completeSession(
    bookingId: string,
    mentorId: string,
  ): Promise<{ bookingId: string; creditsEarned: number; balance: number }> {
    return requestJson(`/api/bookings/${encodeURIComponent(bookingId)}/complete`, {
      method: 'POST',
      body: JSON.stringify({ mentorId }),
    });
  },

  submitRating(
    bookingId: string,
    payload: { learnerId: string; score: number; comment: string },
  ): Promise<{ avgRating: number; reviewCount: number }> {
    return requestJson(`/api/bookings/${encodeURIComponent(bookingId)}/rate`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  createOffer(payload: {
    mentorId: string;
    title: string;
    description: string;
    category: SkillCategory;
    difficulty: DifficultyLevel;
    durationMinutes: 30 | 60;
    creditCost: number;
    slotStartTimes: string[];
  }): Promise<{ offerId: string }> {
    return requestJson('/api/offers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateMemberProfile(
    memberId: string,
    payload: {
      name?: string;
      bio?: string;
      avatar_url?: string;
      roll_number?: string;
      department?: string;
      year_of_study?: string;
      teaching_skills?: string[];
      learning_interests?: string[];
    },
  ): Promise<{ ok: boolean }> {
    return requestJson(`/api/members/${encodeURIComponent(memberId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  updateNotifications(payload: {
    memberId: string;
    action: 'mark_read' | 'mark_all_read' | 'clear_all';
    notificationId?: string;
  }): Promise<{ ok: boolean }> {
    return requestJson('/api/notifications', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  saveThemePreference(memberId: string, theme: ThemeMode): Promise<{ ok: boolean }> {
    return requestJson('/api/preferences/theme', {
      method: 'POST',
      body: JSON.stringify({ memberId, theme }),
    });
  },

  saveUserPreferences(
    memberId: string,
    updates: Partial<Omit<UserPreferences, 'member_id' | 'updated_at'>>,
  ): Promise<{ ok: boolean; preferences: UserPreferences }> {
    return requestJson('/api/preferences', {
      method: 'PATCH',
      body: JSON.stringify({ memberId, updates }),
    });
  },

  toggleFavoriteOffer(
    memberId: string,
    offerId: string,
  ): Promise<{ ok: boolean; favorite_offer_ids: string[] }> {
    return requestJson('/api/preferences/favorites', {
      method: 'POST',
      body: JSON.stringify({ memberId, offerId }),
    });
  },

  recordRecentlyViewedOffer(
    memberId: string,
    offerId: string,
  ): Promise<{ ok: boolean; recently_viewed_ids: string[] }> {
    return requestJson('/api/preferences/recently-viewed', {
      method: 'POST',
      body: JSON.stringify({ memberId, offerId }),
    });
  },

  getResetChallenge(): Promise<{ challengeToken: string }> {
    return requestJson('/api/reset/challenge', {
      method: 'POST',
      body: JSON.stringify({}),
    });
  },

  resetDemoData(challengeToken: string): Promise<{ ok: boolean; message: string }> {
    return requestJson('/api/reset', {
      method: 'POST',
      body: JSON.stringify({ challengeToken, confirmed: true }),
    });
  },
};
