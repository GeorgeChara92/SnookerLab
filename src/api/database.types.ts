export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      activity: {
        Row: {
          created_at: string
          dedupe_key: string
          detail: string | null
          id: string
          kind: string
          payload: Json | null
          title: string
          user_id: string
        }
        Insert: {
          created_at?: string
          dedupe_key: string
          detail?: string | null
          id?: string
          kind: string
          payload?: Json | null
          title: string
          user_id?: string
        }
        Update: {
          created_at?: string
          dedupe_key?: string
          detail?: string | null
          id?: string
          kind?: string
          payload?: Json | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_analyses: {
        Row: {
          analysis_type: string
          context_tags: string[]
          created_at: string
          error_message: string | null
          failure_detail: string | null
          feedback: string | null
          id: string
          recommendations: string[]
          report_json: Json | null
          status: string
          thumbnail_path: string | null
          updated_at: string
          user_id: string
          user_notes: string | null
          video_path: string
        }
        Insert: {
          analysis_type: string
          context_tags?: string[]
          created_at?: string
          error_message?: string | null
          failure_detail?: string | null
          feedback?: string | null
          id?: string
          recommendations?: string[]
          report_json?: Json | null
          status?: string
          thumbnail_path?: string | null
          updated_at?: string
          user_id: string
          user_notes?: string | null
          video_path: string
        }
        Update: {
          analysis_type?: string
          context_tags?: string[]
          created_at?: string
          error_message?: string | null
          failure_detail?: string | null
          feedback?: string | null
          id?: string
          recommendations?: string[]
          report_json?: Json | null
          status?: string
          thumbnail_path?: string | null
          updated_at?: string
          user_id?: string
          user_notes?: string | null
          video_path?: string
        }
        Relationships: []
      }
      app_admins: {
        Row: {
          user_id: string
        }
        Insert: {
          user_id: string
        }
        Update: {
          user_id?: string
        }
        Relationships: []
      }
      app_errors: {
        Row: {
          app_version: string | null
          created_at: string
          fatal: boolean
          id: string
          message: string
          platform: string | null
          screen: string | null
          source: string
          stack: string | null
          update_id: string | null
          user_id: string | null
        }
        Insert: {
          app_version?: string | null
          created_at?: string
          fatal?: boolean
          id?: string
          message: string
          platform?: string | null
          screen?: string | null
          source: string
          stack?: string | null
          update_id?: string | null
          user_id?: string | null
        }
        Update: {
          app_version?: string | null
          created_at?: string
          fatal?: boolean
          id?: string
          message?: string
          platform?: string | null
          screen?: string | null
          source?: string
          stack?: string | null
          update_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      app_feedback: {
        Row: {
          created_at: string
          id: string
          message: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          user_id?: string | null
        }
        Relationships: []
      }
      blocked_words: {
        Row: {
          word: string
        }
        Insert: {
          word: string
        }
        Update: {
          word?: string
        }
        Relationships: []
      }
      blocks: {
        Row: {
          blocked: string
          blocker: string
          created_at: string
        }
        Insert: {
          blocked: string
          blocker?: string
          created_at?: string
        }
        Update: {
          blocked?: string
          blocker?: string
          created_at?: string
        }
        Relationships: []
      }
      coach_applications: {
        Row: {
          bio: string | null
          created_at: string
          email: string
          experience: string
          full_name: string
          id: string
          lat: number | null
          lng: number | null
          location: string | null
          qualifications: string[]
          reviewed_at: string | null
          reviewer_note: string | null
          social_links: string | null
          status: string
          user_id: string | null
          wpbsa_accredited: boolean
          wpbsa_number: string | null
        }
        Insert: {
          bio?: string | null
          created_at?: string
          email: string
          experience: string
          full_name: string
          id?: string
          lat?: number | null
          lng?: number | null
          location?: string | null
          qualifications?: string[]
          reviewed_at?: string | null
          reviewer_note?: string | null
          social_links?: string | null
          status?: string
          user_id?: string | null
          wpbsa_accredited?: boolean
          wpbsa_number?: string | null
        }
        Update: {
          bio?: string | null
          created_at?: string
          email?: string
          experience?: string
          full_name?: string
          id?: string
          lat?: number | null
          lng?: number | null
          location?: string | null
          qualifications?: string[]
          reviewed_at?: string | null
          reviewer_note?: string | null
          social_links?: string | null
          status?: string
          user_id?: string | null
          wpbsa_accredited?: boolean
          wpbsa_number?: string | null
        }
        Relationships: []
      }
      coach_availability: {
        Row: {
          coach_id: string
          created_at: string
          ends_at: string
          id: string
          starts_at: string
        }
        Insert: {
          coach_id: string
          created_at?: string
          ends_at: string
          id?: string
          starts_at: string
        }
        Update: {
          coach_id?: string
          created_at?: string
          ends_at?: string
          id?: string
          starts_at?: string
        }
        Relationships: []
      }
      coach_bookings: {
        Row: {
          availability_id: string | null
          awaiting_response_from: string | null
          coach_id: string
          created_at: string
          ends_at: string
          guest_name: string | null
          id: string
          note: string | null
          player_id: string | null
          reschedule_reason: string | null
          starts_at: string
          status: string
          updated_at: string
        }
        Insert: {
          availability_id?: string | null
          awaiting_response_from?: string | null
          coach_id: string
          created_at?: string
          ends_at: string
          guest_name?: string | null
          id?: string
          note?: string | null
          player_id?: string | null
          reschedule_reason?: string | null
          starts_at: string
          status?: string
          updated_at?: string
        }
        Update: {
          availability_id?: string | null
          awaiting_response_from?: string | null
          coach_id?: string
          created_at?: string
          ends_at?: string
          guest_name?: string | null
          id?: string
          note?: string | null
          player_id?: string | null
          reschedule_reason?: string | null
          starts_at?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "coach_bookings_availability_id_fkey"
            columns: ["availability_id"]
            isOneToOne: false
            referencedRelation: "coach_availability"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_gallery_photos: {
        Row: {
          coach_id: string
          created_at: string
          id: string
          path: string
        }
        Insert: {
          coach_id: string
          created_at?: string
          id?: string
          path: string
        }
        Update: {
          coach_id?: string
          created_at?: string
          id?: string
          path?: string
        }
        Relationships: []
      }
      coach_group_members: {
        Row: {
          added_at: string
          group_id: string
          player_id: string
        }
        Insert: {
          added_at?: string
          group_id: string
          player_id: string
        }
        Update: {
          added_at?: string
          group_id?: string
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coach_group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "coach_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_group_posts: {
        Row: {
          caption: string | null
          coach_id: string
          created_at: string
          file_name: string | null
          group_id: string
          id: string
          media_path: string
          media_type: string
        }
        Insert: {
          caption?: string | null
          coach_id: string
          created_at?: string
          file_name?: string | null
          group_id: string
          id?: string
          media_path: string
          media_type: string
        }
        Update: {
          caption?: string | null
          coach_id?: string
          created_at?: string
          file_name?: string | null
          group_id?: string
          id?: string
          media_path?: string
          media_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "coach_group_posts_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "coach_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_groups: {
        Row: {
          coach_id: string
          created_at: string
          id: string
          name: string
        }
        Insert: {
          coach_id: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          coach_id?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      coach_homework: {
        Row: {
          archived_at: string | null
          booking_id: string | null
          coach_id: string
          created_at: string
          id: string
          note: string | null
          per_week: number | null
          player_id: string
          routine_id: string
          routine_name: string
          target_score: number | null
        }
        Insert: {
          archived_at?: string | null
          booking_id?: string | null
          coach_id: string
          created_at?: string
          id?: string
          note?: string | null
          per_week?: number | null
          player_id: string
          routine_id: string
          routine_name: string
          target_score?: number | null
        }
        Update: {
          archived_at?: string | null
          booking_id?: string | null
          coach_id?: string
          created_at?: string
          id?: string
          note?: string | null
          per_week?: number | null
          player_id?: string
          routine_id?: string
          routine_name?: string
          target_score?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "coach_homework_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "coach_bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_reviews: {
        Row: {
          body: string | null
          coach_id: string
          created_at: string
          id: string
          player_id: string
          rating: number
          updated_at: string
        }
        Insert: {
          body?: string | null
          coach_id: string
          created_at?: string
          id?: string
          player_id: string
          rating: number
          updated_at?: string
        }
        Update: {
          body?: string | null
          coach_id?: string
          created_at?: string
          id?: string
          player_id?: string
          rating?: number
          updated_at?: string
        }
        Relationships: []
      }
      coach_session_notes: {
        Row: {
          booking_id: string
          coach_id: string
          notes: string
          updated_at: string
        }
        Insert: {
          booking_id: string
          coach_id: string
          notes: string
          updated_at?: string
        }
        Update: {
          booking_id?: string
          coach_id?: string
          notes?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "coach_session_notes_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "coach_bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_session_recaps: {
        Row: {
          booking_id: string
          coach_id: string
          focus: string[]
          player_id: string | null
          summary: string | null
          updated_at: string
        }
        Insert: {
          booking_id: string
          coach_id: string
          focus?: string[]
          player_id?: string | null
          summary?: string | null
          updated_at?: string
        }
        Update: {
          booking_id?: string
          coach_id?: string
          focus?: string[]
          player_id?: string | null
          summary?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "coach_session_recaps_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "coach_bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_session_routines: {
        Row: {
          booking_id: string
          coach_id: string
          created_at: string
          id: string
          notes: string | null
          routine_id: string
          routine_name: string
          score: number | null
        }
        Insert: {
          booking_id: string
          coach_id: string
          created_at?: string
          id?: string
          notes?: string | null
          routine_id: string
          routine_name: string
          score?: number | null
        }
        Update: {
          booking_id?: string
          coach_id?: string
          created_at?: string
          id?: string
          notes?: string | null
          routine_id?: string
          routine_name?: string
          score?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "coach_session_routines_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "coach_bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_members: {
        Row: {
          conversation_id: string
          created_at: string
          last_read_at: string | null
          muted: boolean
          status: string
          user_id: string
        }
        Insert: {
          conversation_id: string
          created_at?: string
          last_read_at?: string | null
          muted?: boolean
          status?: string
          user_id: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          last_read_at?: string | null
          muted?: boolean
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_members_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          created_at: string
          group_id: string | null
          id: string
          kind: string
          last_message_at: string | null
          last_message_preview: string | null
          last_sender: string | null
          pair_high: string | null
          pair_low: string | null
        }
        Insert: {
          created_at?: string
          group_id?: string | null
          id?: string
          kind: string
          last_message_at?: string | null
          last_message_preview?: string | null
          last_sender?: string | null
          pair_high?: string | null
          pair_low?: string | null
        }
        Update: {
          created_at?: string
          group_id?: string | null
          id?: string
          kind?: string
          last_message_at?: string | null
          last_message_preview?: string | null
          last_sender?: string | null
          pair_high?: string | null
          pair_low?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conversations_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: true
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_routines: {
        Row: {
          balls: Json
          created_at: string
          description: string | null
          id: string
          max_score: number | null
          name: string
          shared_id: string | null
          source_shared_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          balls?: Json
          created_at?: string
          description?: string | null
          id?: string
          max_score?: number | null
          name: string
          shared_id?: string | null
          source_shared_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          balls?: Json
          created_at?: string
          description?: string | null
          id?: string
          max_score?: number | null
          name?: string
          shared_id?: string | null
          source_shared_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "custom_routines_shared_id_fkey"
            columns: ["shared_id"]
            isOneToOne: false
            referencedRelation: "shared_routines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custom_routines_source_shared_id_fkey"
            columns: ["source_shared_id"]
            isOneToOne: false
            referencedRelation: "shared_routines"
            referencedColumns: ["id"]
          },
        ]
      }
      friendships: {
        Row: {
          addressee: string
          created_at: string
          id: string
          requester: string
          responded_at: string | null
          status: string
        }
        Insert: {
          addressee: string
          created_at?: string
          id?: string
          requester?: string
          responded_at?: string | null
          status?: string
        }
        Update: {
          addressee?: string
          created_at?: string
          id?: string
          requester?: string
          responded_at?: string | null
          status?: string
        }
        Relationships: []
      }
      group_invites: {
        Row: {
          created_at: string
          group_id: string
          invited_by: string
          user_id: string
        }
        Insert: {
          created_at?: string
          group_id: string
          invited_by: string
          user_id: string
        }
        Update: {
          created_at?: string
          group_id?: string
          invited_by?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_invites_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      group_members: {
        Row: {
          group_id: string
          joined_at: string
          role: string
          user_id: string
        }
        Insert: {
          group_id: string
          joined_at?: string
          role?: string
          user_id: string
        }
        Update: {
          group_id?: string
          joined_at?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      group_routines: {
        Row: {
          added_by: string
          created_at: string
          group_id: string
          name: string
          routine_key: string
        }
        Insert: {
          added_by?: string
          created_at?: string
          group_id: string
          name: string
          routine_key: string
        }
        Update: {
          added_by?: string
          created_at?: string
          group_id?: string
          name?: string
          routine_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_routines_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      groups: {
        Row: {
          colour: string
          created_at: string
          description: string | null
          emoji: string
          hidden_at: string | null
          id: string
          member_count: number
          name: string
          owner: string
          updated_at: string
          visibility: string
          who_can_invite: string
          who_can_post: string
        }
        Insert: {
          colour?: string
          created_at?: string
          description?: string | null
          emoji?: string
          hidden_at?: string | null
          id?: string
          member_count?: number
          name: string
          owner?: string
          updated_at?: string
          visibility?: string
          who_can_invite?: string
          who_can_post?: string
        }
        Update: {
          colour?: string
          created_at?: string
          description?: string | null
          emoji?: string
          hidden_at?: string | null
          id?: string
          member_count?: number
          name?: string
          owner?: string
          updated_at?: string
          visibility?: string
          who_can_invite?: string
          who_can_post?: string
        }
        Relationships: []
      }
      launch_signups: {
        Row: {
          created_at: string
          email: string
          id: string
          platform: string | null
          source: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          platform?: string | null
          source?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          platform?: string | null
          source?: string | null
        }
        Relationships: []
      }
      live_scores: {
        Row: {
          at_table: string | null
          best_of: number | null
          current_break: number
          frame_number: number
          frames: Json
          frames_opponent: number
          frames_user: number
          high_break_opponent: number
          high_break_user: number
          match_id: string
          opponent_id: string | null
          opponent_name: string
          points_opponent: number
          points_user: number
          remaining: number | null
          started_at: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          at_table?: string | null
          best_of?: number | null
          current_break?: number
          frame_number?: number
          frames?: Json
          frames_opponent?: number
          frames_user?: number
          high_break_opponent?: number
          high_break_user?: number
          match_id: string
          opponent_id?: string | null
          opponent_name: string
          points_opponent?: number
          points_user?: number
          remaining?: number | null
          started_at?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          at_table?: string | null
          best_of?: number | null
          current_break?: number
          frame_number?: number
          frames?: Json
          frames_opponent?: number
          frames_user?: number
          high_break_opponent?: number
          high_break_user?: number
          match_id?: string
          opponent_id?: string | null
          opponent_name?: string
          points_opponent?: number
          points_user?: number
          remaining?: number | null
          started_at?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_scores_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: true
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      match_frames: {
        Row: {
          abandoned: boolean
          breaks: Json
          created_at: string
          events: Json
          frame_number: number
          highest_break_opponent: number
          highest_break_user: number
          id: string
          match_id: string
          opponent_score: number
          updated_at: string
          user_id: string
          user_score: number
          winner: string
        }
        Insert: {
          abandoned?: boolean
          breaks?: Json
          created_at?: string
          events?: Json
          frame_number: number
          highest_break_opponent?: number
          highest_break_user?: number
          id?: string
          match_id: string
          opponent_score: number
          updated_at?: string
          user_id: string
          user_score: number
          winner: string
        }
        Update: {
          abandoned?: boolean
          breaks?: Json
          created_at?: string
          events?: Json
          frame_number?: number
          highest_break_opponent?: number
          highest_break_user?: number
          id?: string
          match_id?: string
          opponent_score?: number
          updated_at?: string
          user_id?: string
          user_score?: number
          winner?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_frames_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      matches: {
        Row: {
          created_at: string
          date: string
          format: string
          frames_played: number
          highest_break: number | null
          id: string
          location: string | null
          match_type: string
          notes: string | null
          opponent_id: string | null
          opponent_name: string
          opponent_score: number
          opponent_status: string | null
          recording_mode: string | null
          result: string
          target_frames: number | null
          updated_at: string
          user_id: string
          user_score: number
        }
        Insert: {
          created_at?: string
          date: string
          format: string
          frames_played: number
          highest_break?: number | null
          id?: string
          location?: string | null
          match_type: string
          notes?: string | null
          opponent_id?: string | null
          opponent_name: string
          opponent_score: number
          opponent_status?: string | null
          recording_mode?: string | null
          result: string
          target_frames?: number | null
          updated_at?: string
          user_id: string
          user_score: number
        }
        Update: {
          created_at?: string
          date?: string
          format?: string
          frames_played?: number
          highest_break?: number | null
          id?: string
          location?: string | null
          match_type?: string
          notes?: string | null
          opponent_id?: string | null
          opponent_name?: string
          opponent_score?: number
          opponent_status?: string | null
          recording_mode?: string | null
          result?: string
          target_frames?: number | null
          updated_at?: string
          user_id?: string
          user_score?: number
        }
        Relationships: []
      }
      messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          hidden_at: string | null
          id: string
          kind: string
          payload: Json | null
          sender: string
        }
        Insert: {
          body: string
          conversation_id: string
          created_at?: string
          hidden_at?: string | null
          id?: string
          kind?: string
          payload?: Json | null
          sender?: string
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          hidden_at?: string | null
          id?: string
          kind?: string
          payload?: Json | null
          sender?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      practice_plans: {
        Row: {
          plan: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          plan?: Json
          updated_at?: string
          user_id?: string
        }
        Update: {
          plan?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      pro_tour_event_extras: {
        Row: {
          data: Json
          event_id: number
          kind: string
          updated_at: string
        }
        Insert: {
          data: Json
          event_id: number
          kind: string
          updated_at?: string
        }
        Update: {
          data?: Json
          event_id?: number
          kind?: string
          updated_at?: string
        }
        Relationships: []
      }
      pro_tour_events: {
        Row: {
          end_date: string | null
          id: number
          name: string | null
          raw: Json
          season: number | null
          start_date: string | null
          tour: string | null
          updated_at: string
        }
        Insert: {
          end_date?: string | null
          id: number
          name?: string | null
          raw: Json
          season?: number | null
          start_date?: string | null
          tour?: string | null
          updated_at?: string
        }
        Update: {
          end_date?: string | null
          id?: number
          name?: string | null
          raw?: Json
          season?: number | null
          start_date?: string | null
          tour?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      pro_tour_fetch_log: {
        Row: {
          fetched_at: string
          kind: string
          rows: number
          target: number
        }
        Insert: {
          fetched_at?: string
          kind: string
          rows?: number
          target: number
        }
        Update: {
          fetched_at?: string
          kind?: string
          rows?: number
          target?: number
        }
        Relationships: []
      }
      pro_tour_follows: {
        Row: {
          created_at: string
          player_id: number
          user_id: string
        }
        Insert: {
          created_at?: string
          player_id: number
          user_id: string
        }
        Update: {
          created_at?: string
          player_id?: number
          user_id?: string
        }
        Relationships: []
      }
      pro_tour_h2h: {
        Row: {
          matches: Json
          player_a: number
          player_b: number
          updated_at: string
        }
        Insert: {
          matches: Json
          player_a: number
          player_b: number
          updated_at?: string
        }
        Update: {
          matches?: Json
          player_a?: number
          player_b?: number
          updated_at?: string
        }
        Relationships: []
      }
      pro_tour_matches: {
        Row: {
          details_url: string | null
          event_id: number
          id: number
          live_url: string | null
          note: string | null
          number: number
          on_break: boolean
          player1_id: number | null
          player2_id: number | null
          raw: Json
          round: number
          scheduled_at: string | null
          score1: number
          score2: number
          table_no: number | null
          unfinished: boolean
          updated_at: string
          winner_id: number | null
        }
        Insert: {
          details_url?: string | null
          event_id: number
          id: number
          live_url?: string | null
          note?: string | null
          number: number
          on_break?: boolean
          player1_id?: number | null
          player2_id?: number | null
          raw: Json
          round: number
          scheduled_at?: string | null
          score1?: number
          score2?: number
          table_no?: number | null
          unfinished?: boolean
          updated_at?: string
          winner_id?: number | null
        }
        Update: {
          details_url?: string | null
          event_id?: number
          id?: number
          live_url?: string | null
          note?: string | null
          number?: number
          on_break?: boolean
          player1_id?: number | null
          player2_id?: number | null
          raw?: Json
          round?: number
          scheduled_at?: string | null
          score1?: number
          score2?: number
          table_no?: number | null
          unfinished?: boolean
          updated_at?: string
          winner_id?: number | null
        }
        Relationships: []
      }
      pro_tour_notifications: {
        Row: {
          kind: string
          match_id: number
          sent_at: string
        }
        Insert: {
          kind: string
          match_id: number
          sent_at?: string
        }
        Update: {
          kind?: string
          match_id?: number
          sent_at?: string
        }
        Relationships: []
      }
      pro_tour_player_photos: {
        Row: {
          checked_at: string
          credit: string | null
          license: string | null
          player_id: number
          source_url: string | null
          url: string | null
        }
        Insert: {
          checked_at?: string
          credit?: string | null
          license?: string | null
          player_id: number
          source_url?: string | null
          url?: string | null
        }
        Update: {
          checked_at?: string
          credit?: string | null
          license?: string | null
          player_id?: number
          source_url?: string | null
          url?: string | null
        }
        Relationships: []
      }
      pro_tour_players: {
        Row: {
          display_name: string
          id: number
          raw: Json
          updated_at: string
        }
        Insert: {
          display_name: string
          id: number
          raw: Json
          updated_at?: string
        }
        Update: {
          display_name?: string
          id?: number
          raw?: Json
          updated_at?: string
        }
        Relationships: []
      }
      pro_tour_poll_state: {
        Row: {
          kind: string
          last_error: string | null
          last_fetched_at: string | null
          last_value: Json | null
        }
        Insert: {
          kind: string
          last_error?: string | null
          last_fetched_at?: string | null
          last_value?: Json | null
        }
        Update: {
          kind?: string
          last_error?: string | null
          last_fetched_at?: string | null
          last_value?: Json | null
        }
        Relationships: []
      }
      pro_tour_rankings: {
        Row: {
          ranking_type: string
          rows: Json
          season: number
          updated_at: string
        }
        Insert: {
          ranking_type: string
          rows: Json
          season: number
          updated_at?: string
        }
        Update: {
          ranking_type?: string
          rows?: Json
          season?: number
          updated_at?: string
        }
        Relationships: []
      }
      pro_tour_rounds: {
        Row: {
          event_id: number
          name: string | null
          raw: Json
          round: number
          updated_at: string
        }
        Insert: {
          event_id: number
          name?: string | null
          raw: Json
          round: number
          updated_at?: string
        }
        Update: {
          event_id?: number
          name?: string | null
          raw?: Json
          round?: number
          updated_at?: string
        }
        Relationships: []
      }
      profile_stats: {
        Row: {
          stats: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          stats?: Json
          updated_at?: string
          user_id?: string
        }
        Update: {
          stats?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_preset: string | null
          avatar_url: string | null
          best_break: number | null
          bio: string | null
          centuries: number | null
          coach_experience: string | null
          coach_lat: number | null
          coach_lng: number | null
          coach_listed: boolean
          coach_location: string | null
          coach_qualifications: string[]
          country_code: string | null
          created_at: string
          cue_preference: string | null
          discoverable: boolean
          display_name: string | null
          handle: string | null
          hidden_at: string | null
          id: string
          is_coach: boolean
          joined_at: string | null
          leaderboards: boolean
          level: number
          matches_won: number | null
          message_privacy: string
          progress_updated_at: string | null
          share_activity: boolean
          skill_level: string | null
          stats_privacy: string
          subscription_tier: string
          updated_at: string
          username: string | null
          wpbsa_accredited: boolean
          xp: number
        }
        Insert: {
          avatar_preset?: string | null
          avatar_url?: string | null
          best_break?: number | null
          bio?: string | null
          centuries?: number | null
          coach_experience?: string | null
          coach_lat?: number | null
          coach_lng?: number | null
          coach_listed?: boolean
          coach_location?: string | null
          coach_qualifications?: string[]
          country_code?: string | null
          created_at?: string
          cue_preference?: string | null
          discoverable?: boolean
          display_name?: string | null
          handle?: string | null
          hidden_at?: string | null
          id: string
          is_coach?: boolean
          joined_at?: string | null
          leaderboards?: boolean
          level?: number
          matches_won?: number | null
          message_privacy?: string
          progress_updated_at?: string | null
          share_activity?: boolean
          skill_level?: string | null
          stats_privacy?: string
          subscription_tier?: string
          updated_at?: string
          username?: string | null
          wpbsa_accredited?: boolean
          xp?: number
        }
        Update: {
          avatar_preset?: string | null
          avatar_url?: string | null
          best_break?: number | null
          bio?: string | null
          centuries?: number | null
          coach_experience?: string | null
          coach_lat?: number | null
          coach_lng?: number | null
          coach_listed?: boolean
          coach_location?: string | null
          coach_qualifications?: string[]
          country_code?: string | null
          created_at?: string
          cue_preference?: string | null
          discoverable?: boolean
          display_name?: string | null
          handle?: string | null
          hidden_at?: string | null
          id?: string
          is_coach?: boolean
          joined_at?: string | null
          leaderboards?: boolean
          level?: number
          matches_won?: number | null
          message_privacy?: string
          progress_updated_at?: string | null
          share_activity?: boolean
          skill_level?: string | null
          stats_privacy?: string
          subscription_tier?: string
          updated_at?: string
          username?: string | null
          wpbsa_accredited?: boolean
          xp?: number
        }
        Relationships: []
      }
      push_tokens: {
        Row: {
          platform: string | null
          token: string
          updated_at: string
          user_id: string
        }
        Insert: {
          platform?: string | null
          token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          platform?: string | null
          token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      record_snooker_uses: {
        Row: {
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          details: string | null
          id: string
          reason: string
          reported_user: string | null
          reporter: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          target_id: string
          target_type: string
        }
        Insert: {
          created_at?: string
          details?: string | null
          id?: string
          reason: string
          reported_user?: string | null
          reporter?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          target_id: string
          target_type: string
        }
        Update: {
          created_at?: string
          details?: string | null
          id?: string
          reason?: string
          reported_user?: string | null
          reporter?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          target_id?: string
          target_type?: string
        }
        Relationships: []
      }
      routine_bests: {
        Row: {
          best: number
          best_raw: string
          kind: string
          routine_key: string
          scores: number
          updated_at: string
          user_id: string
        }
        Insert: {
          best: number
          best_raw: string
          kind: string
          routine_key: string
          scores?: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          best?: number
          best_raw?: string
          kind?: string
          routine_key?: string
          scores?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      routine_likes: {
        Row: {
          created_at: string
          routine_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          routine_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          routine_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "routine_likes_routine_id_fkey"
            columns: ["routine_id"]
            isOneToOne: false
            referencedRelation: "shared_routines"
            referencedColumns: ["id"]
          },
        ]
      }
      routine_saves: {
        Row: {
          created_at: string
          routine_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          routine_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          routine_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "routine_saves_routine_id_fkey"
            columns: ["routine_id"]
            isOneToOne: false
            referencedRelation: "shared_routines"
            referencedColumns: ["id"]
          },
        ]
      }
      routine_score_entries: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          recorded_at: string
          routine_id: string
          routine_name: string
          score: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          recorded_at?: string
          routine_id: string
          routine_name: string
          score: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          recorded_at?: string
          routine_id?: string
          routine_name?: string
          score?: string
          user_id?: string
        }
        Relationships: []
      }
      scan_positions: {
        Row: {
          balls: Json
          frame_number: number
          match_id: string
          recorded_at: string
          user_id: string
        }
        Insert: {
          balls?: Json
          frame_number: number
          match_id: string
          recorded_at?: string
          user_id?: string
        }
        Update: {
          balls?: Json
          frame_number?: number
          match_id?: string
          recorded_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "scan_positions_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      session_log_results: {
        Row: {
          created_at: string
          id: string
          log_id: string
          notes: string | null
          routine_id: string
          score: string
        }
        Insert: {
          created_at?: string
          id?: string
          log_id: string
          notes?: string | null
          routine_id: string
          score: string
        }
        Update: {
          created_at?: string
          id?: string
          log_id?: string
          notes?: string | null
          routine_id?: string
          score?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_log_results_log_id_fkey"
            columns: ["log_id"]
            isOneToOne: false
            referencedRelation: "session_logs"
            referencedColumns: ["id"]
          },
        ]
      }
      session_logs: {
        Row: {
          created_at: string
          date: string
          id: string
          recorded_at: string
          template_id: string | null
          template_name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          date: string
          id?: string
          recorded_at?: string
          template_id?: string | null
          template_name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          recorded_at?: string
          template_id?: string | null
          template_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      session_templates: {
        Row: {
          created_at: string
          id: string
          name: string
          notes: string | null
          routine_ids: string[]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          routine_ids?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          routine_ids?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      shared_routines: {
        Row: {
          balls: Json
          created_at: string
          description: string | null
          hidden_at: string | null
          id: string
          likes_count: number
          max_score: number | null
          name: string
          owner: string
          saves_count: number
          updated_at: string
          visibility: string
        }
        Insert: {
          balls?: Json
          created_at?: string
          description?: string | null
          hidden_at?: string | null
          id?: string
          likes_count?: number
          max_score?: number | null
          name: string
          owner?: string
          saves_count?: number
          updated_at?: string
          visibility?: string
        }
        Update: {
          balls?: Json
          created_at?: string
          description?: string | null
          hidden_at?: string | null
          id?: string
          likes_count?: number
          max_score?: number | null
          name?: string
          owner?: string
          saves_count?: number
          updated_at?: string
          visibility?: string
        }
        Relationships: []
      }
      tournament_fixture_frames: {
        Row: {
          created_at: string
          fixture_id: string
          frame_number: number
          id: string
          score_a: number
          score_b: number
          winner: string
        }
        Insert: {
          created_at?: string
          fixture_id: string
          frame_number: number
          id?: string
          score_a: number
          score_b: number
          winner: string
        }
        Update: {
          created_at?: string
          fixture_id?: string
          frame_number?: number
          id?: string
          score_a?: number
          score_b?: number
          winner?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournament_fixture_frames_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "tournament_fixtures"
            referencedColumns: ["id"]
          },
        ]
      }
      tournament_fixtures: {
        Row: {
          best_of_frames: number
          fixture_index: number
          high_break_a: number | null
          high_break_b: number | null
          id: string
          participant_a: string
          participant_b: string
          round_number: number
          score_a: number | null
          score_b: number | null
          status: string
          tournament_id: string
          winner: string | null
        }
        Insert: {
          best_of_frames: number
          fixture_index: number
          high_break_a?: number | null
          high_break_b?: number | null
          id?: string
          participant_a: string
          participant_b: string
          round_number: number
          score_a?: number | null
          score_b?: number | null
          status?: string
          tournament_id: string
          winner?: string | null
        }
        Update: {
          best_of_frames?: number
          fixture_index?: number
          high_break_a?: number | null
          high_break_b?: number | null
          id?: string
          participant_a?: string
          participant_b?: string
          round_number?: number
          score_a?: number | null
          score_b?: number | null
          status?: string
          tournament_id?: string
          winner?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tournament_fixtures_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      tournaments: {
        Row: {
          best_of_frames: number
          created_at: string
          days_between: number | null
          entry_mode: string
          id: string
          match_length: string
          member_ids: string[]
          name: string
          notes: string | null
          pairing_mode: string
          participant_ids: Json
          participants: string[]
          points_draw: number | null
          points_frame: number | null
          points_loss: number | null
          points_win: number | null
          previous_champion: string | null
          scoring: string
          season: string | null
          start_date: string | null
          status: string
          tournament_type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          best_of_frames: number
          created_at?: string
          days_between?: number | null
          entry_mode: string
          id?: string
          match_length?: string
          member_ids?: string[]
          name: string
          notes?: string | null
          pairing_mode: string
          participant_ids?: Json
          participants?: string[]
          points_draw?: number | null
          points_frame?: number | null
          points_loss?: number | null
          points_win?: number | null
          previous_champion?: string | null
          scoring?: string
          season?: string | null
          start_date?: string | null
          status?: string
          tournament_type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          best_of_frames?: number
          created_at?: string
          days_between?: number | null
          entry_mode?: string
          id?: string
          match_length?: string
          member_ids?: string[]
          name?: string
          notes?: string | null
          pairing_mode?: string
          participant_ids?: Json
          participants?: string[]
          points_draw?: number | null
          points_frame?: number | null
          points_loss?: number | null
          points_win?: number | null
          previous_champion?: string | null
          scoring?: string
          season?: string | null
          start_date?: string | null
          status?: string
          tournament_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_achievements: {
        Row: {
          achievement_id: string
          unlocked_at: string
          user_id: string
        }
        Insert: {
          achievement_id: string
          unlocked_at?: string
          user_id?: string
        }
        Update: {
          achievement_id?: string
          unlocked_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_delete_player: { Args: { target: string }; Returns: undefined }
      admin_guard_target: { Args: { target: string }; Returns: undefined }
      admin_launch_signups: {
        Args: never
        Returns: {
          created_at: string
          email: string
          platform: string
          source: string
        }[]
      }
      admin_overview: { Args: never; Returns: Json }
      admin_player: { Args: { target: string }; Returns: Json }
      admin_players: {
        Args: {
          account?: string
          activity?: string
          kind?: string
          lim?: number
          plan?: string
          search?: string
          skip?: number
          sort?: string
        }
        Returns: {
          confirmed: boolean
          display_name: string
          email: string
          handle: string
          hidden: boolean
          id: string
          is_coach: boolean
          joined: string
          last_seen: string
          subscription_tier: string
          total: number
        }[]
      }
      admin_remove_coach: { Args: { target: string }; Returns: undefined }
      admin_reset_player: { Args: { target: string }; Returns: undefined }
      admin_set_hidden: {
        Args: { hide: boolean; target: string }
        Returns: undefined
      }
      admin_sign_out: { Args: { target: string }; Returns: number }
      answer_request: {
        Args: { accept: boolean; conversation: string }
        Returns: undefined
      }
      are_friends: { Args: { a: string; b: string }; Returns: boolean }
      can_post_conversation: {
        Args: { c: string; u: string }
        Returns: boolean
      }
      can_read_conversation: {
        Args: { c: string; u: string }
        Returns: boolean
      }
      coach_homework_progress: {
        Args: { p_player: string }
        Returns: {
          attempts: number
          best: number
          homework_id: string
          last_at: string
          this_week: number
        }[]
      }
      contains_blocked_word: { Args: { input: string }; Returns: boolean }
      create_group: {
        Args: {
          group_colour: string
          group_description: string
          group_emoji: string
          group_name: string
          group_visibility: string
          inviting: string
          posting: string
        }
        Returns: string
      }
      enforce_subscription_limit: {
        Args: { p_created_at: string; p_entity: string; p_user_id: string }
        Returns: undefined
      }
      get_subscription_anchor: {
        Args: { p_now: string; p_user_id: string }
        Returns: string
      }
      get_subscription_tier: { Args: { p_user_id: string }; Returns: string }
      group_role: { Args: { g: string; u: string }; Returns: string }
      inbox: {
        Args: never
        Returns: {
          conversation_id: string
          group_id: string
          kind: string
          last_message_at: string
          last_message_preview: string
          last_sender: string
          muted: boolean
          other_user: string
          status: string
          unread: number
        }[]
      }
      invite_to_group: {
        Args: { player: string; target: string }
        Returns: undefined
      }
      is_admin: { Args: never; Returns: boolean }
      is_blocked: { Args: { a: string; b: string }; Returns: boolean }
      is_coach_group_member: {
        Args: { target_group_id: string }
        Returns: boolean
      }
      is_coach_group_owner: {
        Args: { target_group_id: string }
        Returns: boolean
      }
      join_group: { Args: { target: string }; Returns: undefined }
      join_launch_list: {
        Args: { p_email: string; p_platform?: string; p_source?: string }
        Returns: string
      }
      mark_read: { Args: { conversation: string }; Returns: undefined }
      poll_pro_tour_token_ok: { Args: { token: string }; Returns: boolean }
      push_match_finished: {
        Args: { m: Database["public"]["Tables"]["matches"]["Row"] }
        Returns: boolean
      }
      push_name: { Args: { person: string }; Returns: string }
      push_to: {
        Args: { body: string; data?: Json; recipient: string; title: string }
        Returns: undefined
      }
      push_when: { Args: { at: string }; Returns: string }
      qualifications_length_ok: { Args: { tags: string[] }; Returns: boolean }
      respond_to_match: {
        Args: { answer: string; target: string }
        Returns: undefined
      }
      set_group_role: {
        Args: { new_role: string; player: string; target: string }
        Returns: undefined
      }
      shares_group: { Args: { a: string; b: string }; Returns: boolean }
      start_direct: { Args: { other: string }; Returns: string }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
