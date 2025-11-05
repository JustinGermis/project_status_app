"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { FileText } from "lucide-react"

interface ScopeOfWorkDialogProps {
  projectName: string
  scopeOfWork?: string
}

export function ScopeOfWorkDialog({ projectName, scopeOfWork }: ScopeOfWorkDialogProps) {
  if (!scopeOfWork) {
    return null
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <FileText className="h-4 w-4 mr-2" />
          View Scope of Work
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Scope of Work</DialogTitle>
          <DialogDescription>{projectName}</DialogDescription>
        </DialogHeader>
        <div className="mt-4">
          <div className="bg-muted/50 p-4 rounded-lg">
            <p className="text-sm leading-relaxed whitespace-pre-wrap">
              {scopeOfWork}
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
