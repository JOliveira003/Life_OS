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
          closing_day: number | null;
          color: string;
          created_at: string;
          credit_limit_cents: number | null;
          due_day: number | null;
          id: string;
          name: string;
          opening_balance_cents: number;
          type: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          archived_at?: string | null;
          closing_day?: number | null;
          color?: string;
          created_at?: string;
          credit_limit_cents?: number | null;
          due_day?: number | null;
          id?: string;
          name: string;
          opening_balance_cents?: number;
          type: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          archived_at?: string | null;
          closing_day?: number | null;
          color?: string;
          created_at?: string;
          credit_limit_cents?: number | null;
          due_day?: number | null;
          id?: string;
          name?: string;
          opening_balance_cents?: number;
          type?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      body_entries: {
        Row: { id: string; user_id: string; metric_id: string; measured_on: string; value: number; created_at: string };
        Insert: { id?: string; user_id?: string; metric_id: string; measured_on: string; value: number; created_at?: string };
        Update: { id?: string; user_id?: string; metric_id?: string; measured_on?: string; value?: number; created_at?: string };
        Relationships: [];
      };
      body_metrics: {
        Row: { id: string; user_id: string; name: string; unit: string; position: number; archived_at: string | null; created_at: string };
        Insert: { id?: string; user_id?: string; name: string; unit: string; position?: number; archived_at?: string | null; created_at?: string };
        Update: { id?: string; user_id?: string; name?: string; unit?: string; position?: number; archived_at?: string | null; created_at?: string };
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
      events: {
        Row: { id: string; user_id: string; title: string; description: string; starts_at: string; ends_at: string; all_day: boolean; color: string; reminder_minutes: number | null; recur_freq: string | null; recur_interval: number; recur_weekdays: number[] | null; recur_until: string | null; exdates: string[]; created_at: string; updated_at: string };
        Insert: { id?: string; user_id?: string; title: string; description?: string; starts_at: string; ends_at: string; all_day?: boolean; color?: string; reminder_minutes?: number | null; recur_freq?: string | null; recur_interval?: number; recur_weekdays?: number[] | null; recur_until?: string | null; exdates?: string[]; created_at?: string; updated_at?: string };
        Update: { id?: string; user_id?: string; title?: string; description?: string; starts_at?: string; ends_at?: string; all_day?: boolean; color?: string; reminder_minutes?: number | null; recur_freq?: string | null; recur_interval?: number; recur_weekdays?: number[] | null; recur_until?: string | null; exdates?: string[]; created_at?: string; updated_at?: string };
        Relationships: [];
      };
      goal_contributions: {
        Row: { id: string; user_id: string; goal_id: string; amount_cents: number; contributed_on: string; note: string; created_at: string };
        Insert: { id?: string; user_id?: string; goal_id: string; amount_cents: number; contributed_on: string; note?: string; created_at?: string };
        Update: { id?: string; user_id?: string; goal_id?: string; amount_cents?: number; contributed_on?: string; note?: string; created_at?: string };
        Relationships: [];
      };
      goal_milestones: {
        Row: { id: string; user_id: string; goal_id: string; title: string; completed_at: string | null; created_at: string };
        Insert: { id?: string; user_id?: string; goal_id: string; title: string; completed_at?: string | null; created_at?: string };
        Update: { id?: string; user_id?: string; goal_id?: string; title?: string; completed_at?: string | null; created_at?: string };
        Relationships: [];
      };
      goals: {
        Row: { id: string; user_id: string; title: string; category: string; kind: string; target_cents: number | null; monthly_plan_cents: number | null; deadline: string | null; notes: string; completed_at: string | null; created_at: string; updated_at: string };
        Insert: { id?: string; user_id?: string; title: string; category?: string; kind: string; target_cents?: number | null; monthly_plan_cents?: number | null; deadline?: string | null; notes?: string; completed_at?: string | null; created_at?: string; updated_at?: string };
        Update: { id?: string; user_id?: string; title?: string; category?: string; kind?: string; target_cents?: number | null; monthly_plan_cents?: number | null; deadline?: string | null; notes?: string; completed_at?: string | null; created_at?: string; updated_at?: string };
        Relationships: [];
      };
      routine_items: {
        Row: { id: string; user_id: string; title: string; time_of_day: string; duration_min: number | null; weekdays: number[]; active: boolean; created_at: string; updated_at: string };
        Insert: { id?: string; user_id?: string; title: string; time_of_day: string; duration_min?: number | null; weekdays: number[]; active?: boolean; created_at?: string; updated_at?: string };
        Update: { id?: string; user_id?: string; title?: string; time_of_day?: string; duration_min?: number | null; weekdays?: number[]; active?: boolean; created_at?: string; updated_at?: string };
        Relationships: [];
      };
      routine_logs: {
        Row: { id: string; user_id: string; item_id: string; log_date: string; created_at: string };
        Insert: { id?: string; user_id?: string; item_id: string; log_date: string; created_at?: string };
        Update: { id?: string; user_id?: string; item_id?: string; log_date?: string; created_at?: string };
        Relationships: [];
      };
      meal_logs: {
        Row: { id: string; user_id: string; item_id: string; log_date: string; status: string; note: string; created_at: string };
        Insert: { id?: string; user_id?: string; item_id: string; log_date: string; status: string; note?: string; created_at?: string };
        Update: { id?: string; user_id?: string; item_id?: string; log_date?: string; status?: string; note?: string; created_at?: string };
        Relationships: [];
      };
      meal_plan_items: {
        Row: { id: string; user_id: string; title: string; time_of_day: string; description: string; weekdays: number[]; active: boolean; created_at: string; updated_at: string };
        Insert: { id?: string; user_id?: string; title: string; time_of_day: string; description?: string; weekdays?: number[]; active?: boolean; created_at?: string; updated_at?: string };
        Update: { id?: string; user_id?: string; title?: string; time_of_day?: string; description?: string; weekdays?: number[]; active?: boolean; created_at?: string; updated_at?: string };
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
          installment_group: string | null;
          installment_number: number | null;
          installment_total: number | null;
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
          installment_group?: string | null;
          installment_number?: number | null;
          installment_total?: number | null;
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
          installment_group?: string | null;
          installment_number?: number | null;
          installment_total?: number | null;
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
    Functions: { delete_my_account: { Args: never; Returns: undefined } };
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

export type CalendarEvent = Omit<Tables<"events">, "recur_freq"> & {
  recur_freq: "daily" | "weekly" | "monthly" | "yearly" | null;
};
export type Goal = Omit<Tables<"goals">, "kind"> & { kind: "amount" | "milestones" };
export type GoalContribution = Tables<"goal_contributions">;
export type GoalMilestone = Tables<"goal_milestones">;
export type RoutineItem = Tables<"routine_items">;
export type RoutineLog = Tables<"routine_logs">;

export type BodyMetric = Tables<"body_metrics">;
export type BodyEntry = Tables<"body_entries">;
export type MealPlanItem = Tables<"meal_plan_items">;
export type MealLog = Omit<Tables<"meal_logs">, "status"> & { status: "followed" | "partial" | "skipped" };
