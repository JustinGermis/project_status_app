'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { createStatusProject } from '@/lib/api'

export default function NewProjectPage() {
  // Force rebuild
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [scopeOfWork, setScopeOfWork] = useState('')
  const [startDate, setStartDate] = useState('')
  const [targetEndDate, setTargetEndDate] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [organizationId, setOrganizationId] = useState<string | null>(null)
  const [isLoadingOrg, setIsLoadingOrg] = useState(true)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    async function loadOrganization() {
      try {
        const { data: { user } } = await supabase.auth.getUser()

        if (!user) {
          router.push('/auth/login')
          return
        }

        const { data: userOrgs } = await supabase.rpc('get_user_organizations', { user_id: user.id })
        const orgId = userOrgs?.[0]

        if (!orgId) {
          setError('No organization found. Please create or join an organization first.')
          setIsLoadingOrg(false)
          return
        }

        setOrganizationId(orgId)
        setIsLoadingOrg(false)
      } catch (err) {
        console.error('Error loading organization:', err)
        setError('Failed to load organization')
        setIsLoadingOrg(false)
      }
    }

    loadOrganization()
  }, [supabase, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    if (!organizationId) {
      setError('No organization available')
      setIsLoading(false)
      return
    }

    try {
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        setError('You must be logged in to create a project')
        setIsLoading(false)
        return
      }

      const project = await createStatusProject(supabase, {
        name,
        description: description || null,
        scope_of_work: scopeOfWork,
        organization_id: organizationId,
        start_date: startDate || null,
        target_end_date: targetEndDate || null,
        created_by: user.id,
        status: 'active',
      })

      // Redirect to the new project's page
      router.push(`/projects/${project.id}`)
    } catch (err: any) {
      console.error('Error creating project:', err)
      setError(err.message || 'Failed to create project')
      setIsLoading(false)
    }
  }

  if (isLoadingOrg) {
    return (
      <div className="container-responsive py-6 sm:py-8">
        <Card>
          <CardContent className="py-12 text-center">
            <div className="flex items-center justify-center space-x-2">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
              <span className="text-muted-foreground">Loading...</span>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (error && !organizationId) {
    return (
      <div className="container-responsive py-6 sm:py-8">
        <Link href="/projects">
          <Button variant="ghost" size="sm" className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Projects
          </Button>
        </Link>
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-destructive mb-4">{error}</p>
            <Link href="/projects">
              <Button>Go to Projects</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container-responsive py-6 sm:py-8 max-w-3xl mx-auto">
      {/* Back Button */}
      <Link href="/projects">
        <Button variant="ghost" size="sm" className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Projects
        </Button>
      </Link>

      {/* Form Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Create New Project</CardTitle>
          <CardDescription>
            Add a new project to track status updates and health
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">
                Project Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name"
                type="text"
                placeholder="Enter project name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Brief description of the project (optional)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={isLoading}
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="scopeOfWork">
                Scope of Work <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="scopeOfWork"
                placeholder="Detailed scope of work - this will be used by AI to analyze status updates"
                value={scopeOfWork}
                onChange={(e) => setScopeOfWork(e.target.value)}
                required
                disabled={isLoading}
                rows={6}
              />
              <p className="text-xs text-muted-foreground">
                Provide detailed project scope. This will be used to assess status updates against objectives.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="startDate">Start Date</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  disabled={isLoading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="targetEndDate">Target End Date</Label>
                <Input
                  id="targetEndDate"
                  type="date"
                  value={targetEndDate}
                  onChange={(e) => setTargetEndDate(e.target.value)}
                  disabled={isLoading}
                />
              </div>
            </div>

            {error && (
              <div className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-md p-3">
                {error}
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <Button type="submit" className="flex-1" disabled={isLoading}>
                {isLoading ? (
                  <div className="flex items-center space-x-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current"></div>
                    <span>Creating...</span>
                  </div>
                ) : (
                  'Create Project'
                )}
              </Button>
              <Link href="/projects">
                <Button type="button" variant="outline" disabled={isLoading}>
                  Cancel
                </Button>
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
