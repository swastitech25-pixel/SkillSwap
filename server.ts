import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  AppError,
  bookSession,
  cancelBooking,
  completeSession,
  createSkillOffer,
  exportMemberLedgerCsv,
  getWorkspace,
  isRealtimeConfigured,
  isSupabaseAuthConfigured,
  isSupabaseConfigured,
  recordRecentlyViewedOffer,
  resetDemoData,
  saveThemePreference,
  saveUserPreferences,
  submitRating,
  syncAuthenticatedMember,
  toggleFavoriteOffer,
  updateMemberProfile,
  updateNotifications,
  verifySupabaseAuthHeader,
} from './src/server/dbEngine.ts';
import type {
  DifficultyLevel,
  SkillCategory,
  ThemeMode,
  UserPreferences,
} from './src/types/skillswap.ts';

const PORT = Number(process.env['PORT'] || 3000);
const DEFAULT_MEMBER_ID = 'mem-rahul';

// Single-use reset challenge tokens (protects /reset from blind automated abuse while requiring zero login)
const resetChallenges = new Map<string, number>();
let lastResetTimestamp = 0;

function issueResetChallenge(): string {
  const now = Date.now();
  for (const [token, exp] of resetChallenges.entries()) {
    if (exp < now) resetChallenges.delete(token);
  }
  const token = crypto.randomBytes(24).toString('hex');
  resetChallenges.set(token, now + 2 * 60 * 1000); // 2-minute TTL
  return token;
}

function consumeResetChallenge(token: string | undefined): boolean {
  if (!token || typeof token !== 'string') return false;
  const exp = resetChallenges.get(token);
  if (!exp) return false;
  resetChallenges.delete(token);
  return exp >= Date.now();
}

