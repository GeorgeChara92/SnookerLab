/**
 * Live sync.
 *
 * The app already reads everything back from Supabase when you sign in, so a second phone shows
 * the same data. What it did not do was notice a change while it was open: score a frame on the
 * tablet at the table and the phone in your pocket stayed on yesterday's numbers.
 *
 * This listens to the database for the signed-in player's rows and refreshes the affected store.
 * Refreshing rather than patching row by row keeps one source of truth: whatever Supabase holds
 * is what the screen shows.
 */

import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "../api/supabase";
import {
  useAIAnalysesStore,
  useCustomRoutinesStore,
  useMatchesStore,
  usePracticePlanStore,
  useRoutineScoresStore,
  useSessionsStore,
  useTournamentsStore,
} from "../store";
import { useScanSnookerStore } from "../store/scanSnookerStore";
import { useCommunityStore } from "../store/communityStore";
import { useChatStore } from "../store/chatStore";
import { useCoachStore } from "../store/coachStore";
import { notifyBookingUpdate } from "../features/coach/sessionReminders";
import { hasPendingWrites, type SyncScope } from "./outbox";

/**
 * Which store a table belongs to. Child tables have no user_id of their own, so they are not
 * filtered here; row level security already limits what this connection is sent.
 */
const TABLE_SCOPES: Record<string, SyncScope> = {
  matches: "matches",
  match_frames: "matches",
  tournaments: "tournaments",
  tournament_fixtures: "tournaments",
  tournament_fixture_frames: "tournaments",
  session_templates: "sessions",
  session_logs: "sessions",
  session_log_results: "sessions",
  routine_score_entries: "routines",
  ai_analyses: "ai",
  custom_routines: "customRoutines",
  practice_plans: "plan",
  scan_positions: "scans",
  friendships: "community",
  blocks: "community",
  messages: "chat",
  conversations: "chat",
  conversation_members: "chat",
  group_members: "chat",
  group_invites: "chat",
  coach_bookings: "coach",
  coach_availability: "coach",
  coach_session_notes: "coach",
  coach_session_routines: "coach",
  coach_session_recaps: "coach",
  coach_homework: "coach",
};

const refreshers: Record<SyncScope, (userId: string) => Promise<void>> = {
  matches: (userId) => useMatchesStore.getState().hydrateMatchesForUser(userId),
  tournaments: (userId) => useTournamentsStore.getState().hydrateTournamentsForUser(userId),
  sessions: (userId) => useSessionsStore.getState().hydrateSessionsForUser(userId),
  routines: (userId) => useRoutineScoresStore.getState().hydrateEntriesForUser(userId),
  ai: (userId) => useAIAnalysesStore.getState().hydrateAnalysesForUser(userId),
  customRoutines: (userId) => useCustomRoutinesStore.getState().hydrate(userId),
  plan: (userId) => usePracticePlanStore.getState().hydrate(userId),
  scans: (userId) => useScanSnookerStore.getState().hydrate(userId),
  community: (userId) => useCommunityStore.getState().hydrate(userId),
  chat: () => useChatStore.getState().refresh(),
  coach: (userId) => useCoachStore.getState().hydrate(userId),
};

/** A burst of changes (a fixture, its frames, the tournament row) should cause one refresh. */
const SETTLE_MS = 400;

let channel: RealtimeChannel | null = null;
let currentUserId: string | null = null;
let pendingScopes = new Set<SyncScope>();
let settleTimer: ReturnType<typeof setTimeout> | null = null;
let hasConnectedOnce = false;

const runRefresh = async () => {
  settleTimer = null;
  const userId = currentUserId;
  const scopes = Array.from(pendingScopes);
  pendingScopes = new Set();

  if (!userId || !scopes.length) return;

  await Promise.all(
    scopes.map(async (scope) => {
      // Anything still waiting in the outbox is ahead of the server, and refreshing would
      // wipe it off the screen. Leave it alone until the queue drains.
      if (hasPendingWrites(scope)) return;

      try {
        await refreshers[scope](userId);
      } catch (error) {
        console.warn(`Live refresh failed for ${scope}:`, error);
      }
    })
  );
};

