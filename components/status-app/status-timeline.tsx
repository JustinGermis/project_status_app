"use client"

import * as React from "react"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"
import { format } from "date-fns"
import { Enums } from "@/lib/database.types"
import { cn } from "@/lib/utils/cn"

type RAGStatus = Enums<"rag_status">

interface TimelineDataPoint {
  date: string
  ragStatus: RAGStatus
  week_date?: string
  changed_at?: string
}

interface StatusTimelineProps {
  data: TimelineDataPoint[]
  className?: string
}

// Convert RAG status to numeric value for charting
const ragToValue = (status: RAGStatus): number => {
  switch (status) {
    case "red":
      return 1
    case "amber":
      return 2
    case "green":
      return 3
    default:
      return 0
  }
}

// Convert numeric value back to RAG status
const valueToRag = (value: number): RAGStatus => {
  if (value <= 1.33) return "red"
  if (value <= 2.33) return "amber"
  return "green"
}

export function StatusTimeline({ data, className }: StatusTimelineProps) {
  // Transform data for recharts
  const chartData = React.useMemo(() => {
    return data.map((point) => ({
      date: point.week_date || point.date,
      value: ragToValue(point.ragStatus),
      status: point.ragStatus,
      timestamp: point.changed_at || point.date,
    }))
  }, [data])

  if (chartData.length === 0) {
    return (
      <div className={cn("flex items-center justify-center h-64 text-muted-foreground", className)}>
        No status history available
      </div>
    )
  }

  return (
    <div className={cn("w-full", className)}>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
          <XAxis
            dataKey="date"
            tickFormatter={(value) => format(new Date(value), "MMM d")}
            className="text-xs"
          />
          <YAxis
            domain={[0.5, 3.5]}
            ticks={[1, 2, 3]}
            tickFormatter={(value) => {
              const status = valueToRag(value)
              return status.charAt(0).toUpperCase() + status.slice(1)
            }}
            className="text-xs"
          />
          <Tooltip
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const data = payload[0].payload
                return (
                  <div className="rounded-lg border bg-background p-3 shadow-md">
                    <p className="text-sm font-medium">
                      {format(new Date(data.timestamp), "PPP")}
                    </p>
                    <p className="text-sm mt-1">
                      Status:{" "}
                      <span
                        className={cn(
                          "font-semibold",
                          data.status === "red" && "text-[hsl(var(--rag-red))]",
                          data.status === "amber" && "text-[hsl(var(--rag-amber))]",
                          data.status === "green" && "text-[hsl(var(--rag-green))]"
                        )}
                      >
                        {data.status.charAt(0).toUpperCase() + data.status.slice(1)}
                      </span>
                    </p>
                  </div>
                )
              }
              return null
            }}
          />
          <Line
            type="stepAfter"
            dataKey="value"
            stroke="hsl(var(--primary))"
            strokeWidth={2}
            dot={(props) => {
              const { cx, cy, payload, index } = props
              const status = payload.status as RAGStatus
              const colors = {
                red: "hsl(var(--rag-red))",
                amber: "hsl(var(--rag-amber))",
                green: "hsl(var(--rag-green))",
              }
              return (
                <circle
                  key={`dot-${index}`}
                  cx={cx}
                  cy={cy}
                  r={4}
                  fill={colors[status]}
                  stroke="white"
                  strokeWidth={2}
                />
              )
            }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

// Compact timeline for smaller displays
export function CompactTimeline({ data, className }: StatusTimelineProps) {
  if (data.length === 0) {
    return (
      <div className={cn("text-sm text-muted-foreground", className)}>
        No status history
      </div>
    )
  }

  return (
    <div className={cn("flex items-center gap-1", className)}>
      {data.slice(0, 10).map((point, idx) => (
        <div
          key={idx}
          className={cn(
            "h-6 w-2 rounded-full",
            point.ragStatus === "red" && "bg-[hsl(var(--rag-red))]",
            point.ragStatus === "amber" && "bg-[hsl(var(--rag-amber))]",
            point.ragStatus === "green" && "bg-[hsl(var(--rag-green))]"
          )}
          title={`${format(new Date(point.date), "MMM d")}: ${point.ragStatus}`}
        />
      ))}
      {data.length > 10 && (
        <span className="text-xs text-muted-foreground ml-1">+{data.length - 10}</span>
      )}
    </div>
  )
}
