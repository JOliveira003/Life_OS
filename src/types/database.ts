// Tipos do banco. Escrito à mão no mesmo formato do `supabase gen types`;
// depois de conectar o projeto, regenere com: npm run db:types

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          timezone: string;
          currency: string;
          theme: "system" | "light" | "dark";
          preferences: Json;
          onboarded_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string;
          timezone?: string;
          currency?: string;
          theme?: "system" | "light" | "dark";
          preferences?: Json;
          onboarded_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          timezone?: string;
          currency?: string;
          theme?: "system" | "light" | "dark";
          preferences?: Json;
          onboarded_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type ThemePreference = Profile["theme"];
