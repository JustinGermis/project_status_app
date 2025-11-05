"use client"

import { useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { RAGBadge } from '@/components/status-app'
import { ArrowLeft, Sparkles, Send } from 'lucide-react'
import Link from 'next/link'
import { Enums } from '@/lib/database.types'

type RAGStatus = Enums<"rag_status">

interface AIResponse {
  updateText: string
  ragStatus: RAGStatus
  aiAnalysis: {
    timeline_assessment?: string
    scope_changes_detected?: string[]
    risks_identified?: string[]
    key_achievements?: string[]
    blockers?: string[]
  }
  previousResponseId?: string
}

export default function NewStatusUpdatePage() {
  const router = useRouter()
  const params = useParams()
  const projectId = params.id as string

  const [transcript, setTranscript] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [isPublishing, setIsPublishing] = useState(false)
  const [aiResponse, setAiResponse] = useState<AIResponse | null>(null)
  const [editedText, setEditedText] = useState('')
  const [selectedRag, setSelectedRag] = useState<RAGStatus>('green')
  const [error, setError] = useState<string | null>(null)

  const handleGenerate = async () => {
    if (!transcript.trim()) {
      setError('Please enter a transcript first')
      return
    }

    setIsGenerating(true)
    setError(null)

    try {
      const response = await fetch('/api/generate-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          transcript,
          previousResponseId: aiResponse?.previousResponseId,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to generate status update')
      }

      const data: AIResponse = await response.json()
      setAiResponse(data)
      setEditedText(data.updateText)
      setSelectedRag(data.ragStatus)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate update')
    } finally {
      setIsGenerating(false)
    }
  }

  const handlePublish = async () => {
    if (!editedText.trim() || !aiResponse) {
      setError('Please generate a status update first')
      return
    }

    setIsPublishing(true)
    setError(null)

    try {
      const response = await fetch('/api/publish-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          updateText: editedText,
          transcript,
          ragStatus: selectedRag,
          aiAnalysis: aiResponse.aiAnalysis,
          previousResponseId: aiResponse.previousResponseId,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to publish status update')
      }

      router.push(`/projects/${projectId}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish update')
    } finally {
      setIsPublishing(false)
    }
  }

  return (
    <div className="container-responsive py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href={`/projects/${projectId}`}>
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">New Status Update</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Paste your transcript and let AI generate your status update
          </p>
        </div>
      </div>

      {error && (
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <p className="text-sm text-destructive">{error}</p>
          </CardContent>
        </Card>
      )}

      {/* Input Section */}
      <Card>
        <CardHeader>
          <CardTitle>Meeting Transcript</CardTitle>
          <CardDescription>
            Paste your meeting notes or transcript below. The AI will analyze it against the scope of work.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <textarea
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Paste your meeting transcript here..."
            className="w-full min-h-[200px] p-3 rounded-md border bg-background resize-y text-sm"
            disabled={isGenerating}
          />
          <Button
            onClick={handleGenerate}
            disabled={isGenerating || !transcript.trim()}
            size="lg"
            className="w-full sm:w-auto"
          >
            <Sparkles className="h-4 w-4 mr-2" />
            {isGenerating ? 'Generating...' : 'Generate Status Update'}
          </Button>
        </CardContent>
      </Card>

      {/* Side-by-Side Comparison */}
      {aiResponse && (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            {/* AI Generated */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">AI Generated</CardTitle>
                  <RAGBadge status={aiResponse.ragStatus} />
                </div>
                <CardDescription>Original AI-generated status update</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="prose prose-sm max-w-none">
                  <p className="text-sm whitespace-pre-wrap">{aiResponse.updateText}</p>
                </div>

                {/* AI Analysis */}
                {aiResponse.aiAnalysis && (
                  <div className="mt-4 pt-4 border-t space-y-3">
                    {aiResponse.aiAnalysis.key_achievements && aiResponse.aiAnalysis.key_achievements.length > 0 && (
                      <div>
                        <h4 className="text-xs font-semibold mb-1">Key Achievements</h4>
                        <ul className="text-xs space-y-0.5 list-disc list-inside text-muted-foreground">
                          {aiResponse.aiAnalysis.key_achievements.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {aiResponse.aiAnalysis.risks_identified && aiResponse.aiAnalysis.risks_identified.length > 0 && (
                      <div>
                        <h4 className="text-xs font-semibold mb-1 text-[hsl(var(--rag-red))]">
                          Risks
                        </h4>
                        <ul className="text-xs space-y-0.5 list-disc list-inside text-muted-foreground">
                          {aiResponse.aiAnalysis.risks_identified.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Your Edit */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Your Edit</CardTitle>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant={selectedRag === 'red' ? 'default' : 'outline'}
                      onClick={() => setSelectedRag('red')}
                      className={selectedRag === 'red' ? 'rag-red' : ''}
                    >
                      Red
                    </Button>
                    <Button
                      size="sm"
                      variant={selectedRag === 'amber' ? 'default' : 'outline'}
                      onClick={() => setSelectedRag('amber')}
                      className={selectedRag === 'amber' ? 'rag-amber' : ''}
                    >
                      Amber
                    </Button>
                    <Button
                      size="sm"
                      variant={selectedRag === 'green' ? 'default' : 'outline'}
                      onClick={() => setSelectedRag('green')}
                      className={selectedRag === 'green' ? 'rag-green' : ''}
                    >
                      Green
                    </Button>
                  </div>
                </div>
                <CardDescription>Make any edits before publishing</CardDescription>
              </CardHeader>
              <CardContent>
                <textarea
                  value={editedText}
                  onChange={(e) => setEditedText(e.target.value)}
                  className="w-full min-h-[300px] p-3 rounded-md border bg-background resize-y text-sm"
                  placeholder="Edit your status update here..."
                />
              </CardContent>
            </Card>
          </div>

          {/* Publish Button */}
          <div className="flex justify-end gap-4">
            <Button
              variant="outline"
              onClick={() => {
                setAiResponse(null)
                setEditedText('')
                setTranscript('')
              }}
            >
              Start Over
            </Button>
            <Button
              onClick={handlePublish}
              disabled={isPublishing || !editedText.trim()}
              size="lg"
            >
              <Send className="h-4 w-4 mr-2" />
              {isPublishing ? 'Publishing...' : 'Publish Update'}
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
