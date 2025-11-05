import { Suspense } from 'react'
import { createClient } from '@/lib/supabase/server'
import { getRiskSummary, getRiskProjects } from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { RAGBadge } from '@/components/status-app'
import { AlertTriangle, Clock, AlertCircle, TrendingDown } from 'lucide-react'
import Link from 'next/link'
import { format } from 'date-fns'

export const dynamic = 'force-dynamic'

// Risk project interface
interface RiskProject {
  project_id: string
  project_name: string
  rag_status: 'red' | 'amber' | 'green'
  last_update: string
  risks_identified: any[] // JSONB array
  blockers: any[] // JSONB array
  scope_changes: any[] // JSONB array
  days_since_update: number
}

async function RiskSummaryStats() {
  const supabase = await createClient()

  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return null

    const { data: userOrgs } = await supabase.rpc('get_user_organizations', { user_id: user.id })
    const organizationId = userOrgs?.[0]
    if (!organizationId) return null

    const summary = await getRiskSummary(supabase, organizationId)

    if (!summary) return null

    const criticalCount = summary.critical_projects || 0
    const totalAtRisk = (summary.critical_projects || 0) + (summary.at_risk_projects || 0)
    const staleUpdates = summary.stale_updates || 0
    const totalBlockers = summary.active_blockers || 0

    return (
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Card className="border-l-4 border-l-destructive">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-destructive" />
              <CardDescription className="text-xs sm:text-sm">Critical Projects</CardDescription>
            </div>
            <CardTitle className="text-2xl sm:text-3xl text-destructive">{criticalCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-l-4 border-l-[hsl(var(--rag-amber))]">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[hsl(var(--rag-amber))]" />
              <CardDescription className="text-xs sm:text-sm">At Risk</CardDescription>
            </div>
            <CardTitle className="text-2xl sm:text-3xl text-[hsl(var(--rag-amber))]">
              {totalAtRisk}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-l-4 border-l-muted">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <CardDescription className="text-xs sm:text-sm">Stale Updates</CardDescription>
            </div>
            <CardTitle className="text-2xl sm:text-3xl">{staleUpdates}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-l-4 border-l-muted">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-muted-foreground" />
              <CardDescription className="text-xs sm:text-sm">Active Blockers</CardDescription>
            </div>
            <CardTitle className="text-2xl sm:text-3xl">{totalBlockers}</CardTitle>
          </CardHeader>
        </Card>
      </div>
    )
  } catch (error) {
    console.error('Error loading risk summary stats:', error)
    return null
  }
}

