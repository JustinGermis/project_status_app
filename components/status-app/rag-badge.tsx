import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils/cn"
import { Enums } from "@/lib/database.types"

type RAGStatus = Enums<"rag_status">

const ragBadgeVariants = cva(
  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      status: {
        red: "rag-red",
        amber: "rag-amber",
        green: "rag-green",
      },
      size: {
        sm: "px-2 py-0.5 text-xs",
        default: "px-2.5 py-0.5 text-xs",
        lg: "px-3 py-1 text-sm",
      },
    },
    defaultVariants: {
      status: "green",
      size: "default",
    },
  }
)

interface RAGBadgeProps extends VariantProps<typeof ragBadgeVariants> {
  status: RAGStatus
  showLabel?: boolean
  className?: string
}

const statusLabels: Record<RAGStatus, string> = {
  red: "At Risk",
  amber: "Needs Attention",
  green: "On Track",
}

export function RAGBadge({ status, showLabel = true, size, className }: RAGBadgeProps) {
  return (
    <span className={cn(ragBadgeVariants({ status, size }), className)}>
      <span className="mr-1.5">●</span>
      {showLabel && statusLabels[status]}
    </span>
  )
}

// Larger version for dashboards
export function RAGIndicator({ status, className }: { status: RAGStatus; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div
        className={cn(
          "h-3 w-3 rounded-full",
          status === "red" && "bg-[hsl(var(--rag-red))]",
          status === "amber" && "bg-[hsl(var(--rag-amber))]",
          status === "green" && "bg-[hsl(var(--rag-green))]"
        )}
      />
      <span className="text-sm font-medium">{statusLabels[status]}</span>
    </div>
  )
}

// Icon-only version for compact displays
export function RAGDot({ status, className }: { status: RAGStatus; className?: string }) {
  return (
    <div
      className={cn(
        "h-2.5 w-2.5 rounded-full",
        status === "red" && "bg-[hsl(var(--rag-red))]",
        status === "amber" && "bg-[hsl(var(--rag-amber))]",
        status === "green" && "bg-[hsl(var(--rag-green))]",
        className
      )}
      title={statusLabels[status]}
    />
  )
}
