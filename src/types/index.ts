import type { MatchShare, RoutineShare } from "../features/community/chatShare";
import type { RuleTopicId } from "../features/rules/rules";

export type SkillLevel = "beginner" | "intermediate" | "advanced" | "professional";
export type DifficultyLevel = "beginner" | "intermediate" | "advanced";
export type RoutineContentType = "routine" | "guide";
export type ScoringType = "points" | "percentage" | "count" | "time";
export type SyncStatus = "synced" | "pending" | "error";
export type MatchType = "casual" | "league" | "tournament" | "practice";
export type MatchFormat = "best_of" | "first_to" | "timed";
export type MatchResult = "win" | "loss" | "draw";
export type MatchRecordingMode = "live" | "manual";
export type TournamentType = "knockout" | "league";
export type TournamentEntryMode = "singles" | "doubles";
export type TournamentPairingMode = "random" | "manual";
export type TournamentFixtureStatus = "pending" | "completed";
/** How a league table awards points: 3 a win and 1 a draw, a point for every frame won, or the
 *  organiser's own points (LeaguePoints). */
export type LeagueScoring = "match" | "frames" | "custom";
/** Points for a match won, drawn and lost, and for each frame won. */
export type LeaguePoints = { win: number; draw: number; loss: number; frame: number };
/** "best_of" stops once someone has won; "fixed" plays every frame, so a match can be drawn. */
export type LeagueMatchLength = "best_of" | "fixed";
export type LiveFrameSide = "user" | "opponent";
export type LiveFrameWinner = "user" | "opponent" | "draw";
export type LiveFrameFoulType = "in_off" | "foul_and_miss" | "push_shot" | "touching_ball" | "wrong_ball" | "other";
export type AnalysisType = "shot" | "stance" | "technique" | "tactical" | "full_session";
export type AnalysisStatus = "pending" | "processing" | "completed" | "failed";
export type SubscriptionTier = "free" | "half_century" | "century";

export interface User {
  /** Set once the player has been through (or skipped) the welcome tour, on any phone. */
  tour_seen?: boolean;
  /** Same, for the separate coach tour shown the first time this account opens coach view. */
  coach_tour_seen?: boolean;
  id: string;
  email: string;
  username?: string;
  /** Collected at registration so a coach they book with sees a real name, not just a handle. */
  full_name?: string;
  /** Chosen at registration - "coach" or "both" submits a coach_applications row rather than
   * granting anything itself; is_coach is only ever set by an admin approving one (see
   * 20261016_0001_coach_applications.sql). Still used to decide whether the dual-account
   * ChooseView wizard applies, once is_coach is actually true. */
  account_type?: "player" | "coach" | "both";
  profile_image_url?: string;
  avatar_preset?: string;
  country_code?: string;
  bio?: string;
  cue_preference?: string;
  skill_level?: SkillLevel;
  /** Chosen during the registration wizard, seeded onto the public profile on first login - see
   * communityStore.hydrate. Never checked for uniqueness before then, since that needs a session. */
  handle?: string;
  coach_location?: string;
  coach_lat?: number;
  coach_lng?: number;
  wpbsa_accredited?: boolean;
  coach_qualifications?: string[];
  subscription_tier?: SubscriptionTier;
  subscription_anchor_date?: string;
  /** Separate from subscription_tier: a coach can be on any player tier (or free) and separately
   * subscribed to the Coach plan, which is what actually unlocks the booking diary. */
  coach_subscription_active?: boolean;
  created_at: string;
  updated_at: string;
}

export interface RoutineCategory {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  color?: string;
  order_index: number;
  created_at: string;
}