async function CriticalProjects() {
  const supabase = await createClient()

  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return null

    const { data: userOrgs } = await supabase.rpc('get_user_organizations', { user_id: user.id })
    const organizationId = userOrgs?.[0]
    if (!organizationId) return null

    const riskData = await getRiskProjects(supabase, organizationId)
    const criticalProjects = riskData.filter((p: any) => p.rag_status === 'red')

    if (criticalProjects.length === 0) {
      return (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">No critical projects</p>
          </CardContent>
        </Card>
      )
    }

    return (
      <div className="space-y-4">
        {criticalProjects.map((project) => (
          <Card key={project.project_id} className="border-l-4 border-l-destructive">
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-lg truncate">{project.project_name}</CardTitle>
                    <RAGBadge status={project.rag_status} size="sm" />
                  </div>
                  <CardDescription className="mt-1.5">
                    Last updated {format(new Date(project.last_update), 'MMM d, yyyy')}
                    {project.days_since_update > 7 && (
                      <Badge variant="outline" className="ml-2 text-destructive">
                        {project.days_since_update} days ago
                      </Badge>
                    )}
                  </CardDescription>
                </div>
                <Link href={`/projects/${project.project_id}`}>
                  <Button size="sm">View Project</Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {project.risks_identified && project.risks_identified.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-destructive mb-2 flex items-center gap-1.5">
                    <AlertTriangle className="h-4 w-4" />
                    Risks Identified
                  </h4>
                  <ul className="text-sm space-y-1 list-disc list-inside text-muted-foreground">
                    {project.risks_identified.map((risk, idx) => (
                      <li key={idx}>{risk}</li>
                    ))}
                  </ul>
                </div>
              )}
              {project.blockers && project.blockers.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-destructive mb-2 flex items-center gap-1.5">
                    <AlertCircle className="h-4 w-4" />
                    Blockers
                  </h4>
                  <ul className="text-sm space-y-1 list-disc list-inside text-muted-foreground">
                    {project.blockers.map((blocker, idx) => (
                      <li key={idx}>{blocker}</li>
                    ))}
                  </ul>
                </div>
              )}
              {project.scope_changes && project.scope_changes.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5">
                    <TrendingDown className="h-4 w-4" />
                    Scope Changes
                  </h4>
                  <ul className="text-sm space-y-1 list-disc list-inside text-muted-foreground">
                    {project.scope_changes.map((change, idx) => (
                      <li key={idx}>{change}</li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    )
  } catch (error) {
    console.error('Error loading critical projects:', error)
    return (
      <Card>
        <CardContent className="py-12 text-center text-destructive">
          <p className="text-sm">Failed to load critical projects</p>
        </CardContent>
      </Card>
    )
  }
}

async function AtRiskProjects() {
  const supabase = await createClient()

  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return null

    const { data: userOrgs } = await supabase.rpc('get_user_organizations', { user_id: user.id })
    const organizationId = userOrgs?.[0]
    if (!organizationId) return null

    const riskData = await getRiskProjects(supabase, organizationId)
    const atRiskProjects = riskData.filter((p: any) => p.rag_status === 'amber')

    if (atRiskProjects.length === 0) {
      return (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">No projects at risk</p>
          </CardContent>
        </Card>
      )
    }

    return (
      <div className="space-y-4">
        {atRiskProjects.map((project) => (
          <Card key={project.project_id} className="border-l-4 border-l-[hsl(var(--rag-amber))]">
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-lg truncate">{project.project_name}</CardTitle>
                    <RAGBadge status={project.rag_status} size="sm" />
                  </div>
                  <CardDescription className="mt-1.5">
                    Last updated {format(new Date(project.last_update), 'MMM d, yyyy')}
                  </CardDescription>
                </div>
                <Link href={`/projects/${project.project_id}`}>
                  <Button size="sm" variant="outline">View Project</Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {project.risks_identified && project.risks_identified.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-[hsl(var(--rag-amber))] mb-2 flex items-center gap-1.5">
                    <AlertTriangle className="h-4 w-4" />
                    Risks
                  </h4>
                  <ul className="text-sm space-y-1 list-disc list-inside text-muted-foreground">
                    {project.risks_identified.slice(0, 3).map((risk, idx) => (
                      <li key={idx}>{risk}</li>
                    ))}
                  </ul>
                </div>
              )}
              {project.blockers && project.blockers.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-[hsl(var(--rag-amber))] mb-2 flex items-center gap-1.5">
                    <AlertCircle className="h-4 w-4" />
                    Blockers
                  </h4>
                  <ul className="text-sm space-y-1 list-disc list-inside text-muted-foreground">
                    {project.blockers.slice(0, 3).map((blocker, idx) => (
                      <li key={idx}>{blocker}</li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    )
  } catch (error) {
    console.error('Error loading at-risk projects:', error)
    return (
      <Card>
        <CardContent className="py-12 text-center text-destructive">
          <p className="text-sm">Failed to load at-risk projects</p>
        </CardContent>
      </Card>
    )
  }
}

export default async function RisksPage() {
  return (
    <div className="container-responsive py-6 sm:py-8 space-y-6 sm:space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Risk Dashboard</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">
            Executive view of projects needing attention
          </p>
        </div>
        <Link href="/projects">
          <Button variant="outline">All Projects</Button>
        </Link>
      </div>

      {/* Stats Summary */}
      <Suspense fallback={<div className="h-24 animate-pulse bg-muted rounded-lg" />}>
        <RiskSummaryStats />
      </Suspense>

      {/* Critical Projects */}
      <div className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold text-destructive flex items-center gap-2">
            <AlertCircle className="h-5 w-5" />
            Critical Projects
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Projects in critical status requiring immediate attention
          </p>
        </div>
        <Suspense fallback={<div className="h-48 animate-pulse bg-muted rounded-lg" />}>
          <CriticalProjects />
        </Suspense>
      </div>

      {/* At Risk Projects */}
      <div className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold text-[hsl(var(--rag-amber))] flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            Projects At Risk
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Projects with identified risks or concerns
          </p>
        </div>
        <Suspense fallback={<div className="h-48 animate-pulse bg-muted rounded-lg" />}>
          <AtRiskProjects />
        </Suspense>
      </div>
    </div>
  )
}
