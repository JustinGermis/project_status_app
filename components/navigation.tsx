'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils/cn'
import { LayoutDashboard, AlertTriangle, FolderKanban, Users } from 'lucide-react'
import { ProjectSwitcher } from './project-switcher'

const navItems = [
  {
    title: 'Projects',
    href: '/projects',
    icon: FolderKanban,
  },
  {
    title: 'Risk Dashboard',
    href: '/risks',
    icon: AlertTriangle,
  },
  {
    title: 'Team',
    href: '/team',
    icon: Users,
  },
]

export function Navigation() {
  const pathname = usePathname()

  return (
    <nav className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container-responsive">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/projects" className="flex items-center gap-2">
              <LayoutDashboard className="h-6 w-6" />
              <span className="text-lg font-semibold hidden sm:inline-block">Status App</span>
            </Link>
            <div className="flex items-center gap-1">
              {navItems.map((item) => {
                const isActive = pathname.startsWith(item.href)
                const Icon = item.icon
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      'flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-secondary text-secondary-foreground'
                        : 'text-muted-foreground hover:bg-secondary/50 hover:text-foreground'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="hidden sm:inline-block">{item.title}</span>
                  </Link>
                )
              })}
            </div>
          </div>
          {pathname.includes('/projects/') && (
            <ProjectSwitcher />
          )}
        </div>
      </div>
    </nav>
  )
}