const scheduleRefresh = (scope: SyncScope) => {
  pendingScopes.add(scope);
  if (settleTimer) clearTimeout(settleTimer);
  settleTimer = setTimeout(() => {
    void runRefresh();
  }, SETTLE_MS);
};

/** A catch-up already running, so a reconnect and a return to the app at once share one. */
let everythingInFlight: Promise<void> | null = null;

/** Pull everything again, for when the app comes back to the foreground. */
export const refreshEverything = async () => {
  if (everythingInFlight) return everythingInFlight;
  everythingInFlight = pullEverything().finally(() => {
    everythingInFlight = null;
  });
  return everythingInFlight;
};

const pullEverything = async () => {
  const userId = currentUserId;
  if (!userId) return;

  await Promise.all(
    (Object.keys(refreshers) as SyncScope[]).map(async (scope) => {
      if (hasPendingWrites(scope)) return;
      try {
        await refreshers[scope](userId);
      } catch (error) {
        console.warn(`Refresh failed for ${scope}:`, error);
      }
    })
  );
};

export const startRealtime = (userId: string) => {
  if (currentUserId === userId && channel) return;

  stopRealtime();
  currentUserId = userId;

  const next = supabase.channel(`player-${userId}`);

  Object.entries(TABLE_SCOPES).forEach(([table, scope]) => {
    next.on("postgres_changes", { event: "*", schema: "public", table }, () => scheduleRefresh(scope));
  });

  // Not in TABLE_SCOPES/refreshers above because nothing here needs re-fetching for this - just a
  // local notification when a coach this player is in a group with posts something new.
  next.on(
    "postgres_changes",
    { event: "INSERT", schema: "public", table: "coach_group_posts" },
    (payload) => {
      const row = payload.new as { group_id?: string; coach_id?: string };
      if (!row.group_id || row.coach_id === userId) return;
      const group = useCoachStore.getState().memberCoachGroups.find((item) => item.id === row.group_id);
      if (!group) return;
      void notifyBookingUpdate("New post", `${group.name} has something new for you.`);
    }
  );

  channel = next;

  // Join only once the saved sign-in has loaded (and been renewed, if it expired while the app was
  // closed). On a cold start this runs straight from the saved user id, before Supabase has read the
  // session back - and a channel that joins without the token joins as a signed-out visitor. The
  // server then filters out every private change (friend requests, messages, bookings) for the life
  // of that channel; the token arriving a moment later does not lift it. Tested against the live
  // project on 2026-11-26: joined early, a friend request never arrived; joined after, it did.
  void (async () => {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (channel !== next) return; // signed out or switched account meanwhile
    if (!token || data.session?.user.id !== userId) {
      // Drop the unjoined channel so the next sign-in event (which calls startRealtime again) builds
      // a fresh one instead of returning early on this one.
      console.warn("Live sync is waiting for a sign-in; the app will still refresh when it is opened.");
      stopRealtime();
      return;
    }
    await supabase.realtime.setAuth(token);
    if (channel !== next) return;

    next.subscribe((status) => {
      if (status === "SUBSCRIBED") {
        // The first connection follows the sign-in fetch, so there is nothing to catch up on.
        // A later one means the connection dropped, and this device may have missed something.
        if (hasConnectedOnce) void refreshEverything();
        hasConnectedOnce = true;
      } else if (status === "CHANNEL_ERROR") {
        console.warn("Live sync could not connect; the app will still refresh when it is opened.");
      }
    });
  })();
};

export const stopRealtime = () => {
  if (settleTimer) {
    clearTimeout(settleTimer);
    settleTimer = null;
  }
  pendingScopes = new Set();
  currentUserId = null;
  hasConnectedOnce = false;

  if (channel) {
    void supabase.removeChannel(channel);
    channel = null;
  }
};
