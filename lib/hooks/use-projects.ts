'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'
import { getLatestStatusUpdates, getUserRAGCounts, getStatusProject } from '@/lib/api'

// Query keys for consistent cache management
export const projectKeys = {
  all: ['projects'] as const,
  lists: () => [...projectKeys.all, 'list'] as const,
  list: (orgId: string) => [...projectKeys.lists(), orgId] as const,
  details: () => [...projectKeys.all, 'detail'] as const,
  detail: (id: string) => [...projectKeys.details(), id] as const,
  ragCounts: (userId: string) => [...projectKeys.all, 'rag-counts', userId] as const,
}

/**
 * Fetch latest status updates for all projects in an organization
 */
export function useProjects(organizationId: string) {
  const supabase = createClient()

  return useQuery({
    queryKey: projectKeys.list(organizationId),
    queryFn: () => getLatestStatusUpdates(supabase, organizationId),
    enabled: !!organizationId,
  })
}

/**
 * Fetch a single project's details
 */
export function useProject(projectId: string) {
  const supabase = createClient()

  return useQuery({
    queryKey: projectKeys.detail(projectId),
    queryFn: () => getStatusProject(supabase, projectId),
    enabled: !!projectId,
  })
}

/**
 * Fetch RAG status counts for a user
 */
export function useRAGCounts(userId: string) {
  const supabase = createClient()

  return useQuery({
    queryKey: projectKeys.ragCounts(userId),
    queryFn: () => getUserRAGCounts(supabase, userId),
    enabled: !!userId,
  })
}

/**
 * Create a new project
 */
export function useCreateProject() {
  const queryClient = useQueryClient()
  const supabase = createClient()

  return useMutation({
    mutationFn: async (data: {
      name: string
      description?: string
      scope_of_work: string
      organization_id: string
      start_date?: string
      target_end_date?: string
    }) => {
      const { data: project, error } = await supabase
        .from('status_app_projects')
        .insert(data)
        .select()
        .single()

      if (error) throw error
      return project
    },
    onSuccess: (_, variables) => {
      // Invalidate project lists to refetch with new project
      queryClient.invalidateQueries({ queryKey: projectKeys.list(variables.organization_id) })
    },
  })
}

/**
 * Update a project
 */
export function useUpdateProject() {
  const queryClient = useQueryClient()
  const supabase = createClient()

  return useMutation({
    mutationFn: async ({
      id,
      ...data
    }: {
      id: string
      name?: string
      description?: string
      scope_of_work?: string
      status?: string
      target_end_date?: string
    }) => {
      const { data: project, error } = await supabase
        .from('status_app_projects')
        .update(data)
        .eq('id', id)
        .select()
        .single()

      if (error) throw error
      return project
    },
    onSuccess: (project) => {
      // Invalidate specific project detail
      queryClient.invalidateQueries({ queryKey: projectKeys.detail(project.id) })
      // Invalidate project lists
      queryClient.invalidateQueries({ queryKey: projectKeys.lists() })
    },
  })
}
