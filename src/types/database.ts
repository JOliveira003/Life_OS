// Tipos do banco, gerados pelo Supabase (generate_typescript_types) a partir
// do projeto real. Ao mudar o schema, regenere. Os tipos "de domínio" no fim
// do arquivo restringem as colunas text + check aos valores permitidos.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  __InternalSupabase: { PostgrestVersion: "17.1" };
  public: {
    Tables: {
      accounts: {
        Row: {
          archived_at: string | null;
          color: string;
          created_at: string;
          id: string;
          name: string;
          opening_balance_cents: number;
          type: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          archived_at?: string | null;
          color?: string;
          created_at?: string;
          id?: string;
          name: string;
          opening_balance_cents?: number;
          type: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          archived_at?: string | null;
          color?: string;
          created_at?: string;
          id?: string;
          name?: string;
          opening_balance_cents?: number;
          type?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      budgets: {
        Row: {
          category_id: string;
          created_at: string;
          id: string;
          limit_cents: number;
          month: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          category_id: string;
          created_at?: string;
          id?: string;
          limit_cents: number;
          month: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          category_id?: string;
          created_at?: string;
          id?: string;
          limit_cents?: number;
          month?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "budgets_category_id_user_id_fkey";
            columns: ["category_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      categories: {
        Row: {
          archived_at: string | null;
          color: string;
          created_at: string;
          id: string;
          kind: string;
          name: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          archived_at?: string | null;
          color?: string;
          created_at?: string;
          id?: string;
          kind: string;
          name: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          archived_at?: string | null;
          color?: string;
          created_at?: string;
          id?: string;
          kind?: string;
          name?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          created_at: string;
          currency: string;
          full_name: string;
          id: string;
          onboarded_at: string | null;
          preferences: NonNullable<Json>;
          theme: string;
          timezone: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          currency?: string;
          full_name?: string;
          id: string;
          onboarded_at?: string | null;
          preferences?: NonNullable<Json>;
          theme?: string;
          timezone?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          currency?: string;
          full_name?: string;
          id?: string;
          onboarded_at?: string | null;
          preferences?: NonNullable<Json>;
          theme?: string;
          timezone?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      task_lists: {
        Row: { color: string; created_at: string; id: string; name: string; updated_at: string; user_id: string };
        Insert: { color?: string; created_at?: string; id?: string; name: string; updated_at?: string; user_id?: string };
        Update: { color?: string; created_at?: string; id?: string; name?: string; updated_at?: string; user_id?: string };
        Relationships: [];
      };
      tasks: {
        Row: {
          completed_at: string | null;
          created_at: string;
          due_date: string | null;
          id: string;
          list_id: string | null;
          notes: string;
          parent_id: string | null;
          priority: number;
          title: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          completed_at?: string | null;
          created_at?: string;
          due_date?: string | null;
          id?: string;
          list_id?: string | null;
          notes?: string;
          parent_id?: string | null;
          priority?: number;
          title: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          completed_at?: string | null;
          created_at?: string;
          due_date?: string | null;
          id?: string;
          list_id?: string | null;
          notes?: string;
          parent_id?: string | null;
          priority?: number;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      transactions: {
        Row: {
          account_id: string;
          amount_cents: number;
          category_id: string | null;
          created_at: string;
          description: string;
          id: string;
          kind: string;
          occurred_on: string;
          status: string;
          to_account_id: string | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          account_id: string;
          amount_cents: number;
          category_id?: string | null;
          created_at?: string;
          description: string;
          id?: string;
          kind: string;
          occurred_on: string;
          status?: string;
          to_account_id?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          account_id?: string;
          amount_cents?: number;
          category_id?: string | null;
          created_at?: string;
          description?: string;
          id?: string;
          kind?: string;
          occurred_on?: string;
          status?: string;
          to_account_id?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "transactions_account_id_user_id_fkey";
            columns: ["account_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "transactions_category_id_user_id_fkey";
            columns: ["category_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "transactions_to_account_id_user_id_fkey";
            columns: ["to_account_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
    };
    Views: {
      account_balances: {
        Row: {
          account_id: string | null;
          balance_cents: number | null;
          projected_balance_cents: number | null;
          user_id: string | null;
        };
        Relationships: [];
      };
    };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

type PublicSchema = Database["public"];
export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];

// ---------------------------------------------------------------------------
// Tipos de domínio (valores garantidos pelos checks do banco)
// ---------------------------------------------------------------------------
export type ThemePreference = "system" | "light" | "dark";
export type AccountType = "checking" | "savings" | "cash" | "credit_card" | "investment";
export type CategoryKind = "income" | "expense";
export type TransactionKind = "income" | "expense" | "transfer";
export type TransactionStatus = "paid" | "pending";

export type Profile = Omit<Tables<"profiles">, "theme"> & { theme: ThemePreference };
export type Account = Omit<Tables<"accounts">, "type"> & { type: AccountType };
export type Budget = Tables<"budgets">;
export type Category = Omit<Tables<"categories">, "kind"> & { kind: CategoryKind };
export type Transaction = Omit<Tables<"transactions">, "kind" | "status"> & {
  kind: TransactionKind;
  status: TransactionStatus;
};

export type TaskList = Tables<"task_lists">;
export type Task = Tables<"tasks">;
