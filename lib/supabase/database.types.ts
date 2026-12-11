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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      displacement_observations: {
        Row: {
          cell_id: string
          dataset_id: string
          displacement_mm: number | null
          observed_on: string
        }
        ComputedFields: never
        Insert: {
          cell_id: string
          dataset_id: string
          displacement_mm?: number | null
          observed_on: string
        }
        Update: {
          cell_id?: string
          dataset_id?: string
          displacement_mm?: number | null
          observed_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "displacement_observations_dataset_id_cell_id_fkey"
            columns: ["dataset_id", "cell_id"]
            isOneToOne: false
            referencedRelation: "measurement_cells"
            referencedColumns: ["dataset_id", "cell_id"]
          },
        ]
      }
      investigations: {
        Row: {
          analyst_note: string
          cell_id: string
          closure_note: string
          created_at: string
          cutoff: string
          dataset_id: string
          evidence: NonNullable<Json>
          id: string
          next_action: string
          owner_id: string
          question: string
          revision: number
          status: string
          title: string
          updated_at: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          analyst_note?: string
          cell_id: string
          closure_note?: string
          created_at?: string
          cutoff: string
          dataset_id: string
          evidence: NonNullable<Json>
          id?: string
          next_action?: string
          owner_id?: string
          question: string
          revision?: number
          status?: string
          title: string
          updated_at?: string
          window_start: string
        }
        Update: {
          analyst_note?: string
          cell_id?: string
          closure_note?: string
          created_at?: string
          cutoff?: string
          dataset_id?: string
          evidence?: NonNullable<Json>
          id?: string
          next_action?: string
          owner_id?: string
          question?: string
          revision?: number
          status?: string
          title?: string
          updated_at?: string
          window_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "investigations_dataset_id_cell_id_fkey"
            columns: ["dataset_id", "cell_id"]
            isOneToOne: false
            referencedRelation: "measurement_cells"
            referencedColumns: ["dataset_id", "cell_id"]
          },
        ]
      }
      measurement_cells: {
        Row: {
          cell_id: string
          dataset_id: string
          east: number
          mask_passed: boolean
          north: number
          quality: NonNullable<Json>
          source_col: number
          source_row: number
          south: number
          west: number
        }
        ComputedFields: never
        Insert: {
          cell_id: string
          dataset_id: string
          east: number
          mask_passed: boolean
          north: number
          quality: NonNullable<Json>
          source_col: number
          source_row: number
          south: number
          west: number
        }
        Update: {
          cell_id?: string
          dataset_id?: string
          east?: number
          mask_passed?: boolean
          north?: number
          quality?: NonNullable<Json>
          source_col?: number
          source_row?: number
          south?: number
          west?: number
        }
        Relationships: [
          {
            foreignKeyName: "measurement_cells_dataset_id_fkey"
            columns: ["dataset_id"]
            isOneToOne: false
            referencedRelation: "observation_datasets"
            referencedColumns: ["id"]
          },
        ]
      }
      monitoring_regions: {
        Row: {
          asset_focus: string
          country: string
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          asset_focus: string
          country: string
          created_at?: string
          id: string
          name: string
        }
        Update: {
          asset_focus?: string
          country?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      observation_datasets: {
        Row: {
          cell_count: number
          content_sha256: string
          created_at: string
          epoch_count: number
          first_date: string
          id: string
          last_date: string
          manifest: NonNullable<Json>
          observation_count: number
          published_at: string | null
          region_id: string
          review: Json | null
          status: string
        }
        ComputedFields: never
        Insert: {
          cell_count: number
          content_sha256: string
          created_at?: string
          epoch_count: number
          first_date: string
          id: string
          last_date: string
          manifest: NonNullable<Json>
          observation_count: number
          published_at?: string | null
          region_id: string
          review?: Json | null
          status?: string
        }
        Update: {
          cell_count?: number
          content_sha256?: string
          created_at?: string
          epoch_count?: number
          first_date?: string
          id?: string
          last_date?: string
          manifest?: NonNullable<Json>
          observation_count?: number
          published_at?: string | null
          region_id?: string
          review?: Json | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "observation_datasets_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "monitoring_regions"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      publish_observation_dataset: {
        Args: { dataset_key: string; source_review: Json }
        Returns: string
      }
      stage_observation_dataset: { Args: { payload: Json }; Returns: string }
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
