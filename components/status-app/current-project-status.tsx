"use client"

import * as React from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { RAGBadge } from "./rag-badge"
import {
  TrendingUp,
  TrendingDown,
  Minus,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  ChevronDown,
  ChevronUp,
  FileText,
} from "lucide-react"
import { format, differenceInDays } from "date-fns"
import { cn } from "@/lib/utils/cn"
import { Enums } from "@/lib/database.types"

type RAGStatus = Enums<"rag_status">

interface AIAnalysis {
  timeline_assessment?: string
  scope_changes_detected?: string[]
  risks_identified?: string[]
  key_achievements?: string[]
  blockers?: string[]
}

interface CurrentProjectStatusProps {
  projectName: string
  currentRagStatus: RAGStatus
  previousRagStatus?: RAGStatus
  lastUpdateText: string
  lastUpdateDate: string
  timelineAssessment?: string
  activeBlockers?: string[]
  activeRisks?: string[]
  recentAchievements?: string[]
  scopeChanges?: string[]
  scopeOfWork?: string
  targetEndDate?: string
  aiAnalysis?: AIAnalysis
  className?: string
}

function getTrendIndicator(current: RAGStatus, previous?: RAGStatus) {
  if (!previous) return null

  const statusValue = { red: 1, amber: 2, green: 3 }
  const currentVal = statusValue[current]
  const previousVal = statusValue[previous]

  if (currentVal > previousVal) {
    return { icon: TrendingUp, label: "Improving", color: "text-[hsl(var(--rag-green))]" }
  } else if (currentVal < previousVal) {
    return { icon: TrendingDown, label: "Declining", color: "text-destructive" }
  } else {
    return { icon: Minus, label: "Stable", color: "text-muted-foreground" }
  }
}

function getTimelineHealth(targetEndDate?: string) {
  if (!targetEndDate) return null

  const today = new Date()
  const target = new Date(targetEndDate)
  const daysUntil = differenceInDays(target, today)

  if (daysUntil < 0) {
    return {
      label: `${Math.abs(daysUntil)} days overdue`,
      variant: "destructive" as const,
    }
  } else if (daysUntil <= 7) {
    return {
      label: `${daysUntil} days until target`,
      variant: "warning" as const,
    }
  } else {
    return {
      label: `Target: ${format(target, "MMM d, yyyy")}`,
      variant: "default" as const,
    }
  }
}