export interface Routine {
  id: string;
  category_id: string;
  category?: RoutineCategory;
  name: string;
  icon?: string;
  summary?: string;
  youtube_video_id?: string;
  youtube_url?: string;
  youtube_title?: string;
  youtube_channel?: string;
  youtube_alt_video_id?: string;
  youtube_alt_url?: string;
  youtube_alt_title?: string;
  youtube_alt_channel?: string;
  description?: string;
  content_type?: RoutineContentType;
  difficulty: DifficultyLevel;
  setup_instructions?: string;
  steps?: string[];
  success_criteria?: string;
  improves?: string[];
  scoring_type: ScoringType;
  max_score?: number;
  estimated_duration_minutes?: number;
  is_system_routine: boolean;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface Match {
  id: string;
  user_id: string;
  opponent_name: string;
  /** A friend the match is linked to; it counts for them too once they confirm it. */
  opponent_id?: string;
  /** For a linked match: whether the friend has confirmed the result. */
  opponent_status?: "pending" | "confirmed" | "disputed" | "removed";
  /** Set on a match a friend scored against the player: the friend's id. Read-only here. */
  linked_by?: string;
  date: string;
  location?: string;
  match_type: MatchType;
  format: MatchFormat;
  target_frames?: number;
  frames_played: number;
  user_score: number;
  opponent_score: number;
  result: MatchResult;
  notes?: string;
  recording_mode?: MatchRecordingMode;
  /** The player's own highest break, entered with a result typed in by hand. */
  highest_break?: number;
  sync_status: SyncStatus;
  created_at: string;
  updated_at: string;
}

export interface LiveFrameBreakEntry {
  player: LiveFrameSide;
  points: number;
  endedBy: "visit_end" | "foul" | "switch" | "frame_end";
  timestamp: string;
}

export interface LiveFrameEvent {
  id: string;
  kind: "pot" | "foul" | "visit_end" | "switch" | "re_rack" | "frame_saved";
  timestamp: string;
  player?: LiveFrameSide;
  ball?: "red" | "yellow" | "green" | "brown" | "blue" | "pink" | "black";
  points?: number;
  foulValue?: 4 | 5 | 6 | 7;
  foulType?: LiveFrameFoulType;
  note?: string;
  /** A pot of the ball nominated as a free ball. */
  freeBall?: boolean;
  /** Why a visit ended: a missed pot or a safety shot. */
  reason?: "miss" | "safety";
}

export interface LiveFrameRecord {
  id: string;
  match_id: string;
  frame_number: number;
  user_score: number;
  opponent_score: number;
  winner: LiveFrameWinner;
  highest_break_user: number;
  highest_break_opponent: number;
  breaks: LiveFrameBreakEntry[];
  events: LiveFrameEvent[];
  abandoned?: boolean;
  created_at: string;
}

export interface TournamentFrameScore {
  frame_number: number;
  score_a: number;
  score_b: number;
  winner: "a" | "b" | "draw";
}

export interface TournamentFixture {
  id: string;
  tournament_id: string;
  round_number: number;
  fixture_index: number;
  participant_a: string;
  participant_b: string;
  best_of_frames: number;
  frame_scores?: TournamentFrameScore[];
  score_a?: number;
  score_b?: number;
  winner?: string;
  status: TournamentFixtureStatus;
  /** League: each player's highest break in this fixture, when entered. */
  high_break_a?: number;
  high_break_b?: number;
}

export interface Tournament {
  id: string;
  name: string;
  date: string;
  tournament_type: TournamentType;
  entry_mode: TournamentEntryMode;
  pairing_mode: TournamentPairingMode;
  best_of_frames: number;
  participants: string[];
  fixtures: TournamentFixture[];
  status: "active" | "completed";
  previous_champion?: string;
  notes?: string;
  /** League only (a knockout reads the defaults). */
  scoring?: LeagueScoring;
  /** With "custom" scoring: the organiser's points. */
  points?: LeaguePoints;
  match_length?: LeagueMatchLength;
  season?: string;
  /** Match week 1's date (YYYY-MM-DD); each week after is days_between days on. */
  start_date?: string;
  days_between?: number;
  /** Players who are on Snookered (friends, clients), by the name they are entered under. */
  participant_ids?: Record<string, string>;
  /** Who runs it. Someone else's is one the player is in: they can follow it, not change it. */
  owner_id?: string;
  created_at: string;
  updated_at: string;
}

export interface AIAnalysis {
  id: string;
  user_id: string;
  video_url: string;
  video_thumbnail_url?: string;
  analysis_type: AnalysisType;
  status: AnalysisStatus;
  context_tags?: string[];
  user_notes?: string;
  feedback?: string;
  recommendations?: string[];
  error_message?: string;
  report_json?: {
    summary: string;
    positives: string[];
    improvements: string[];
    possible_causes: string[];
    not_assessable: string[];
    coaching_tip: string;
    /** How much of what the focus needs the camera showed. Reports before Gemini have none. */
    confidence?: "high" | "medium" | "low";
    /** Where the camera was, in the coach's words. */
    camera_view?: string;
    model?: string;
  };
  created_at: string;
  updated_at?: string;
}

export interface RoutineScoreEntry {
  id: string;
  routine_id: string;
  routine_name: string;
  score: string;
  notes?: string;
  recorded_at: string;
}

export interface SessionTemplate {
  id: string;
  name: string;
  notes?: string;
  routine_ids: string[];
  created_at: string;
  updated_at: string;
}

export interface SessionLogResult {
  routine_id: string;
  score: string;
  notes?: string;
}

export interface SessionLog {
  id: string;
  /** Null once the template this was played from has been deleted. */
  template_id: string | null;
  template_name: string;
  date: string;
  recorded_at: string;
  results: SessionLogResult[];
}

// Navigation Types
export type RootStackParamList = {
  Auth: undefined;
  Loading: undefined;
  /** Player or coach view, shown once per app open to a coach-flagged account. */
  ChooseView: undefined;
  Main: undefined;
  ProfileModal: undefined;
  /** Sending a routine or match result to a chat; a custom routine is shared by link first. */
  SendToChat: { share: RoutineShare | MatchShare; customRoutineId?: string };
  /** A coach's session in progress: a countdown and notes as it happens. */
  LiveSession: { bookingId: string };
  /** A PDF opened in-app rather than in the system browser, so its storage URL is never shown. */
  PdfViewer: { url: string; title?: string };
  /** Building a custom routine from outside the Practice tab (coach mode has no Practice tab of
   * its own). `returnToCaller` skips the player flow's "open the new routine" hop and just closes. */
  CustomRoutineBuilder: { routineId?: string; returnToCaller?: boolean } | undefined;
  /** The Coach plan: separate from the player's subscription_tier, this is what actually unlocks
   * the booking diary for an approved coach. */
};

export type AuthStackParamList = {
  Login: { notice?: string; prefillEmail?: string } | undefined;
  Register: undefined;
  ForgotPassword: undefined;
  ConfirmEmail: { email: string };
  UpdatePassword: undefined;
};

export type MainTabParamList = {
  Dashboard: undefined;
  Practice: undefined;
  Community: undefined;
  Matches: undefined;
  Stats: undefined;
  AICoach: undefined;
  Coaching: undefined;
};

/** A player's own view of their coaching: sessions requested and booked, reminders as they come
 * up, and the groups a coach has added them to - the mirror of the coach's Today tab, but for the
 * person being coached. */
export type CoachingStackParamList = {
  CoachingHome: undefined;
  CoachGroup: { groupId: string; groupName: string };
  CoachingSession: { bookingId: string };
};

/**
 * A coach's own side, shown instead of MainTabParamList while useUiModeStore is "coach" - a
 * separate experience, not one more tab on the player's, with room for what a coach actually
 * needs: today's sessions, a calendar instead of a flat list, and their clients.
 */
export type CoachModeTabParamList = {
  CoachDashboard: undefined;
  CoachToday: undefined;
  CoachCalendar: undefined;
  CoachClients: undefined;
  CoachGroups: undefined;
  CoachRoutines: undefined;
  CoachChats: undefined;
};

/** The coach's own inbox - separate from Groups, so a coach juggling a lot of clients is not
 * scrolling past group posts to find a direct message, or the other way round. */
export type CoachChatsStackParamList = {
  ChatsList: undefined;
  Chat: { conversationId: string };
  NewChat: undefined;
  PlayerProfile: { userId: string };
  Group: { groupId: string };
  SharedRoutine: { id: string };
};

/** The coach's client list, and one client's history with them. */
export type CoachClientsStackParamList = {
  ClientsList: undefined;
  ClientDetail: { clientId: string; clientName: string };
  Chat: { conversationId: string };
  /** ChatScreen's header links here on a direct chat; registered so that still works in coach mode. */
  PlayerProfile: { userId: string };
};

/** The coach's own client groups: broadcasting practice content to several clients at once. */
/** A coach's routines: their own (built here or in player view - one account), and the library,
 * each one ready to set as homework or send to a client. */
export type CoachRoutinesStackParamList = {
  RoutinesHome: undefined;
  CoachRoutine: { routineId: string };
};

export type CoachGroupsStackParamList = {
  GroupsList: undefined;
  /** Creating a group, picking which clients are in it. */
  CoachGroupForm: undefined;
  CoachGroup: { groupId: string; groupName: string };
  CoachGroupPostForm: { groupId: string };
  /** A coach's leagues and tournaments live here too, on the same screens as a player's. */
  NewLeague: MatchesStackParamList["NewLeague"];
  LeagueDetail: MatchesStackParamList["LeagueDetail"];
  NewTournament: MatchesStackParamList["NewTournament"];
  TournamentDetail: MatchesStackParamList["TournamentDetail"];
};

export type DashboardStackParamList = {
  DashboardHome: undefined;
};

/** Practice holds the routine library, the player's own routines and their sessions. */
export type PracticeStackParamList = SessionsStackParamList & {
  /** Opens on a tab when given one: the library, the player's routines, or sessions. */
  RoutineCategories: { tab?: "library" | "mine" | "saved" | "sessions" } | undefined;
  RoutinesList: { categoryId: string };
  RoutineDetail: { routineId: string };
  RecordRoutineScore: { routineId: string };
  /** A player's own routine. */
  CustomRoutine: { routineId: string };
  /** Building a new routine, or editing one when given its id. */
  CustomRoutineBuilder: { routineId?: string } | undefined;
  /** Setting a routine up on the real table with the camera. */
  RoutineAR: { routineId: string };
  RoutineLeaderboard: { routineKey: string; name: string };
  /** The rules of snooker, and one rule in full. */
  Rules: undefined;
  RuleTopic: { topicId: RuleTopicId };
};

export type MatchesStackParamList = {
  MatchesList: undefined;
  OpponentMatches: { opponentName: string };
  MatchDetail: { matchId: string };
  LiveFrameScoring: { matchId: string };
  /** Recording a snookered position, and replacing the balls after a miss. */
  ScanSnooker: { matchId: string; frameNumber: number };
  /** Walking a lap of the table to find the balls, being tested alongside Scan Snooker. */
  RecordSnooker: { matchId: string; frameNumber: number };
  /** The end of a match: who won and how, and what next. */
  MatchComplete: { matchId: string };
  /** A new match, set up from an opponent or a rematch when given. */
  NewMatch:
    | { opponentName?: string; opponentId?: string; location?: string; targetFrames?: number; matchType?: MatchType }
    | undefined;
  NewTournament:
    | {
        prefill?: {
          name?: string;
          participants: string[];
          tournamentType: TournamentType;
          entryMode: TournamentEntryMode;
          pairingMode: TournamentPairingMode;
          bestOfFrames: number;
          previousChampion?: string;
          autoRunDraw?: boolean;
          participantIds?: Record<string, string>;
        };
      }
    | undefined;
  TournamentDetail: { tournamentId: string };
  /** A new league; `prefill` starts a new season of one already played. */
  NewLeague:
    | {
        prefill?: {
          name?: string;
          participants: string[];
          participantIds?: Record<string, string>;
          scoring?: LeagueScoring;
          points?: LeaguePoints;
          matchLength?: LeagueMatchLength;
          frames?: number;
          meetings?: number;
          /** Left out for a league without dates. */
          daysBetween?: number;
          previousChampion?: string;
        };
      }
    | undefined;
  LeagueDetail: { tournamentId: string };
};

export type SessionsStackParamList = {
  SessionsHome: undefined;
  SessionTemplateDetail: { templateId: string };
  SessionSetup: { templateId?: string } | undefined;
  ActiveSession: { templateId: string; date?: string };
  GuidedSessionBuilder: undefined;
  /** The week's plan, the weekly target, streaks and goals. */
  PracticePlan: undefined;
  NewGoal: undefined;
};

export type CommunityStackParamList = {
  CommunityHome: { segment?: "friends" | "requests" | "find" } | undefined;
  PlayerProfile: { userId: string };
  /** A coach's profile, reached from Find a Coach - bio, qualifications and booking, not the
   * general player profile's friends/stats/routines. */
  CoachProfile: { userId: string };
  /** The player's handle, bio and privacy; the first-time setup when `setup` is true. */
  /** `setup`: making a profile for the first time. `welcome`: the first visit to Community, to
   *  look over the profile the player was given at sign-up and fill in more of it. */
  CommunitySettings: { setup?: boolean; welcome?: boolean };
  AdminReports: undefined;
  AdminCoachApplications: undefined;
  RoutineLibrary: undefined;
  /** Every routine leaderboard, searchable. */
  RoutineBoards: undefined;
  Chats: undefined;
  Chat: { conversationId: string };
  NewChat: undefined;
  Groups: undefined;
  Group: { groupId: string };
  /** Creating a group, or its settings when given one. */
  GroupForm: { groupId?: string };
  SharedRoutine: { id: string };
  Leaderboards: undefined;
  /** News from the professional tour, or live scores/results when opened straight to that segment. */
  TourNews: { segment?: "news" | "live" | "rankings" } | undefined;
  /** Following a match someone is scoring. */
  LiveMatch: { matchId: string };
  /** A professional player's snooker.org profile and recent/upcoming tour matches. */
  ProTourPlayer: { playerId: number };
  /** A tournament's full fixture list, venue and dates - everything one of its matches shows. */
  ProTourTournament: { tournamentId: number };
  ProTourMatch: { matchId: number };
  /** One routine's leaderboard; the key is a library routine's id or "shared:<id>". */
  RoutineLeaderboard: { routineKey: string; name: string; group?: { name: string; memberIds: string[] } };
  /** Booking a session with a coach, from their profile. */
  BookCoach: { coachId: string; coachName: string };
  /** Browsing and searching coaches who have an account. */
  FindCoach: undefined;
};

export type StatsStackParamList = {
  Dashboard: undefined;
};

export type AICoachStackParamList = {
  AIDashboard: undefined;
  VideoUpload: undefined;
  AnalysisDetail: { analysisId: string };
  AnalysisHistory: undefined;
};

export type ProfileStackParamList = {
  ProfileHome: undefined;
  Settings: undefined;
  SubscriptionPlans: undefined;
  Achievements: undefined;
  AvatarPicker: undefined;
  EditProfileField: { field: "skill_level" | "country_code" | "cue_preference" };
  /** Editing what a coach shows on their listing, and switching to the coach view. */
  CoachSettings: undefined;
  /** A player asking to become a coach - reviewed by hand, see 20261016_0001_coach_applications.sql. */
  ApplyToCoach: undefined;
  /** A note about the app itself, read by an admin - not a coach review, not a support request. */
  Feedback: undefined;
  /** The Coach plan - subscribe, restore or manage it - reachable from either view. */
  CoachPlan: undefined;
};
