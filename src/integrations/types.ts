// Hand-maintained Database type for the Supabase client.
// Source of truth: supabase-setup.sql at the project root.
// When the SQL schema changes, update this file too — both are needed for
// type-safe queries from the frontend.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      restaurants: {
        Row: {
          id: string
          slug: string
          name: string
          owner_user_id: string | null
          active: boolean
          plan: "free" | "pro"
          created_at: string | null
        }
        Insert: {
          id?: string
          slug: string
          name?: string
          owner_user_id?: string | null
          active?: boolean
          plan?: "free" | "pro"
          created_at?: string | null
        }
        Update: {
          id?: string
          slug?: string
          name?: string
          owner_user_id?: string | null
          active?: boolean
          plan?: "free" | "pro"
          created_at?: string | null
        }
        Relationships: []
      }
      custom_domains: {
        Row: {
          id: string
          restaurant_id: string
          domain: string
          verified: boolean
          txt_token: string
          created_at: string | null
        }
        Insert: {
          id?: string
          restaurant_id: string
          domain: string
          verified?: boolean
          txt_token?: string
          created_at?: string | null
        }
        Update: {
          id?: string
          restaurant_id?: string
          domain?: string
          verified?: boolean
          txt_token?: string
          created_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "custom_domains_restaurant_id_fkey"
            columns: ["restaurant_id"]
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_locations: {
        Row: {
          id: string
          restaurant_id: string
          name: string
          street: string
          city: string
          maps_query: string
          phone: string
          phone_display: string
          sort_order: number
          created_at: string | null
        }
        Insert: {
          id?: string
          restaurant_id: string
          name?: string
          street?: string
          city?: string
          maps_query?: string
          phone?: string
          phone_display?: string
          sort_order?: number
          created_at?: string | null
        }
        Update: {
          id?: string
          restaurant_id?: string
          name?: string
          street?: string
          city?: string
          maps_query?: string
          phone?: string
          phone_display?: string
          sort_order?: number
          created_at?: string | null
        }
        Relationships: []
      }
      super_admins: {
        Row: {
          user_id: string
          created_at: string | null
        }
        Insert: {
          user_id: string
          created_at?: string | null
        }
        Update: {
          user_id?: string
          created_at?: string | null
        }
        Relationships: []
      }
      admin_audit_log: {
        Row: {
          id: number
          restaurant_id: string | null
          user_id: string | null
          action: string
          entity: string | null
          entity_id: string | null
          meta: Json | null
          created_at: string | null
        }
        Insert: {
          id?: number
          restaurant_id?: string | null
          user_id?: string | null
          action: string
          entity?: string | null
          entity_id?: string | null
          meta?: Json | null
          created_at?: string | null
        }
        Update: {
          id?: number
          restaurant_id?: string | null
          user_id?: string | null
          action?: string
          entity?: string | null
          entity_id?: string | null
          meta?: Json | null
          created_at?: string | null
        }
        Relationships: []
      }
      restaurant_settings: {
        Row: {
          key: string
          value: string
          restaurant_id: string | null
          _row_id: number
        }
        Insert: {
          key: string
          value?: string
          restaurant_id?: string | null
          _row_id?: number
        }
        Update: {
          key?: string
          value?: string
          restaurant_id?: string | null
          _row_id?: number
        }
        Relationships: []
      }
      menu_categories: {
        Row: {
          id: string
          label: string
          sort_order: number
          restaurant_id: string | null
        }
        Insert: {
          id: string
          label: string
          sort_order?: number
          restaurant_id?: string | null
        }
        Update: {
          id?: string
          label?: string
          sort_order?: number
          restaurant_id?: string | null
        }
        Relationships: []
      }
      menu_items: {
        Row: {
          id: number
          created_at: string | null
          category_id: string
          name: string
          description: string
          price: string
          tags: string[] | null
          sort_order: number
          active: boolean
          restaurant_id: string | null
        }
        Insert: {
          id?: number
          created_at?: string | null
          category_id: string
          name: string
          description: string
          price: string
          tags?: string[] | null
          sort_order?: number
          active?: boolean
          restaurant_id?: string | null
        }
        Update: {
          id?: number
          created_at?: string | null
          category_id?: string
          name?: string
          description?: string
          price?: string
          tags?: string[] | null
          sort_order?: number
          active?: boolean
          restaurant_id?: string | null
        }
        Relationships: []
      }
      career_jobs: {
        Row: {
          id: number
          title: string
          description: string
          area: string
          hours: string
          active: boolean
          sort_order: number
          restaurant_id: string | null
        }
        Insert: {
          id?: number
          title: string
          description: string
          area: string
          hours: string
          active?: boolean
          sort_order?: number
          restaurant_id?: string | null
        }
        Update: {
          id?: number
          title?: string
          description?: string
          area?: string
          hours?: string
          active?: boolean
          sort_order?: number
          restaurant_id?: string | null
        }
        Relationships: []
      }
      Reservierung: {
        Row: {
          id: number
          created_at: string | null
          name: string
          email: string
          date: string
          time: string
          guests: number
          notes: string | null
          restaurant_id: string | null
        }
        Insert: {
          id?: number
          created_at?: string | null
          name: string
          email: string
          date: string
          time: string
          guests?: number
          notes?: string | null
          restaurant_id?: string | null
        }
        Update: {
          id?: number
          created_at?: string | null
          name?: string
          email?: string
          date?: string
          time?: string
          guests?: number
          notes?: string | null
          restaurant_id?: string | null
        }
        Relationships: []
      }
      ratings: {
        Row: {
          id: number
          created_at: string | null
          stars_overall: number
          stars_food: number
          stars_service: number
          stars_atmosphere: number
          comment: string | null
          restaurant_id: string | null
        }
        Insert: {
          id?: number
          created_at?: string | null
          stars_overall: number
          stars_food: number
          stars_service: number
          stars_atmosphere: number
          comment?: string | null
          restaurant_id?: string | null
        }
        Update: {
          id?: number
          created_at?: string | null
          stars_overall?: number
          stars_food?: number
          stars_service?: number
          stars_atmosphere?: number
          comment?: string | null
          restaurant_id?: string | null
        }
        Relationships: []
      }
      gallery_images: {
        Row: {
          id: number
          restaurant_id: string
          url: string
          sort_order: number
          created_at: string | null
        }
        Insert: {
          id?: number
          restaurant_id: string
          url: string
          sort_order?: number
          created_at?: string | null
        }
        Update: {
          id?: number
          restaurant_id?: string
          url?: string
          sort_order?: number
          created_at?: string | null
        }
        Relationships: []
      }
      hero_images: {
        Row: {
          id: number
          restaurant_id: string
          url: string
          sort_order: number
          created_at: string | null
        }
        Insert: {
          id?: number
          restaurant_id: string
          url: string
          sort_order?: number
          created_at?: string | null
        }
        Update: {
          id?: number
          restaurant_id?: string
          url?: string
          sort_order?: number
          created_at?: string | null
        }
        Relationships: []
      }
      restaurant_translations: {
        Row: {
          id: number
          restaurant_id: string
          lang: string
          section: string
          ref_id: string
          key: string
          value: string
        }
        Insert: {
          id?: number
          restaurant_id: string
          lang: string
          section: string
          ref_id: string
          key: string
          value?: string
        }
        Update: {
          id?: number
          restaurant_id?: string
          lang?: string
          section?: string
          ref_id?: string
          key?: string
          value?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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

// ── Legacy aliases ───────────────────────────────────────────────
// Kept for backwards compatibility with code that imported the old hand-rolled types.

export type MenuItemRow = Tables<"menu_items">
export type MenuCategoryRow = Tables<"menu_categories">

// Re-export RestaurantSettings here so the integration tests can import it
// from "@/integrations/types" alongside the other shared types.
export type { RestaurantSettings } from "@/hooks/useRestaurantSettings"
