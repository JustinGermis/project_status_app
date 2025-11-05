import { Suspense } from 'react'
import { createClient } from '@/lib/supabase/server'
import { getLatestStatusUpdates, getUserRAGCounts } from '@/lib/api'
import { ProjectCard, ProjectCardSkeleton } from '@/components/status-app'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Plus } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

export const dynamic = 'force-dynamic'

async function ProjectsList({ organizationId }: { organizationId: string }) {
  const supabase = await createClient()

  try {
    const latestUpdates = await getLatestStatusUpdates(supabase, organizationId)

    if (!latestUpdates || latestUpdates.length === 0) {
      return (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-muted-foreground mb-4">No projects found</p>
            <Link href="/projects/new">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Create First Project
              </Button>
            </Link>
          </CardContent>
        </Card>
      )
    }

    return (
      <div className="grid gap-4 sm:gap-6 grid-cols-1 lg:grid-cols-2">
        {latestUpdates.map((project) => (
          <ProjectCard
            key={project.project_id}
            id={project.project_id}
            name={project.project_name}
            status={project.project_status}
            ragStatus={project.latest_rag}
            lastUpdated={project.last_updated}
            updatedBy={project.created_by_name}
          />
        ))}
      </div>
    )
  } catch (error) {
    console.error('Error loading projects:', error)
    return (
      <Card>
        <CardContent className="py-12 text-center text-destructive">
          <p>Failed to load projects. Please try again.</p>
        </CardContent>
      </Card>
    )
  }
}

async function RAGSummary({ userId }: { userId: string }) {
  const supabase = await createClient()

  try {
    const counts = await getUserRAGCounts(supabase, userId)

    return (
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs sm:text-sm">Total Projects</CardDescription>
            <CardTitle className="text-2xl sm:text-3xl">
              {counts.red_count + counts.amber_count + counts.green_count + counts.no_update_count}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-l-4 border-l-[hsl(var(--rag-green))]">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs sm:text-sm">On Track</CardDescription>
            <CardTitle className="text-2xl sm:text-3xl text-[hsl(var(--rag-green))]">
              {counts.green_count}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-l-4 border-l-[hsl(var(--rag-amber))]">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs sm:text-sm">At Risk</CardDescription>
            <CardTitle className="text-2xl sm:text-3xl text-[hsl(var(--rag-amber))]">
              {counts.amber_count}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-l-4 border-l-[hsl(var(--rag-red))]">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs sm:text-sm">Critical</CardDescription>
            <CardTitle className="text-2xl sm:text-3xl text-[hsl(var(--rag-red))]">
              {counts.red_count}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>
    )
  } catch (error) {
    console.error('Error loading RAG summary:', error)
    return null
  }
}

export default async function ProjectsPage() {
  const supabase = await createClient()

  // Get current user
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return (
      <div className="container-responsive py-8">
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">Please sign in to view projects</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Get user's first organization (in a real app, you'd have org selection)
  const { data: userOrgs } = await supabase.rpc('get_user_organizations', { user_id: user.id })
  const organizationId = userOrgs?.[0]

  if (!organizationId) {
    return (
      <div className="container-responsive py-8">
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">No organization found. Please create or join an organization first.</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container-responsive py-6 sm:py-8 space-y-6 sm:space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Projects</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">
            Track project status and health at a glance
          </p>
        </div>
        <Link href="/projects/new">
          <Button size="lg" className="w-full sm:w-auto">
            <Plus className="h-4 w-4 mr-2" />
            New Project
          </Button>
        </Link>
      </div>

      {/* RAG Summary */}
      <Suspense fallback={<div className="h-24 animate-pulse bg-muted rounded-lg" />}>
        <RAGSummary userId={user.id} />
      </Suspense>

      {/* Projects List */}
      <Suspense
        fallback={
          <div className="grid gap-4 sm:gap-6 grid-cols-1 lg:grid-cols-2">
            <ProjectCardSkeleton />
            <ProjectCardSkeleton />
            <ProjectCardSkeleton />
            <ProjectCardSkeleton />
          </div>
        }
      >
        <ProjectsList organizationId={organizationId} />
      </Suspense>
    </div>
  )
}
