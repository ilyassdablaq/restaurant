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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      admin_audit_log: {
        Row: {
          action: string
          created_at: string | null
          entity: string | null
          entity_id: string | null
          id: number
          meta: Json | null
          restaurant_id: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string | null
          entity?: string | null
          entity_id?: string | null
          id?: number
          meta?: Json | null
          restaurant_id?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          entity?: string | null
          entity_id?: string | null
          id?: number
          meta?: Json | null
          restaurant_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admin_audit_log_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_customers: {
        Row: {
          provider: string
          provider_customer_id: string
          restaurant_id: string
        }
        Insert: {
          provider: string
          provider_customer_id: string
          restaurant_id: string
        }
        Update: {
          provider?: string
          provider_customer_id?: string
          restaurant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_customers_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_events: {
        Row: {
          event_type: string
          id: string
          payload: Json | null
          processed_at: string
          provider: string
          provider_event_id: string | null
        }
        Insert: {
          event_type: string
          id?: string
          payload?: Json | null
          processed_at?: string
          provider: string
          provider_event_id?: string | null
        }
        Update: {
          event_type?: string
          id?: string
          payload?: Json | null
          processed_at?: string
          provider?: string
          provider_event_id?: string | null
        }
        Relationships: []
      }
      career_jobs: {
        Row: {
          active: boolean
          area: string
          description: string
          hours: string
          id: number
          restaurant_id: string | null
          sort_order: number
          title: string
        }
        Insert: {
          active?: boolean
          area: string
          description: string
          hours: string
          id?: number
          restaurant_id?: string | null
          sort_order?: number
          title: string
        }
        Update: {
          active?: boolean
          area?: string
          description?: string
          hours?: string
          id?: number
          restaurant_id?: string | null
          sort_order?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "career_jobs_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      consent_log: {
        Row: {
          accepted_at: string | null
          consent_type: string
          id: number
          ip_address: string | null
          user_agent: string | null
          user_id: string | null
          version: string
        }
        Insert: {
          accepted_at?: string | null
          consent_type: string
          id?: number
          ip_address?: string | null
          user_agent?: string | null
          user_id?: string | null
          version?: string
        }
        Update: {
          accepted_at?: string | null
          consent_type?: string
          id?: number
          ip_address?: string | null
          user_agent?: string | null
          user_id?: string | null
          version?: string
        }
        Relationships: []
      }
      custom_domains: {
        Row: {
          created_at: string | null
          domain: string
          id: number
          restaurant_id: string
          txt_token: string
          verified: boolean
        }
        Insert: {
          created_at?: string | null
          domain: string
          id?: number
          restaurant_id: string
          txt_token?: string
          verified?: boolean
        }
        Update: {
          created_at?: string | null
          domain?: string
          id?: number
          restaurant_id?: string
          txt_token?: string
          verified?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "custom_domains_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      gallery_images: {
        Row: {
          created_at: string | null
          id: number
          restaurant_id: string
          sort_order: number
          url: string
        }
        Insert: {
          created_at?: string | null
          id?: number
          restaurant_id: string
          sort_order?: number
          url: string
        }
        Update: {
          created_at?: string | null
          id?: number
          restaurant_id?: string
          sort_order?: number
          url?: string
        }
        Relationships: []
      }
      hero_images: {
        Row: {
          created_at: string | null
          id: number
          restaurant_id: string
          sort_order: number
          url: string
        }
        Insert: {
          created_at?: string | null
          id?: number
          restaurant_id: string
          sort_order?: number
          url: string
        }
        Update: {
          created_at?: string | null
          id?: number
          restaurant_id?: string
          sort_order?: number
          url?: string
        }
        Relationships: []
      }
      invoices: {
        Row: {
          amount_cents: number
          created_at: string
          currency: string
          id: string
          invoice_pdf_url: string | null
          invoice_url: string | null
          lexoffice_voucher_id: string | null
          period_end: string | null
          period_start: string | null
          provider: string
          provider_invoice_id: string | null
          restaurant_id: string
          status: string
          subscription_id: string | null
        }
        Insert: {
          amount_cents: number
          created_at?: string
          currency?: string
          id?: string
          invoice_pdf_url?: string | null
          invoice_url?: string | null
          lexoffice_voucher_id?: string | null
          period_end?: string | null
          period_start?: string | null
          provider: string
          provider_invoice_id?: string | null
          restaurant_id: string
          status?: string
          subscription_id?: string | null
        }
        Update: {
          amount_cents?: number
          created_at?: string
          currency?: string
          id?: string
          invoice_pdf_url?: string | null
          invoice_url?: string | null
          lexoffice_voucher_id?: string | null
          period_end?: string | null
          period_start?: string | null
          provider?: string
          provider_invoice_id?: string | null
          restaurant_id?: string
          status?: string
          subscription_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_categories: {
        Row: {
          id: string
          label: string
          restaurant_id: string | null
          sort_order: number
        }
        Insert: {
          id: string
          label: string
          restaurant_id?: string | null
          sort_order?: number
        }
        Update: {
          id?: string
          label?: string
          restaurant_id?: string | null
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "menu_categories_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_items: {
        Row: {
          active: boolean
          category_id: string
          created_at: string | null
          description: string
          id: number
          image_url: string | null
          name: string
          price: string
          restaurant_id: string | null
          sort_order: number
          tags: string[] | null
          variants: Json | null
        }
        Insert: {
          active?: boolean
          category_id: string
          created_at?: string | null
          description: string
          id?: number
          image_url?: string | null
          name: string
          price: string
          restaurant_id?: string | null
          sort_order?: number
          tags?: string[] | null
          variants?: Json | null
        }
        Update: {
          active?: boolean
          category_id?: string
          created_at?: string | null
          description?: string
          id?: number
          image_url?: string | null
          name?: string
          price?: string
          restaurant_id?: string | null
          sort_order?: number
          tags?: string[] | null
          variants?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "menu_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "menu_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "menu_items_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      ratings: {
        Row: {
          comment: string | null
          created_at: string | null
          id: number
          restaurant_id: string | null
          stars_atmosphere: number
          stars_food: number
          stars_overall: number
          stars_service: number
        }
        Insert: {
          comment?: string | null
          created_at?: string | null
          id?: number
          restaurant_id?: string | null
          stars_atmosphere: number
          stars_food: number
          stars_overall: number
          stars_service: number
        }
        Update: {
          comment?: string | null
          created_at?: string | null
          id?: number
          restaurant_id?: string | null
          stars_atmosphere?: number
          stars_food?: number
          stars_overall?: number
          stars_service?: number
        }
        Relationships: [
          {
            foreignKeyName: "ratings_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      reservation_rate_log: {
        Row: {
          created_at: string | null
          id: number
          ip: string
        }
        Insert: {
          created_at?: string | null
          id?: number
          ip: string
        }
        Update: {
          created_at?: string | null
          id?: number
          ip?: string
        }
        Relationships: []
      }
      Reservierung: {
        Row: {
          created_at: string
          date: string | null
          email: string | null
          guests: number | null
          id: number
          name: string | null
          notes: string | null
          restaurant_id: string | null
          time: string | null
        }
        Insert: {
          created_at?: string
          date?: string | null
          email?: string | null
          guests?: number | null
          id?: number
          name?: string | null
          notes?: string | null
          restaurant_id?: string | null
          time?: string | null
        }
        Update: {
          created_at?: string
          date?: string | null
          email?: string | null
          guests?: number | null
          id?: number
          name?: string | null
          notes?: string | null
          restaurant_id?: string | null
          time?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "Reservierung_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_locations: {
        Row: {
          city: string
          created_at: string | null
          id: string
          maps_query: string
          name: string
          phone: string
          phone_display: string
          restaurant_id: string
          sort_order: number
          street: string
        }
        Insert: {
          city?: string
          created_at?: string | null
          id?: string
          maps_query?: string
          name?: string
          phone?: string
          phone_display?: string
          restaurant_id: string
          sort_order?: number
          street?: string
        }
        Update: {
          city?: string
          created_at?: string | null
          id?: string
          maps_query?: string
          name?: string
          phone?: string
          phone_display?: string
          restaurant_id?: string
          sort_order?: number
          street?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_locations_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_settings: {
        Row: {
          _row_id: number
          key: string
          restaurant_id: string | null
          value: string
        }
        Insert: {
          _row_id?: number
          key: string
          restaurant_id?: string | null
          value?: string
        }
        Update: {
          _row_id?: number
          key?: string
          restaurant_id?: string | null
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_settings_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_translations: {
        Row: {
          id: number
          key: string
          lang: string
          ref_id: string
          restaurant_id: string
          section: string
          value: string
        }
        Insert: {
          id?: number
          key: string
          lang: string
          ref_id: string
          restaurant_id: string
          section: string
          value?: string
        }
        Update: {
          id?: number
          key?: string
          lang?: string
          ref_id?: string
          restaurant_id?: string
          section?: string
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_translations_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurants: {
        Row: {
          active: boolean
          created_at: string | null
          id: string
          name: string
          owner_user_id: string | null
          plan: string | null
          slug: string
        }
        Insert: {
          active?: boolean
          created_at?: string | null
          id?: string
          name?: string
          owner_user_id?: string | null
          plan?: string | null
          slug: string
        }
        Update: {
          active?: boolean
          created_at?: string | null
          id?: string
          name?: string
          owner_user_id?: string | null
          plan?: string | null
          slug?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          id: string
          plan: string
          provider: string
          provider_customer_id: string | null
          provider_subscription_id: string | null
          restaurant_id: string
          status: string
          updated_at: string
        }
        Insert: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          plan?: string
          provider: string
          provider_customer_id?: string | null
          provider_subscription_id?: string | null
          restaurant_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          plan?: string
          provider?: string
          provider_customer_id?: string | null
          provider_subscription_id?: string | null
          restaurant_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      super_admins: {
        Row: {
          created_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          user_id?: string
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