function handleRouteError(res: Response, err: unknown): void {
  if (err instanceof AppError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  console.error('Unhandled API error:', err);
  const msg = err instanceof Error ? err.message : 'An unexpected server error occurred.';
  res.status(500).json({ error: msg });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  // Health & backend mode status (never exposes secrets)
  app.get('/api/config/status', (_req: Request, res: Response) => {
    res.json({
      backendMode: isSupabaseConfigured() ? 'supabase' : 'local-persistent',
      realtimeEnabled: isRealtimeConfigured(),
      supabaseAuthConfigured: isSupabaseAuthConfigured(),
    });
  });

  // Sync or bootstrap authenticated Supabase user -> member profile
  app.post('/api/auth/sync-profile', async (req: Request, res: Response) => {
    try {
      const authContext = await verifySupabaseAuthHeader(req.headers['authorization']);
      if (!authContext) {
        throw new AppError('A valid Supabase session token is required.', 401);
      }
      const { name, studentId, department, yearOfStudy } = req.body ?? {};
      const result = await syncAuthenticatedMember(authContext, {
        name: typeof name === 'string' ? name : undefined,
        studentId: typeof studentId === 'string' ? studentId : undefined,
        department: typeof department === 'string' ? department : undefined,
        yearOfStudy: typeof yearOfStudy === 'string' ? yearOfStudy : undefined,
      });
      res.json(result);
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  // Workspace bootstrap & live state
  app.get('/api/workspace', async (req: Request, res: Response) => {
    try {
      const authContext = await verifySupabaseAuthHeader(req.headers['authorization']);
      const memberId =
        typeof req.query['memberId'] === 'string' && req.query['memberId'].trim()
          ? req.query['memberId'].trim()
          : DEFAULT_MEMBER_ID;
      const payload = await getWorkspace(memberId, authContext);
      res.json(payload);
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  // Module 3: Atomic Session Booking (5 validations)
  app.post('/api/bookings', async (req: Request, res: Response) => {
    try {
      const authContext = await verifySupabaseAuthHeader(req.headers['authorization']);
      const { learnerId, offerId, slotId } = req.body ?? {};
      const result = await bookSession(
        String(learnerId ?? ''),
        String(offerId ?? ''),
        String(slotId ?? ''),
        authContext,
      );
      res.status(201).json(result);
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  // Module 4: Cancellation with server-side 2-hour 100% vs 50% Math.floor refund
  app.post('/api/bookings/:id/cancel', async (req: Request, res: Response) => {
    try {
      const authContext = await verifySupabaseAuthHeader(req.headers['authorization']);
      const bookingId = String(req.params['id'] ?? '');
      const { memberId } = req.body ?? {};
      const result = await cancelBooking(bookingId, String(memberId ?? ''), authContext);
      res.json(result);
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  // Module 5: Mentor Desk Mark as Completed -> Credit transfer
  app.post('/api/bookings/:id/complete', async (req: Request, res: Response) => {
    try {
      const authContext = await verifySupabaseAuthHeader(req.headers['authorization']);
      const bookingId = String(req.params['id'] ?? '');
      const { mentorId } = req.body ?? {};
      const result = await completeSession(bookingId, String(mentorId ?? ''), authContext);
      res.json(result);
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  // Module 4: Submit Rating & Review (1..5, completed only, once per session)
  app.post('/api/bookings/:id/rate', async (req: Request, res: Response) => {
    try {
      const authContext = await verifySupabaseAuthHeader(req.headers['authorization']);
      const bookingId = String(req.params['id'] ?? '');
      const { learnerId, score, comment } = req.body ?? {};
      const result = await submitRating(
        bookingId,
        String(learnerId ?? ''),
        Number(score),
        typeof comment === 'string' ? comment : '',
        authContext,
      );
      res.json(result);
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  // Module 5: Create New Skill Offer
  app.post('/api/offers', async (req: Request, res: Response) => {
    try {
      const authContext = await verifySupabaseAuthHeader(req.headers['authorization']);
      const {
        mentorId,
        title,
        description,
        category,
        difficulty,
        durationMinutes,
        creditCost,
        slotStartTimes,
      } = req.body ?? {};

      const result = await createSkillOffer(
        {
          mentorId: String(mentorId ?? ''),
          title: String(title ?? ''),
          description: String(description ?? ''),
          category: category as SkillCategory,
          difficulty: difficulty as DifficultyLevel,
          durationMinutes: Number(durationMinutes) as 30 | 60,
          creditCost: Number(creditCost),
          slotStartTimes: Array.isArray(slotStartTimes) ? slotStartTimes.map(String) : [],
        },
        authContext,
      );
      res.status(201).json(result);
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  // Module 2: CSV Ledger Export
  app.get('/api/wallet/export', async (req: Request, res: Response) => {
    try {
      const authContext = await verifySupabaseAuthHeader(req.headers['authorization']);
      const memberId =
        typeof req.query['memberId'] === 'string' && req.query['memberId'].trim()
          ? req.query['memberId'].trim()
          : DEFAULT_MEMBER_ID;
      const csv = await exportMemberLedgerCsv(memberId, authContext);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="SkillSwap_Credit_Ledger.csv"');
      res.send(csv);
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  // Profile updates
  app.patch('/api/members/:id', async (req: Request, res: Response) => {
    try {
      const authContext = await verifySupabaseAuthHeader(req.headers['authorization']);
      const memberId = String(req.params['id'] ?? '');
      const {
        name,
        bio,
        avatar_url,
        roll_number,
        department,
        year_of_study,
        teaching_skills,
        learning_interests,
      } = req.body ?? {};
      await updateMemberProfile(
        memberId,
        {
          name: typeof name === 'string' ? name : undefined,
          bio: typeof bio === 'string' ? bio : undefined,
          avatar_url: typeof avatar_url === 'string' ? avatar_url : undefined,
          roll_number: typeof roll_number === 'string' ? roll_number : undefined,
          department: typeof department === 'string' ? department : undefined,
          year_of_study: typeof year_of_study === 'string' ? year_of_study : undefined,
          teaching_skills: Array.isArray(teaching_skills) ? teaching_skills.map(String) : undefined,
          learning_interests: Array.isArray(learning_interests)
            ? learning_interests.map(String)
            : undefined,
        },
        authContext,
      );
      res.json({ ok: true });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  // Notifications actions
  app.post('/api/notifications', async (req: Request, res: Response) => {
    try {
      const authContext = await verifySupabaseAuthHeader(req.headers['authorization']);
      const { memberId, action, notificationId } = req.body ?? {};
      if (action !== 'mark_read' && action !== 'mark_all_read' && action !== 'clear_all') {
        throw new AppError('Invalid notification action.', 400);
      }
      await updateNotifications(
        String(memberId ?? ''),
        action,
        typeof notificationId === 'string' ? notificationId : undefined,
        authContext,
      );
      res.json({ ok: true });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  // Theme preference persistence
  app.post('/api/preferences/theme', async (req: Request, res: Response) => {
    try {
      const authContext = await verifySupabaseAuthHeader(req.headers['authorization']);
      const { memberId, theme } = req.body ?? {};
      await saveThemePreference(
        String(memberId ?? DEFAULT_MEMBER_ID),
        theme as ThemeMode,
        authContext,
      );
      res.json({ ok: true });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  // Full User Preferences update
  app.patch('/api/preferences', async (req: Request, res: Response) => {
    try {
      const authContext = await verifySupabaseAuthHeader(req.headers['authorization']);
      const { memberId, updates } = req.body ?? {};
      const preferences = await saveUserPreferences(
        String(memberId ?? DEFAULT_MEMBER_ID),
        (updates ?? {}) as Partial<Omit<UserPreferences, 'member_id' | 'updated_at'>>,
        authContext,
      );
      res.json({ ok: true, preferences });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  // Favourite skill offers toggle
  app.post('/api/preferences/favorites', async (req: Request, res: Response) => {
    try {
      const authContext = await verifySupabaseAuthHeader(req.headers['authorization']);
      const { memberId, offerId } = req.body ?? {};
      const favorite_offer_ids = await toggleFavoriteOffer(
        String(memberId ?? DEFAULT_MEMBER_ID),
        String(offerId ?? ''),
        authContext,
      );
      res.json({ ok: true, favorite_offer_ids });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  // Recently viewed skill offer tracking
  app.post('/api/preferences/recently-viewed', async (req: Request, res: Response) => {
    try {
      const authContext = await verifySupabaseAuthHeader(req.headers['authorization']);
      const { memberId, offerId } = req.body ?? {};
      const recently_viewed_ids = await recordRecentlyViewedOffer(
        String(memberId ?? DEFAULT_MEMBER_ID),
        String(offerId ?? ''),
        authContext,
      );
      res.json({ ok: true, recently_viewed_ids });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  // Protected Demo Reset Challenge + Execution (/api/reset and /reset)
  app.post('/api/reset/challenge', (_req: Request, res: Response) => {
    const challengeToken = issueResetChallenge();
    res.json({ challengeToken });
  });

  const handleProtectedReset = async (req: Request, res: Response) => {
    try {
      const { challengeToken, confirmed } = req.body ?? {};
      const expectedSecret = process.env['RESET_SECRET']?.trim();
      const providedSecret = req.headers['x-reset-secret'];

      if (confirmed !== true) {
        throw new AppError('Explicit confirmation is required to reset demo data.', 400);
      }

      const validSecret = Boolean(expectedSecret && providedSecret === expectedSecret);
      const validChallenge = consumeResetChallenge(
        typeof challengeToken === 'string' ? challengeToken : undefined,
      );

      if (!validChallenge && !validSecret) {
        throw new AppError('Invalid or expired reset confirmation token. Please reopen the reset dialog.', 403);
      }

      const now = Date.now();
      if (now - lastResetTimestamp < 3000) {
        throw new AppError('Reset just completed. Please wait a few seconds before resetting again.', 429);
      }

      await resetDemoData();
      lastResetTimestamp = Date.now();
      res.json({ ok: true, message: 'Demo data restored successfully.' });
    } catch (err) {
      handleRouteError(res, err);
    }
  };

  app.post('/api/reset', handleProtectedReset);
  app.post('/reset', handleProtectedReset);

  // Vite middleware in development, static dist serving in production
  const isProd = process.env['NODE_ENV'] === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SkillSwap server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SkillSwap server:', err);
  process.exit(1);
});
