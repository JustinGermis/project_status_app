import { Database, Tables, TablesInsert, TablesUpdate } from '@/lib/database.types'
import { SupabaseClient } from '@supabase/supabase-js'

export type StatusUpdate = Tables<'status_app_status_updates'>
export type StatusUpdateInsert = TablesInsert<'status_app_status_updates'>
export type StatusUpdateUpdate = TablesUpdate<'status_app_status_updates'>

export type AIAnalysis = {
  timeline_assessment?: string
  scope_changes_detected?: string[]
  risks_identified?: string[]
  key_achievements?: string[]
  blockers?: string[]
}

/**
 * Fetches all status updates for a project
 */
export async function getStatusUpdates(
  supabase: SupabaseClient<Database>,
  projectId: string,
  options?: {
    includeUnpublished?: boolean
    limit?: number
  }
) {
  let query = supabase
    .from('status_app_status_updates')
    .select(`
      *,
      created_by_profile:profiles!status_app_status_updates_created_by_fkey(full_name, avatar_url)
    `)
    .eq('project_id', projectId)
    .order('created_at', { ascending: false })

  // By default, only show published updates
  if (!options?.includeUnpublished) {
    query = query.not('published_at', 'is', null)
  }

  if (options?.limit) {
    query = query.limit(options.limit)
  }

  const { data, error } = await query

  if (error) throw error
  return data
}

/**
 * Fetches a single status update by ID
 */
export async function getStatusUpdate(
  supabase: SupabaseClient<Database>,
  updateId: string
) {
  const { data, error } = await supabase
    .from('status_app_status_updates')
    .select(`
      *,
      created_by_profile:profiles!status_app_status_updates_created_by_fkey(full_name, avatar_url),
      project:status_app_projects(name, scope_of_work)
    `)
    .eq('id', updateId)
    .single()

  if (error) throw error
  return data
}

/**
 * Creates a new status update (draft)
 */
export async function createStatusUpdate(
  supabase: SupabaseClient<Database>,
  update: StatusUpdateInsert
) {
  const { data, error } = await supabase
    .from('status_app_status_updates')
    .insert(update)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Updates an existing status update
 */
export async function updateStatusUpdate(
  supabase: SupabaseClient<Database>,
  updateId: string,
  updates: StatusUpdateUpdate
) {
  const { data, error } = await supabase
    .from('status_app_status_updates')
    .update(updates)
    .eq('id', updateId)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Publishes a status update
 */
export async function publishStatusUpdate(
  supabase: SupabaseClient<Database>,
  updateId: string
) {
  const { data, error } = await supabase
    .from('status_app_status_updates')
    .update({ published_at: new Date().toISOString() })
    .eq('id', updateId)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Deletes a status update (only drafts can be deleted)
 */
export async function deleteStatusUpdate(
  supabase: SupabaseClient<Database>,
  updateId: string
) {
  const { error } = await supabase
    .from('status_app_status_updates')
    .delete()
    .eq('id', updateId)
    .is('published_at', null) // Only allow deleting drafts

  if (error) throw error
}

/**
 * Gets the latest published update for a project
 */
export async function getLatestUpdate(
  supabase: SupabaseClient<Database>,
  projectId: string
) {
  const { data, error } = await supabase
    .from('status_app_status_updates')
    .select(`
      *,
      created_by_profile:profiles!status_app_status_updates_created_by_fkey(full_name, avatar_url)
    `)
    .eq('project_id', projectId)
    .not('published_at', 'is', null)
    .order('published_at', { ascending: false })
    .limit(1)
    .single()

  if (error && error.code !== 'PGRST116') throw error // PGRST116 is "no rows returned"
  return data
}

/**
 * Gets comments for a status update
 */
export async function getUpdateComments(
  supabase: SupabaseClient<Database>,
  updateId: string
) {
  const { data, error } = await supabase
    .from('status_app_comments')
    .select(`
      *,
      user:profiles!status_app_comments_user_id_fkey(full_name, avatar_url)
    `)
    .eq('status_update_id', updateId)
    .order('created_at', { ascending: true })

  if (error) throw error
  return data
}

/**
 * Adds a comment to a status update
 */
export async function addUpdateComment(
  supabase: SupabaseClient<Database>,
  statusUpdateId: string,
  userId: string,
  content: string
) {
  const { data, error } = await supabase
    .from('status_app_comments')
    .insert({
      status_update_id: statusUpdateId,
      user_id: userId,
      content,
    })
    .select()
    .single()

  if (error) throw error
  return data
}
