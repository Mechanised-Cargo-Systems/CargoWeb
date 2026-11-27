/**
 * Supabase database types. Hand-authored until we wire up `supabase gen types
 * typescript` — the shape here mirrors the SQL in /supabase/migrations/*.sql.
 *
 * To regenerate from the live database once the Supabase CLI is linked:
 *   npx supabase gen types typescript --linked > src/lib/supabase/types.ts
 *
 * Key gotchas Supabase v2 requires to make the generics flow:
 *   - `__InternalSupabase` on the root with `PostgrestVersion`
 *   - every table carries `Relationships: []` (or a real array of FK refs)
 *   - `CompositeTypes` and `Views` fields even when empty
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type RequestStatus =
  | "draft"
  | "submitted"
  | "in_review"
  | "quoted"
  | "confirmed"
  | "in_transit"
  | "completed"
  | "archived";

export type ProfileRole = "member" | "admin";

type TableDefaults = { Relationships: [] };

export interface Database {
  __InternalSupabase: { PostgrestVersion: "12" };
  public: {
    Tables: {
      profiles: TableDefaults & {
        Row: {
          id: string;
          display_name: string | null;
          phone: string | null;
          company: string | null;
          role: ProfileRole;
          terms_accepted_at: string | null;
          dashboard_prefs: Json | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string | null;
          phone?: string | null;
          company?: string | null;
          role?: ProfileRole;
          terms_accepted_at?: string | null;
          dashboard_prefs?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string | null;
          phone?: string | null;
          company?: string | null;
          role?: ProfileRole;
          terms_accepted_at?: string | null;
          dashboard_prefs?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      organizations: TableDefaults & {
        Row: { id: string; name: string; created_by: string; created_at: string };
        Insert: { id?: string; name: string; created_by: string; created_at?: string };
        Update: { id?: string; name?: string; created_by?: string; created_at?: string };
      };
      organization_members: TableDefaults & {
        Row: { organization_id: string; user_id: string; role: "owner" | "admin" | "member"; created_at: string };
        Insert: { organization_id: string; user_id: string; role?: "owner" | "admin" | "member"; created_at?: string };
        Update: { organization_id?: string; user_id?: string; role?: "owner" | "admin" | "member"; created_at?: string };
      };
      requests: TableDefaults & {
        Row: {
          id: string;
          organization_id: string | null;
          created_by: string;
          status: RequestStatus;
          title: string;
          direction: "import" | "export" | null;
          mode: "sea" | "air" | "road" | null;
          origin: string | null;
          destination: string | null;
          incoterm: string | null;
          cargo_summary: string | null;
          cargo_value_usd: number | null;
          assigned_to: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id?: string | null;
          created_by: string;
          status?: RequestStatus;
          title: string;
          direction?: "import" | "export" | null;
          mode?: "sea" | "air" | "road" | null;
          origin?: string | null;
          destination?: string | null;
          incoterm?: string | null;
          cargo_summary?: string | null;
          cargo_value_usd?: number | null;
          assigned_to?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string | null;
          created_by?: string;
          status?: RequestStatus;
          title?: string;
          direction?: "import" | "export" | null;
          mode?: "sea" | "air" | "road" | null;
          origin?: string | null;
          destination?: string | null;
          incoterm?: string | null;
          cargo_summary?: string | null;
          cargo_value_usd?: number | null;
          assigned_to?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      documents: TableDefaults & {
        Row: {
          id: string;
          request_id: string;
          filename: string;
          mime_type: string;
          size_bytes: number;
          storage_path: string;
          uploaded_by: string;
          uploaded_at: string;
        };
        Insert: {
          id?: string;
          request_id: string;
          filename: string;
          mime_type: string;
          size_bytes: number;
          storage_path: string;
          uploaded_by: string;
          uploaded_at?: string;
        };
        Update: {
          id?: string;
          request_id?: string;
          filename?: string;
          mime_type?: string;
          size_bytes?: number;
          storage_path?: string;
          uploaded_by?: string;
          uploaded_at?: string;
        };
      };
      messages: TableDefaults & {
        Row: {
          id: string;
          request_id: string;
          author_id: string;
          body_html: string;
          parent_id: string | null;
          is_internal: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          request_id: string;
          author_id: string;
          body_html: string;
          parent_id?: string | null;
          is_internal?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          request_id?: string;
          author_id?: string;
          body_html?: string;
          parent_id?: string | null;
          is_internal?: boolean;
          created_at?: string;
        };
      };
      notifications: TableDefaults & {
        Row: {
          id: string;
          user_id: string;
          kind: string;
          request_id: string | null;
          title: string;
          body: string | null;
          payload: Json | null;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          kind: string;
          request_id?: string | null;
          title: string;
          body?: string | null;
          payload?: Json | null;
          read_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          kind?: string;
          request_id?: string | null;
          title?: string;
          body?: string | null;
          payload?: Json | null;
          read_at?: string | null;
          created_at?: string;
        };
      };
      advisories: TableDefaults & {
        Row: {
          id: string;
          slug: string;
          title: string;
          summary: string;
          body_html: string;
          tag: string | null;
          published: boolean;
          published_at: string | null;
          author_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          title: string;
          summary: string;
          body_html: string;
          tag?: string | null;
          published?: boolean;
          published_at?: string | null;
          author_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          title?: string;
          summary?: string;
          body_html?: string;
          tag?: string | null;
          published?: boolean;
          published_at?: string | null;
          author_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      consent_log: TableDefaults & {
        Row: {
          id: string;
          user_id: string | null;
          session_hash: string | null;
          policy_version: number;
          choices: Json;
          event: "grant" | "update" | "withdraw";
          user_agent_hash: string | null;
          ip_hash: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          session_hash?: string | null;
          policy_version: number;
          choices: Json;
          event: "grant" | "update" | "withdraw";
          user_agent_hash?: string | null;
          ip_hash?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          session_hash?: string | null;
          policy_version?: number;
          choices?: Json;
          event?: "grant" | "update" | "withdraw";
          user_agent_hash?: string | null;
          ip_hash?: string | null;
          created_at?: string;
        };
      };
      audit_log: TableDefaults & {
        Row: {
          id: number;
          actor_id: string | null;
          action: string;
          target_type: string;
          target_id: string;
          metadata: Json | null;
          created_at: string;
        };
        Insert: {
          id?: number;
          actor_id?: string | null;
          action: string;
          target_type: string;
          target_id: string;
          metadata?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: number;
          actor_id?: string | null;
          action?: string;
          target_type?: string;
          target_id?: string;
          metadata?: Json | null;
          created_at?: string;
        };
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: { Args: Record<string, never>; Returns: boolean };
      is_request_member: { Args: { request_id: string }; Returns: boolean };
      write_audit: {
        Args: { action: string; target_type: string; target_id: string; metadata?: Json };
        Returns: undefined;
      };
    };
    Enums: {
      request_status: RequestStatus;
      profile_role: ProfileRole;
    };
    CompositeTypes: Record<string, never>;
  };
}
