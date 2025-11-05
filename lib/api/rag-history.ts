import { Database, Tables } from '@/lib/database.types'
import { SupabaseClient } from '@supabase/supabase-js'

export type RAGHistory = Tables<'status_app_rag_history'>

/**
 * Gets RAG history for a project
 */
export async function getRAGHistory(
  supabase: SupabaseClient<Database>,
  projectId: string,
  options?: {
    limit?: number
    startDate?: string
  }
) {
  let query = supabase
    .from('status_app_rag_history')
    .select('*')
    .eq('project_id', projectId)
    .order('changed_at', { ascending: false })

  if (options?.startDate) {
    query = query.gte('changed_at', options.startDate)
  }

  if (options?.limit) {
    query = query.limit(options.limit)
  }

  const { data, error } = await query

  if (error) throw error
  return data
}

/**
 * Gets RAG trend for a project (for visualization)
 * Uses the database function for efficient weekly aggregation
 */
export async function getRAGTrend(
  supabase: SupabaseClient<Database>,
  projectId: string,
  weeksBack: number = 12
) {
  const { data, error } = await supabase
    .rpc('get_rag_trend', {
      proj_id: projectId,
      weeks_back: weeksBack,
    })

  if (error) throw error
  return data
}

/**
 * Gets the current RAG status for a project (latest entry)
 */
export async function getCurrentRAGStatus(
  supabase: SupabaseClient<Database>,
  projectId: string
) {
  const { data, error } = await supabase
    .from('status_app_rag_history')
    .select('rag_status, changed_at')
    .eq('project_id', projectId)
    .order('changed_at', { ascending: false })
    .limit(1)
    .single()

  if (error && error.code !== 'PGRST116') throw error // PGRST116 is "no rows returned"
  return data
}

/**
 * Gets RAG status distribution across multiple projects
 */
export async function getRAGDistribution(
  supabase: SupabaseClient<Database>,
  projectIds: string[]
) {
  // Get latest RAG status for each project
  const promises = projectIds.map(id => getCurrentRAGStatus(supabase, id))
  const results = await Promise.all(promises)

  // Count distribution
  const distribution = {
    red: 0,
    amber: 0,
    green: 0,
    none: 0,
  }

  results.forEach(result => {
    if (!result) {
      distribution.none++
    } else {
      distribution[result.rag_status]++
    }
  })

  return distribution
}
