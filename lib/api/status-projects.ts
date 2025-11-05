import { Database, Tables, TablesInsert, TablesUpdate, Enums } from '@/lib/database.types'
import { SupabaseClient } from '@supabase/supabase-js'

export type StatusProject = Tables<'status_app_projects'>
export type StatusProjectInsert = TablesInsert<'status_app_projects'>
export type StatusProjectUpdate = TablesUpdate<'status_app_projects'>
export type ProjectStatus = Enums<'status_app_project_status'>
export type RAGStatus = Enums<'rag_status'>

/**
 * Fetches all status projects for a given organization
 */
export async function getStatusProjects(
  supabase: SupabaseClient<Database>,
  organizationId: string
) {
  const { data, error } = await supabase
    .from('status_app_projects')
    .select(`
      *,
      created_by_profile:profiles!status_app_projects_created_by_fkey(full_name, avatar_url)
    `)
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data
}

/**
 * Fetches a single status project by ID
 */
export async function getStatusProject(
  supabase: SupabaseClient<Database>,
  projectId: string
) {
  const { data, error } = await supabase
    .from('status_app_projects')
    .select(`
      *,
      created_by_profile:profiles!status_app_projects_created_by_fkey(full_name, avatar_url)
    `)
    .eq('id', projectId)
    .single()

  if (error) throw error
  return data
}

/**
 * Creates a new status project
 */
export async function createStatusProject(
  supabase: SupabaseClient<Database>,
  project: StatusProjectInsert
) {
  const { data, error } = await supabase
    .from('status_app_projects')
    .insert(project)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Updates an existing status project
 */
export async function updateStatusProject(
  supabase: SupabaseClient<Database>,
  projectId: string,
  updates: StatusProjectUpdate
) {
  const { data, error } = await supabase
    .from('status_app_projects')
    .update(updates)
    .eq('id', projectId)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Deletes a status project
 */
export async function deleteStatusProject(
  supabase: SupabaseClient<Database>,
  projectId: string
) {
  const { error } = await supabase
    .from('status_app_projects')
    .delete()
    .eq('id', projectId)

  if (error) throw error
}

/**
 * Gets the latest status updates for all projects in an organization
 * Uses the database function for efficient querying
 */
export async function getLatestStatusUpdates(
  supabase: SupabaseClient<Database>,
  organizationId: string
) {
  const { data, error } = await supabase
    .rpc('get_latest_status_updates', { org_id: organizationId })

  if (error) throw error
  return data
}

/**
 * Gets RAG status counts for a user across all their organizations
 */
export async function getUserRAGCounts(
  supabase: SupabaseClient<Database>,
  userId: string
) {
  const { data, error } = await supabase
    .rpc('get_user_rag_counts', { user_id: userId })

  if (error) throw error
  return data?.[0] || { red_count: 0, amber_count: 0, green_count: 0, no_update_count: 0 }
}

/**
 * Gets risk summary for an organization
 */
export async function getRiskSummary(
  supabase: SupabaseClient<Database>,
  organizationId: string
) {
  const { data, error } = await supabase
    .rpc('get_risk_summary', { org_id: organizationId })

  if (error) throw error
  return data?.[0]
}

/**
 * Gets detailed risk project data for an organization
 */
export async function getRiskProjects(
  supabase: SupabaseClient<Database>,
  organizationId: string
) {
  const { data, error } = await supabase
    .rpc('get_risk_projects', { org_id: organizationId })

  if (error) throw error
  return data || []
}
