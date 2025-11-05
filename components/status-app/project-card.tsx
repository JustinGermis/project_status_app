"use client"

import * as React from "react"
import Link from "next/link"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { RAGBadge } from "./rag-badge"
import { Enums } from "@/lib/database.types"
import { formatDistanceToNow } from "date-fns"
import { cn } from "@/lib/utils/cn"

type RAGStatus = Enums<"rag_status">
type ProjectStatus = Enums<"status_app_project_status">

interface ProjectCardProps {
  id: string
  name: string
  description?: string | null
  status: ProjectStatus | null
  ragStatus?: RAGStatus | null
  lastUpdated?: string | null
  updatedBy?: string | null
  className?: string
}

export function ProjectCard({
  id,
  name,
  description,
  status,
  ragStatus,
  lastUpdated,
  updatedBy,
  className,
}: ProjectCardProps) {
  return (
    <Link href={`/projects/${id}`} className="block">
      <Card
        className={cn(
          "transition-all hover:shadow-md hover:border-primary/50 cursor-pointer",
          className
        )}
      >
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div className="flex-1 min-w-0">
              <CardTitle className="truncate">{name}</CardTitle>
              {description && (
                <CardDescription className="mt-1.5 line-clamp-2">
                  {description}
                </CardDescription>
              )}
            </div>
            {ragStatus && (
              <div className="flex-shrink-0">
                <RAGBadge status={ragStatus} />
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-xs sm:text-sm text-muted-foreground">
            {status && (
              <div className="flex items-center gap-1.5">
                <span className="font-medium">Status:</span>
                <span className="capitalize">{status.replace('_', ' ')}</span>
              </div>
            )}
            {lastUpdated && (
              <div className="flex items-center gap-1.5">
                <span className="font-medium">Updated:</span>
                <span>{formatDistanceToNow(new Date(lastUpdated), { addSuffix: true })}</span>
              </div>
            )}
            {updatedBy && (
              <div className="flex items-center gap-1.5 sm:ml-auto">
                <span className="font-medium">By:</span>
                <span className="truncate">{updatedBy}</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}

// Skeleton loader for project cards
export function ProjectCardSkeleton() {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="flex-1 space-y-2">
            <div className="h-6 w-3/4 bg-muted animate-pulse rounded" />
            <div className="h-4 w-full bg-muted animate-pulse rounded" />
          </div>
          <div className="h-6 w-24 bg-muted animate-pulse rounded-full" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row gap-2 sm:gap-4">
          <div className="h-4 w-32 bg-muted animate-pulse rounded" />
          <div className="h-4 w-40 bg-muted animate-pulse rounded" />
        </div>
      </CardContent>
    </Card>
  )
}