export function CurrentProjectStatus({
  projectName,
  currentRagStatus,
  previousRagStatus,
  lastUpdateText,
  lastUpdateDate,
  timelineAssessment,
  activeBlockers = [],
  activeRisks = [],
  recentAchievements = [],
  scopeChanges = [],
  scopeOfWork,
  targetEndDate,
  aiAnalysis,
  className,
}: CurrentProjectStatusProps) {
  const [isExpanded, setIsExpanded] = React.useState(false)
  const [showScopeOfWork, setShowScopeOfWork] = React.useState(false)
  const trend = getTrendIndicator(currentRagStatus, previousRagStatus)
  const timeline = getTimelineHealth(targetEndDate)

  // Show full summary text for executives
  const summaryText = lastUpdateText

  return (
    <Card className={cn("border-l-4",
      currentRagStatus === "red" && "border-l-destructive",
      currentRagStatus === "amber" && "border-l-[hsl(var(--rag-amber))]",
      currentRagStatus === "green" && "border-l-[hsl(var(--rag-green))]",
      className
    )}>
      <CardContent className="pt-6 space-y-4">
        {/* Header: RAG Status + Trend */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <RAGBadge status={currentRagStatus} size="lg" />
            {trend && (
              <div className={cn("flex items-center gap-1.5 text-sm", trend.color)}>
                <trend.icon className="h-4 w-4" />
                <span>{trend.label}</span>
              </div>
            )}
          </div>
          <div className="text-sm text-muted-foreground text-right">
            Updated {format(new Date(lastUpdateDate), "MMM d, h:mm a")}
          </div>
        </div>

        {/* Executive Summary */}
        <div className="space-y-3">
          <p className="text-sm leading-relaxed">
            {summaryText}
          </p>

          {/* Quick Stats */}
          <div className="flex flex-wrap gap-3 text-sm">
            {timeline && (
              <Badge
                variant={timeline.variant === "destructive" ? "destructive" : "outline"}
                className={cn(
                  "flex items-center gap-1.5",
                  timeline.variant === "warning" && "border-[hsl(var(--rag-amber))] text-[hsl(var(--rag-amber))]"
                )}
              >
                <Calendar className="h-3 w-3" />
                {timeline.label}
              </Badge>
            )}

            {activeBlockers.length > 0 && (
              <Badge variant="destructive" className="flex items-center gap-1.5">
                <AlertCircle className="h-3 w-3" />
                {activeBlockers.length} Active Blocker{activeBlockers.length !== 1 ? "s" : ""}
              </Badge>
            )}

            {activeRisks.length > 0 && (
              <Badge
                variant="outline"
                className="flex items-center gap-1.5 border-[hsl(var(--rag-amber))] text-[hsl(var(--rag-amber))]"
              >
                <AlertTriangle className="h-3 w-3" />
                {activeRisks.length} Active Risk{activeRisks.length !== 1 ? "s" : ""}
              </Badge>
            )}

            {recentAchievements.length > 0 && (
              <Badge
                variant="outline"
                className="flex items-center gap-1.5 border-[hsl(var(--rag-green))] text-[hsl(var(--rag-green))]"
              >
                <CheckCircle2 className="h-3 w-3" />
                {recentAchievements.length} Recent Win{recentAchievements.length !== 1 ? "s" : ""}
              </Badge>
            )}

            {scopeChanges.length > 0 && (
              <Badge variant="destructive" className="flex items-center gap-1.5">
                <FileText className="h-3 w-3" />
                {scopeChanges.length} Scope Change{scopeChanges.length !== 1 ? "s" : ""}
              </Badge>
            )}
          </div>
        </div>

        {/* Expand/Collapse Details */}
        {(activeBlockers.length > 0 || activeRisks.length > 0 || recentAchievements.length > 0 || scopeChanges.length > 0) && (
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              className="w-full"
            >
              {isExpanded ? (
                <>
                  <ChevronUp className="h-4 w-4 mr-2" />
                  Hide Details
                </>
              ) : (
                <>
                  <ChevronDown className="h-4 w-4 mr-2" />
                  View Details
                </>
              )}
            </Button>

            {isExpanded && (
              <div className="space-y-4 pt-2 border-t">
                {timelineAssessment && (
                  <div>
                    <h4 className="text-sm font-semibold mb-2">Timeline Assessment</h4>
                    <p className="text-sm text-muted-foreground">{timelineAssessment}</p>
                  </div>
                )}

                {activeBlockers.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-destructive mb-2 flex items-center gap-1.5">
                      <AlertCircle className="h-4 w-4" />
                      Active Blockers
                    </h4>
                    <ul className="text-sm space-y-1 list-disc list-inside text-muted-foreground">
                      {activeBlockers.map((blocker, idx) => (
                        <li key={idx}>{blocker}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeRisks.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-[hsl(var(--rag-amber))] mb-2 flex items-center gap-1.5">
                      <AlertTriangle className="h-4 w-4" />
                      Active Risks
                    </h4>
                    <ul className="text-sm space-y-1 list-disc list-inside text-muted-foreground">
                      {activeRisks.map((risk, idx) => (
                        <li key={idx}>{risk}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {recentAchievements.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-[hsl(var(--rag-green))] mb-2 flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4" />
                      Recent Achievements
                    </h4>
                    <ul className="text-sm space-y-1 list-disc list-inside text-muted-foreground">
                      {recentAchievements.map((achievement, idx) => (
                        <li key={idx}>{achievement}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {scopeChanges.length > 0 && (
                  <div className="bg-destructive/5 border border-destructive/20 rounded-md p-4">
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <h4 className="text-sm font-semibold text-destructive mb-0 flex items-center gap-1.5">
                        <FileText className="h-4 w-4" />
                        Scope Changes Detected
                      </h4>
                      {scopeOfWork && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setShowScopeOfWork(!showScopeOfWork)}
                          className="text-xs"
                        >
                          {showScopeOfWork ? "Hide" : "View"} Original Scope
                        </Button>
                      )}
                    </div>
                    <ul className="text-sm space-y-1 list-disc list-inside text-muted-foreground mb-3">
                      {scopeChanges.map((change, idx) => (
                        <li key={idx}>{change}</li>
                      ))}
                    </ul>
                    {showScopeOfWork && scopeOfWork && (
                      <div className="mt-3 pt-3 border-t border-destructive/20">
                        <h5 className="text-xs font-semibold text-muted-foreground mb-2">
                          Original Scope of Work:
                        </h5>
                        <p className="text-sm text-muted-foreground italic bg-background/50 p-3 rounded">
                          {scopeOfWork}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
