"use client"

import * as React from "react"
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card"
import { RAGBadge } from "./rag-badge"
import { Enums } from "@/lib/database.types"
import { formatDistanceToNow } from "date-fns"
import { cn } from "@/lib/utils/cn"
import { MessageSquare } from "lucide-react"

type RAGStatus = Enums<"rag_status">

interface AIAnalysis {
  timeline_assessment?: string
  scope_changes_detected?: string[]
  risks_identified?: string[]
  key_achievements?: string[]
  blockers?: string[]
}

interface StatusUpdateCardProps {
  updateText: string
  ragStatus: RAGStatus
  createdBy?: {
    full_name: string | null
    avatar_url: string | null
  } | null
  publishedAt?: string | null
  aiAnalysis?: AIAnalysis | null
  commentCount?: number
  onViewComments?: () => void
  className?: string
}

export function StatusUpdateCard({
  updateText,
  ragStatus,
  createdBy,
  publishedAt,
  aiAnalysis,
  commentCount,
  onViewComments,
  className,
}: StatusUpdateCardProps) {
  const [expanded, setExpanded] = React.useState(false)
  const hasLongContent = updateText.length > 300

  return (
    <Card className={cn("", className)}>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            {createdBy?.avatar_url ? (
              <img
                src={createdBy.avatar_url}
                alt={createdBy.full_name || "User"}
                className="h-10 w-10 rounded-full flex-shrink-0"
              />
            ) : (
              <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                <span className="text-sm font-medium">
                  {createdBy?.full_name?.charAt(0) || "?"}
                </span>
              </div>
            )}
            <div className="flex-1 min-w-0">
              <CardTitle className="text-base sm:text-lg">
                {createdBy?.full_name || "Unknown User"}
              </CardTitle>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                {publishedAt
                  ? formatDistanceToNow(new Date(publishedAt), { addSuffix: true })
                  : "Draft"}
              </p>
            </div>
          </div>
          <RAGBadge status={ragStatus} className="flex-shrink-0" />
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Update Text */}
        <div className="prose prose-sm max-w-none">
          <p className={cn(!expanded && hasLongContent && "line-clamp-4")}>
            {updateText}
          </p>
          {hasLongContent && (
            <button
              onClick={() => setExpanded(!expanded)}
              className="text-sm text-primary hover:underline mt-2"
            >
              {expanded ? "Show less" : "Read more"}
            </button>
          )}
        </div>

        {/* AI Analysis */}
        {aiAnalysis && (
          <div className="space-y-3 pt-3 border-t">
            {aiAnalysis.key_achievements && aiAnalysis.key_achievements.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold mb-1.5">Key Achievements</h4>
                <ul className="text-sm space-y-1 list-disc list-inside text-muted-foreground">
                  {aiAnalysis.key_achievements.map((achievement, idx) => (
                    <li key={idx}>{achievement}</li>
                  ))}
                </ul>
              </div>
            )}

            {aiAnalysis.risks_identified && aiAnalysis.risks_identified.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold mb-1.5 text-[hsl(var(--rag-red))]">
                  Risks Identified
                </h4>
                <ul className="text-sm space-y-1 list-disc list-inside text-muted-foreground">
                  {aiAnalysis.risks_identified.map((risk, idx) => (
                    <li key={idx}>{risk}</li>
                  ))}
                </ul>
              </div>
            )}

            {aiAnalysis.blockers && aiAnalysis.blockers.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold mb-1.5 text-[hsl(var(--rag-amber))]">
                  Blockers
                </h4>
                <ul className="text-sm space-y-1 list-disc list-inside text-muted-foreground">
                  {aiAnalysis.blockers.map((blocker, idx) => (
                    <li key={idx}>{blocker}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </CardContent>

      {commentCount !== undefined && commentCount > 0 && onViewComments && (
        <CardFooter>
          <button
            onClick={onViewComments}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors"
          >
            <MessageSquare className="h-4 w-4" />
            <span>
              {commentCount} {commentCount === 1 ? "comment" : "comments"}
            </span>
          </button>
        </CardFooter>
      )}
    </Card>
  )
}

// Skeleton loader
export function StatusUpdateCardSkeleton() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-full bg-muted animate-pulse" />
          <div className="flex-1 space-y-2">
            <div className="h-5 w-32 bg-muted animate-pulse rounded" />
            <div className="h-4 w-24 bg-muted animate-pulse rounded" />
          </div>
          <div className="h-6 w-24 bg-muted animate-pulse rounded-full" />
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="h-4 w-full bg-muted animate-pulse rounded" />
        <div className="h-4 w-full bg-muted animate-pulse rounded" />
        <div className="h-4 w-3/4 bg-muted animate-pulse rounded" />
      </CardContent>
    </Card>
  )
}
