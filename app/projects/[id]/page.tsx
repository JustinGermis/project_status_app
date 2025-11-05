import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getStatusProject, getStatusUpdates, getRAGTrend } from '@/lib/api'
import {
  StatusTimeline,
  StatusUpdateCard,
  StatusUpdateCardSkeleton,
  RAGBadge,
  CurrentProjectStatus,
  ScopeOfWorkDialog,
} from '@/components/status-app'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, Plus, Calendar } from 'lucide-react'
import Link from 'next/link'
import { format } from 'date-fns'

export const dynamic = 'force-dynamic'

interface PageProps {
  params: Promise<{ id: string }>
}

async function ProjectHeader({ projectId }: { projectId: string }) {
  const supabase = await createClient()

  try {
    const project = await getStatusProject(supabase, projectId)

    if (!project) {
      return null
    }

    return (
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight truncate">
              {project.name}
            </h1>
            {project.description && (
              <p className="text-sm sm:text-base text-muted-foreground mt-2">
                {project.description}
              </p>
            )}
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <ScopeOfWorkDialog
              projectName={project.name}
              scopeOfWork={project.scope_of_work || undefined}
            />
            <Link href={`/projects/${projectId}/update/new`}>
              <Button size="lg" className="w-full sm:w-auto">
                <Plus className="h-4 w-4 mr-2" />
                New Update
              </Button>
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm">
          {project.status && (
            <Badge variant="outline" className="capitalize">
              {project.status.replace('_', ' ')}
            </Badge>
          )}
          {project.start_date && (
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Calendar className="h-4 w-4" />
              <span>Started {format(new Date(project.start_date), 'MMM d, yyyy')}</span>
            </div>
          )}
          {project.target_end_date && (
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Calendar className="h-4 w-4" />
              <span>Target {format(new Date(project.target_end_date), 'MMM d, yyyy')}</span>
            </div>
          )}
        </div>
      </div>
    )
  } catch (error) {
    console.error('Error loading project:', error)
    return null
  }
}

async function CurrentStatus({ projectId }: { projectId: string }) {
  const supabase = await createClient()

  try {
    const project = await getStatusProject(supabase, projectId)
    if (!project) return null

    // Get latest two updates to compare trend
    const updates = await getStatusUpdates(supabase, projectId, {
      includeUnpublished: false,
      limit: 2,
    })

    if (!updates || updates.length === 0) {
      return null // Don't show if no updates yet
    }

    const latestUpdate = updates[0]
    const previousUpdate = updates[1]

    const aiAnalysis = latestUpdate.ai_analysis as any

    return (
      <CurrentProjectStatus
        projectName={project.name}
        currentRagStatus={latestUpdate.rag_status}
        previousRagStatus={previousUpdate?.rag_status}
        lastUpdateText={latestUpdate.update_text}
        lastUpdateDate={latestUpdate.published_at || latestUpdate.created_at}
        timelineAssessment={aiAnalysis?.timeline_assessment}
        activeBlockers={aiAnalysis?.blockers || []}
        activeRisks={aiAnalysis?.risks_identified || []}
        recentAchievements={aiAnalysis?.key_achievements || []}
        scopeChanges={aiAnalysis?.scope_changes_detected || []}
        scopeOfWork={project.scope_of_work || undefined}
        targetEndDate={project.target_end_date || undefined}
        aiAnalysis={aiAnalysis}
      />
    )
  } catch (error) {
    console.error('Error loading current status:', error)
    return null
  }
}

async function ProjectTimeline({ projectId }: { projectId: string }) {
  const supabase = await createClient()

  try {
    const trendData = await getRAGTrend(supabase, projectId, 12)

    if (!trendData || trendData.length === 0) {
      return (
        <Card>
          <CardHeader>
            <CardTitle>Status Timeline</CardTitle>
            <CardDescription>12-week RAG status history</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground text-center py-8">
              No status history available yet
            </p>
          </CardContent>
        </Card>
      )
    }

    // Transform data for timeline component
    const timelineData = trendData.map((point) => ({
      date: point.week_date,
      ragStatus: point.rag_status,
      week_date: point.week_date,
      changed_at: point.changed_at,
    }))

    return (
      <Card>
        <CardHeader>
          <CardTitle>Status Timeline</CardTitle>
          <CardDescription>12-week RAG status history</CardDescription>
        </CardHeader>
        <CardContent>
          <StatusTimeline data={timelineData} />
        </CardContent>
      </Card>
    )
  } catch (error) {
    console.error('Error loading timeline:', error)
    return (
      <Card>
        <CardContent className="py-8 text-center text-destructive">
          <p className="text-sm">Failed to load timeline</p>
        </CardContent>
      </Card>
    )
  }
}

async function ProjectUpdates({ projectId }: { projectId: string }) {
  const supabase = await createClient()

  try {
    const updates = await getStatusUpdates(supabase, projectId, {
      includeUnpublished: false,
      limit: 10,
    })

    if (!updates || updates.length === 0) {
      return (
        <Card>
          <CardHeader>
            <CardTitle>Recent Updates</CardTitle>
            <CardDescription>Latest status updates for this project</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground text-center py-8">
              No updates yet. Create your first status update.
            </p>
          </CardContent>
        </Card>
      )
    }

    return (
      <div className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold">Recent Updates</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Latest status updates for this project
          </p>
        </div>
        <div className="space-y-4">
          {updates.map((update) => (
            <StatusUpdateCard
              key={update.id}
              updateText={update.update_text}
              ragStatus={update.rag_status}
              createdBy={update.created_by_profile}
              publishedAt={update.published_at}
              aiAnalysis={update.ai_analysis as any}
            />
          ))}
        </div>
      </div>
    )
  } catch (error) {
    console.error('Error loading updates:', error)
    return (
      <Card>
        <CardContent className="py-8 text-center text-destructive">
          <p className="text-sm">Failed to load updates</p>
        </CardContent>
      </Card>
    )
  }
}

export default async function ProjectDetailPage({ params }: PageProps) {
  const resolvedParams = await params
  const { id: projectId } = resolvedParams

  // Redirect if trying to access the dynamic route with "new"
  if (projectId === 'new') {
    notFound()
  }

  return (
    <div className="container-responsive py-6 sm:py-8 space-y-6 sm:space-y-8">
      {/* Back Button */}
      <Link href="/projects">
        <Button variant="ghost" size="sm">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Projects
        </Button>
      </Link>

      {/* Project Header */}
      <Suspense fallback={<div className="h-32 animate-pulse bg-muted rounded-lg" />}>
        <ProjectHeader projectId={projectId} />
      </Suspense>

      {/* Current Status - Executive Summary */}
      <Suspense fallback={<div className="h-48 animate-pulse bg-muted rounded-lg" />}>
        <CurrentStatus projectId={projectId} />
      </Suspense>

      {/* Timeline */}
      <Suspense fallback={<div className="h-80 animate-pulse bg-muted rounded-lg" />}>
        <ProjectTimeline projectId={projectId} />
      </Suspense>

      {/* Recent Updates */}
      <Suspense
        fallback={
          <div className="space-y-4">
            <StatusUpdateCardSkeleton />
            <StatusUpdateCardSkeleton />
          </div>
        }
      >
        <ProjectUpdates projectId={projectId} />
      </Suspense>
    </div>
  )
}
