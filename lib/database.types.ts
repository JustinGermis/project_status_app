export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      status_app_projects: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          name: string
          organization_id: string | null
          scope_of_work: string
          start_date: string | null
          status: Database["public"]["Enums"]["status_app_project_status"] | null
          target_end_date: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          organization_id?: string | null
          scope_of_work: string
          start_date?: string | null
          status?: Database["public"]["Enums"]["status_app_project_status"] | null
          target_end_date?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          organization_id?: string | null
          scope_of_work?: string
          start_date?: string | null
          status?: Database["public"]["Enums"]["status_app_project_status"] | null
          target_end_date?: string | null
          updated_at?: string | null
        }
      }
      status_app_status_updates: {
        Row: {
          ai_analysis: Json | null
          created_at: string | null
          created_by: string | null
          id: string
          previous_response_id: string | null
          project_id: string
          published_at: string | null
          rag_status: Database["public"]["Enums"]["rag_status"]
          transcript: string
          update_text: string
        }
        Insert: {
          ai_analysis?: Json | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          previous_response_id?: string | null
          project_id: string
          published_at?: string | null
          rag_status: Database["public"]["Enums"]["rag_status"]
          transcript: string
          update_text: string
        }
        Update: {
          ai_analysis?: Json | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          previous_response_id?: string | null
          project_id?: string
          published_at?: string | null
          rag_status?: Database["public"]["Enums"]["rag_status"]
          transcript?: string
          update_text?: string
        }
      }
      status_app_rag_history: {
        Row: {
          changed_at: string | null
          id: string
          project_id: string
          rag_status: Database["public"]["Enums"]["rag_status"]
          status_update_id: string | null
        }
        Insert: {
          changed_at?: string | null
          id?: string
          project_id: string
          rag_status: Database["public"]["Enums"]["rag_status"]
          status_update_id?: string | null
        }
        Update: {
          changed_at?: string | null
          id?: string
          project_id?: string
          rag_status?: Database["public"]["Enums"]["rag_status"]
          status_update_id?: string | null
        }
      }
      status_app_comments: {
        Row: {
          content: string
          created_at: string | null
          id: string
          status_update_id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string | null
          id?: string
          status_update_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          status_update_id?: string
          updated_at?: string | null
          user_id?: string
        }
      }
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          avatar_url: string | null
          created_at: string | null
          updated_at: string | null
        }
      }
    }
    Enums: {
      rag_status: "red" | "amber" | "green"
      status_app_project_status: "active" | "on_hold" | "completed" | "archived"
    }
  }
}

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"]

export type TablesInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"]

export type TablesUpdate<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"]

export type Enums<T extends keyof Database["public"]["Enums"]> =
  Database["public"]["Enums"][T]
