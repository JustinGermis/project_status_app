'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'
import { getStatusUpdates, getRAGTrend } from '@/lib/api'
import { projectKeys } from './use-projects'

// Query keys for status updates
export const statusUpdateKeys = {
  all: ['status-updates'] as const,
  lists: () => [...statusUpdateKeys.all, 'list'] as const,
  list: (projectId: string) => [...statusUpdateKeys.lists(), projectId] as const,
  timelines: () => [...statusUpdateKeys.all, 'timeline'] as const,
  timeline: (projectId: string, weeks: number) => [...statusUpdateKeys.timelines(), projectId, weeks] as const,
}

/**
 * Fetch status updates for a project
 */
export function useStatusUpdates(projectId: string, options?: { includeUnpublished?: boolean; limit?: number }) {
  const supabase = createClient()

  return useQuery({
    queryKey: [...statusUpdateKeys.list(projectId), options],
    queryFn: () => getStatusUpdates(supabase, projectId, options),
    enabled: !!projectId,
  })
}

/**
 * Fetch RAG timeline data for a project
 */
export function useRAGTrend(projectId: string, weeks: number = 12) {
  const supabase = createClient()

  return useQuery({
    queryKey: statusUpdateKeys.timeline(projectId, weeks),
    queryFn: () => getRAGTrend(supabase, projectId, weeks),
    enabled: !!projectId,
  })
}

/**
 * Generate AI status update
 */
export function useGenerateStatus() {
  return useMutation({
    mutationFn: async (data: {
      projectId: string
      transcript: string
      previousResponseId?: string
    }) => {
      const response = await fetch('/api/generate-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to generate status update')
      }

      return response.json()
    },
  })
}

/**
 * Publish a status update
 */
export function usePublishStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: {
      projectId: string
      updateText: string
      transcript: string
      ragStatus: 'red' | 'amber' | 'green'
      aiAnalysis: any
      previousResponseId?: string
    }) => {
      const response = await fetch('/api/publish-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to publish status update')
      }

      return response.json()
    },
    onSuccess: (_, variables) => {
      // Invalidate status updates for this project
      queryClient.invalidateQueries({ queryKey: statusUpdateKeys.list(variables.projectId) })
      // Invalidate timeline data
      queryClient.invalidateQueries({ queryKey: statusUpdateKeys.timelines() })
      // Invalidate project detail (for latest RAG status)
      queryClient.invalidateQueries({ queryKey: projectKeys.detail(variables.projectId) })
      // Invalidate project lists (for updated RAG)
      queryClient.invalidateQueries({ queryKey: projectKeys.lists() })
      // Invalidate RAG counts
      queryClient.invalidateQueries({ queryKey: projectKeys.all })
    },
  })
}

/**
 * Add a comment to a status update
 */
export function useAddComment() {
  const queryClient = useQueryClient()
  const supabase = createClient()

  return useMutation({
    mutationFn: async (data: {
      statusUpdateId: string
      commentText: string
    }) => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      const { data: comment, error } = await supabase
        .from('status_app_comments')
        .insert({
          status_update_id: data.statusUpdateId,
          comment_text: data.commentText,
          created_by: user.id,
        })
        .select()
        .single()

      if (error) throw error
      return comment
    },
    onSuccess: (_, variables) => {
      // Invalidate status updates to refetch with new comment
      queryClient.invalidateQueries({ queryKey: statusUpdateKeys.all })
    },
  })
}
