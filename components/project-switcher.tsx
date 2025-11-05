'use client'

import { useState, useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { createClient } from '@/lib/supabase/client'
import { FolderKanban, Search, Plus } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

interface Project {
  id: string
  name: string
  status: string
}

export function ProjectSwitcher() {
  const router = useRouter()
  const pathname = usePathname()
  const supabase = createClient()

  const [open, setOpen] = useState(false)
  const [projects, setProjects] = useState<Project[]>([])
  const [filteredProjects, setFilteredProjects] = useState<Project[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [currentProject, setCurrentProject] = useState<Project | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    loadProjects()
  }, [])

  useEffect(() => {
    // Extract project ID from pathname
    const match = pathname.match(/\/projects\/([^\/]+)/)
    if (match && match[1] !== 'new') {
      const projectId = match[1]
      const project = projects.find(p => p.id === projectId)
      if (project) {
        setCurrentProject(project)
      }
    } else {
      setCurrentProject(null)
    }
  }, [pathname, projects])

  useEffect(() => {
    const filtered = projects.filter(project =>
      project.name.toLowerCase().includes(searchQuery.toLowerCase())
    )
    setFilteredProjects(filtered)
  }, [searchQuery, projects])

  async function loadProjects() {
    try {
      const { data, error } = await supabase
        .from('status_app_projects')
        .select('id, name, status')
        .order('name')

      if (error) throw error
      setProjects(data || [])
      setFilteredProjects(data || [])
    } catch (error) {
      console.error('Error loading projects:', error)
    } finally {
      setIsLoading(false)
    }
  }

  function handleProjectSelect(project: Project) {
    // Determine where to navigate based on current path
    if (pathname.includes('/update/new')) {
      // If on new update page, go to that project's new update page
      router.push(`/projects/${project.id}/update/new`)
    } else {
      // Otherwise go to project detail page
      router.push(`/projects/${project.id}`)
    }
    setOpen(false)
    setSearchQuery('')
  }

  function handleNewProject() {
    router.push('/projects/new')
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="flex items-center gap-2 min-w-[200px] justify-start"
        >
          <FolderKanban className="h-4 w-4" />
          <span className="truncate">
            {currentProject ? currentProject.name : 'Select Project'}
          </span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Switch Project</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search projects..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
              autoFocus
            />
          </div>

          <div className="max-h-[400px] overflow-y-auto space-y-1">
            {isLoading ? (
              <div className="text-center py-8 text-sm text-muted-foreground">
                Loading projects...
              </div>
            ) : filteredProjects.length === 0 ? (
              <div className="text-center py-8 text-sm text-muted-foreground">
                No projects found
              </div>
            ) : (
              filteredProjects.map((project) => (
                <button
                  key={project.id}
                  onClick={() => handleProjectSelect(project)}
                  className={`w-full flex items-center justify-between p-3 rounded-md text-left transition-colors hover:bg-secondary ${
                    currentProject?.id === project.id ? 'bg-secondary' : ''
                  }`}
                >
                  <span className="font-medium truncate">{project.name}</span>
                  <Badge variant="outline" className="ml-2 capitalize text-xs">
                    {project.status.replace('_', ' ')}
                  </Badge>
                </button>
              ))
            )}
          </div>

          <div className="pt-2 border-t">
            <Button
              variant="outline"
              className="w-full"
              onClick={handleNewProject}
            >
              <Plus className="h-4 w-4 mr-2" />
              Create New Project
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
