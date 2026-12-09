// Matches supabase/migrations/20261209140518_create_monitoring_regions.sql.
// Regenerate from Supabase when the database schema changes.
export type Database = {
  public: {
    Tables: {
      monitoring_regions: {
        Row: { id: string; name: string; country: string; asset_focus: string; created_at: string };
        Insert: { id: string; name: string; country: string; asset_focus: string; created_at?: string };
        Update: { id?: string; name?: string; country?: string; asset_focus?: string; created_at?: string };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
