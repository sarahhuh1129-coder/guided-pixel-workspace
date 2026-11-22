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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      ai_image_access_state: {
        Row: {
          blocked_at: string
          id: string
          message: string
          status: number
        }
        Insert: {
          blocked_at?: string
          id: string
          message: string
          status: number
        }
        Update: {
          blocked_at?: string
          id?: string
          message?: string
          status?: number
        }
        Relationships: []
      }
      image_daily_usage: {
        Row: {
          usage_day: string
          used: number
          user_id: string
        }
        Insert: {
          usage_day: string
          used?: number
          user_id: string
        }
        Update: {
          usage_day?: string
          used?: number
          user_id?: string
        }
        Relationships: []
      }
      image_generation_requests: {
        Row: {
          created_at: string
          kind: string
          request_id: string
          status: string
          usage_day: string
          user_id: string
        }
        Insert: {
          created_at?: string
          kind: string
          request_id: string
          status?: string
          usage_day: string
          user_id: string
        }
        Update: {
          created_at?: string
          kind?: string
          request_id?: string
          status?: string
          usage_day?: string
          user_id?: string
        }
        Relationships: []
      }
      supplier_availability: {
        Row: {
          booked_start_slots: number | null
          data_status: string | null
          db_saved_at: string
          eligible_project_type: string | null
          last_updated_utc: string | null
          notes: string | null
          open_start_slots: number | null
          record_source: string
          reservation_expiry_utc: string | null
          slot_id: string
          slot_status: string | null
          start_window_from: string | null
          start_window_to: string | null
          supplier_id: string
          taking_reservations: string | null
          timezone: string | null
          total_start_slots: number | null
        }
        Insert: {
          booked_start_slots?: number | null
          data_status?: string | null
          db_saved_at?: string
          eligible_project_type?: string | null
          last_updated_utc?: string | null
          notes?: string | null
          open_start_slots?: number | null
          record_source?: string
          reservation_expiry_utc?: string | null
          slot_id: string
          slot_status?: string | null
          start_window_from?: string | null
          start_window_to?: string | null
          supplier_id: string
          taking_reservations?: string | null
          timezone?: string | null
          total_start_slots?: number | null
        }
        Update: {
          booked_start_slots?: number | null
          data_status?: string | null
          db_saved_at?: string
          eligible_project_type?: string | null
          last_updated_utc?: string | null
          notes?: string | null
          open_start_slots?: number | null
          record_source?: string
          reservation_expiry_utc?: string | null
          slot_id?: string
          slot_status?: string | null
          start_window_from?: string | null
          start_window_to?: string | null
          supplier_id?: string
          taking_reservations?: string | null
          timezone?: string | null
          total_start_slots?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_availability_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["supplier_id"]
          },
        ]
      }
      supplier_capabilities: {
        Row: {
          capability_id: string
          colours: string | null
          construction_type: string | null
          data_status: string | null
          db_saved_at: string
          exclusions: string | null
          finish: string | null
          furniture_type: string | null
          last_updated_utc: string | null
          material: string | null
          max_depth_mm: number | null
          max_height_mm: number | null
          max_width_mm: number | null
          measurement_requirement: string | null
          min_depth_mm: number | null
          min_height_mm: number | null
          min_width_mm: number | null
          offer_status: string | null
          record_source: string
          supplier_id: string
          supported_features: string | null
          typical_production_max_days: number | null
          typical_production_min_days: number | null
        }
        Insert: {
          capability_id: string
          colours?: string | null
          construction_type?: string | null
          data_status?: string | null
          db_saved_at?: string
          exclusions?: string | null
          finish?: string | null
          furniture_type?: string | null
          last_updated_utc?: string | null
          material?: string | null
          max_depth_mm?: number | null
          max_height_mm?: number | null
          max_width_mm?: number | null
          measurement_requirement?: string | null
          min_depth_mm?: number | null
          min_height_mm?: number | null
          min_width_mm?: number | null
          offer_status?: string | null
          record_source?: string
          supplier_id: string
          supported_features?: string | null
          typical_production_max_days?: number | null
          typical_production_min_days?: number | null
        }
        Update: {
          capability_id?: string
          colours?: string | null
          construction_type?: string | null
          data_status?: string | null
          db_saved_at?: string
          exclusions?: string | null
          finish?: string | null
          furniture_type?: string | null
          last_updated_utc?: string | null
          material?: string | null
          max_depth_mm?: number | null
          max_height_mm?: number | null
          max_width_mm?: number | null
          measurement_requirement?: string | null
          min_depth_mm?: number | null
          min_height_mm?: number | null
          min_width_mm?: number | null
          offer_status?: string | null
          record_source?: string
          supplier_id?: string
          supported_features?: string | null
          typical_production_max_days?: number | null
          typical_production_min_days?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_capabilities_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["supplier_id"]
          },
        ]
      }
      supplier_commercial: {
        Row: {
          currency: string | null
          data_status: string | null
          db_saved_at: string
          delivery_fee_basis: string | null
          delivery_max_days: number | null
          delivery_min_days: number | null
          delivery_offered: string | null
          deposit_percent: number | null
          design_fee: number | null
          included_revision_rounds: number | null
          installation_offered: string | null
          last_updated_utc: string | null
          min_project_value: number | null
          pickup_available: string | null
          price_guidance_includes_vat: string | null
          record_source: string
          supplier_id: string
          terms_url: string | null
          vat_registered: string | null
          warranty_months: number | null
        }
        Insert: {
          currency?: string | null
          data_status?: string | null
          db_saved_at?: string
          delivery_fee_basis?: string | null
          delivery_max_days?: number | null
          delivery_min_days?: number | null
          delivery_offered?: string | null
          deposit_percent?: number | null
          design_fee?: number | null
          included_revision_rounds?: number | null
          installation_offered?: string | null
          last_updated_utc?: string | null
          min_project_value?: number | null
          pickup_available?: string | null
          price_guidance_includes_vat?: string | null
          record_source?: string
          supplier_id: string
          terms_url?: string | null
          vat_registered?: string | null
          warranty_months?: number | null
        }
        Update: {
          currency?: string | null
          data_status?: string | null
          db_saved_at?: string
          delivery_fee_basis?: string | null
          delivery_max_days?: number | null
          delivery_min_days?: number | null
          delivery_offered?: string | null
          deposit_percent?: number | null
          design_fee?: number | null
          included_revision_rounds?: number | null
          installation_offered?: string | null
          last_updated_utc?: string | null
          min_project_value?: number | null
          pickup_available?: string | null
          price_guidance_includes_vat?: string | null
          record_source?: string
          supplier_id?: string
          terms_url?: string | null
          vat_registered?: string | null
          warranty_months?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_commercial_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: true
            referencedRelation: "suppliers"
            referencedColumns: ["supplier_id"]
          },
        ]
      }
      supplier_contacts: {
        Row: {
          contact_email: string | null
          contact_name: string | null
          db_saved_at: string
          record_source: string
          supplier_id: string
        }
        Insert: {
          contact_email?: string | null
          contact_name?: string | null
          db_saved_at?: string
          record_source?: string
          supplier_id: string
        }
        Update: {
          contact_email?: string | null
          contact_name?: string | null
          db_saved_at?: string
          record_source?: string
          supplier_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_contacts_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: true
            referencedRelation: "suppliers"
            referencedColumns: ["supplier_id"]
          },
        ]
      }
      supplier_materials: {
        Row: {
          availability: string | null
          data_status: string | null
          db_saved_at: string
          expected_restock_date: string | null
          last_updated_utc: string | null
          material: string | null
          material_record_id: string
          notes: string | null
          quantity_available: number | null
          quantity_unit: string | null
          record_source: string
          sourcing_max_days: number | null
          sourcing_min_days: number | null
          substitution_allowed: string | null
          supplier_id: string
          thickness_mm: number | null
        }
        Insert: {
          availability?: string | null
          data_status?: string | null
          db_saved_at?: string
          expected_restock_date?: string | null
          last_updated_utc?: string | null
          material?: string | null
          material_record_id: string
          notes?: string | null
          quantity_available?: number | null
          quantity_unit?: string | null
          record_source?: string
          sourcing_max_days?: number | null
          sourcing_min_days?: number | null
          substitution_allowed?: string | null
          supplier_id: string
          thickness_mm?: number | null
        }
        Update: {
          availability?: string | null
          data_status?: string | null
          db_saved_at?: string
          expected_restock_date?: string | null
          last_updated_utc?: string | null
          material?: string | null
          material_record_id?: string
          notes?: string | null
          quantity_available?: number | null
          quantity_unit?: string | null
          record_source?: string
          sourcing_max_days?: number | null
          sourcing_min_days?: number | null
          substitution_allowed?: string | null
          supplier_id?: string
          thickness_mm?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_materials_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["supplier_id"]
          },
        ]
      }
      supplier_performance: {
        Row: {
          avg_customer_rating: number | null
          avg_production_days: number | null
          avg_quote_hours: number | null
          completed_projects: number | null
          data_status: string | null
          db_saved_at: string
          delivered_on_time: number | null
          last_updated_utc: string | null
          on_time_delivery_rate: number | null
          performance_id: string
          period_end: string | null
          period_start: string | null
          quote_sample_count: number | null
          rating_points_total: number | null
          rating_scale_max: number | null
          record_source: string
          review_evidence_url: string | null
          review_source: string | null
          reviews_count: number | null
          supplier_id: string
          total_production_days: number | null
          verification_status: string | null
        }
        Insert: {
          avg_customer_rating?: number | null
          avg_production_days?: number | null
          avg_quote_hours?: number | null
          completed_projects?: number | null
          data_status?: string | null
          db_saved_at?: string
          delivered_on_time?: number | null
          last_updated_utc?: string | null
          on_time_delivery_rate?: number | null
          performance_id: string
          period_end?: string | null
          period_start?: string | null
          quote_sample_count?: number | null
          rating_points_total?: number | null
          rating_scale_max?: number | null
          record_source?: string
          review_evidence_url?: string | null
          review_source?: string | null
          reviews_count?: number | null
          supplier_id: string
          total_production_days?: number | null
          verification_status?: string | null
        }
        Update: {
          avg_customer_rating?: number | null
          avg_production_days?: number | null
          avg_quote_hours?: number | null
          completed_projects?: number | null
          data_status?: string | null
          db_saved_at?: string
          delivered_on_time?: number | null
          last_updated_utc?: string | null
          on_time_delivery_rate?: number | null
          performance_id?: string
          period_end?: string | null
          period_start?: string | null
          quote_sample_count?: number | null
          rating_points_total?: number | null
          rating_scale_max?: number | null
          record_source?: string
          review_evidence_url?: string | null
          review_source?: string | null
          reviews_count?: number | null
          supplier_id?: string
          total_production_days?: number | null
          verification_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_performance_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["supplier_id"]
          },
        ]
      }
      supplier_portfolio: {
        Row: {
          capability_id: string | null
          data_status: string | null
          db_saved_at: string
          display_permission: string | null
          image_url: string | null
          last_updated_utc: string | null
          material: string | null
          model_3d_url: string | null
          portfolio_id: string
          project_title: string | null
          record_source: string
          style: string | null
          supplier_id: string
        }
        Insert: {
          capability_id?: string | null
          data_status?: string | null
          db_saved_at?: string
          display_permission?: string | null
          image_url?: string | null
          last_updated_utc?: string | null
          material?: string | null
          model_3d_url?: string | null
          portfolio_id: string
          project_title?: string | null
          record_source?: string
          style?: string | null
          supplier_id: string
        }
        Update: {
          capability_id?: string | null
          data_status?: string | null
          db_saved_at?: string
          display_permission?: string | null
          image_url?: string | null
          last_updated_utc?: string | null
          material?: string | null
          model_3d_url?: string | null
          portfolio_id?: string
          project_title?: string | null
          record_source?: string
          style?: string | null
          supplier_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_portfolio_capability_id_fkey"
            columns: ["capability_id"]
            isOneToOne: false
            referencedRelation: "supplier_capabilities"
            referencedColumns: ["capability_id"]
          },
          {
            foreignKeyName: "supplier_portfolio_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["supplier_id"]
          },
        ]
      }
      suppliers: {
        Row: {
          accepting_enquiries: string | null
          active_jobs: number | null
          actively_seeking_work: string | null
          avg_response_hours: number | null
          city: string | null
          country: string | null
          data_status: string | null
          db_saved_at: string
          last_updated_utc: string | null
          location_area: string | null
          queued_jobs: number | null
          record_source: string
          response_sample_count: number | null
          service_areas: string | null
          supplier_id: string
          supplier_name: string | null
          team_size: number | null
          updated_by: string | null
          website_url: string | null
          work_status: string | null
        }
        Insert: {
          accepting_enquiries?: string | null
          active_jobs?: number | null
          actively_seeking_work?: string | null
          avg_response_hours?: number | null
          city?: string | null
          country?: string | null
          data_status?: string | null
          db_saved_at?: string
          last_updated_utc?: string | null
          location_area?: string | null
          queued_jobs?: number | null
          record_source?: string
          response_sample_count?: number | null
          service_areas?: string | null
          supplier_id: string
          supplier_name?: string | null
          team_size?: number | null
          updated_by?: string | null
          website_url?: string | null
          work_status?: string | null
        }
        Update: {
          accepting_enquiries?: string | null
          active_jobs?: number | null
          actively_seeking_work?: string | null
          avg_response_hours?: number | null
          city?: string | null
          country?: string | null
          data_status?: string | null
          db_saved_at?: string
          last_updated_utc?: string | null
          location_area?: string | null
          queued_jobs?: number | null
          record_source?: string
          response_sample_count?: number | null
          service_areas?: string | null
          supplier_id?: string
          supplier_name?: string | null
          team_size?: number | null
          updated_by?: string | null
          website_url?: string | null
          work_status?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      reserve_image_attempt: {
        Args: { p_kind: string; p_request_id: string; p_user_id: string }
        Returns: Json
      }
      settle_image_attempt: {
        Args: { p_completed: boolean; p_request_id: string; p_user_id: string }
        Returns: undefined
      }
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
