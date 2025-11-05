'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, Sparkles, CheckCircle2, AlertTriangle, XCircle, Mic, MicOff } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { RAGBadge } from '@/components/status-app'

type RAGStatus = 'red' | 'amber' | 'green'

interface AIAnalysis {
  timeline_assessment?: string
  scope_changes_detected?: string[]
  risks_identified?: string[]
  key_achievements?: string[]
  blockers?: string[]
}

interface GeneratedStatus {
  updateText: string
  ragStatus: RAGStatus
  aiAnalysis: AIAnalysis
  previousResponseId?: string
}

export default function NewStatusUpdatePage() {
  const params = useParams()
  const projectId = params.id as string
  const router = useRouter()
  const supabase = createClient()

  const [projectName, setProjectName] = useState('')
  const [transcript, setTranscript] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [isPublishing, setIsPublishing] = useState(false)
  const [error, setError] = useState('')
  const [generatedStatus, setGeneratedStatus] = useState<GeneratedStatus | null>(null)
  const [isLoadingProject, setIsLoadingProject] = useState(true)
  const [isRecording, setIsRecording] = useState(false)
  const [recognition, setRecognition] = useState<any>(null)
  const [speechSupported, setSpeechSupported] = useState(false)

  useEffect(() => {
    async function loadProject() {
      try {
        const { data: project, error: projectError } = await supabase
          .from('status_app_projects')
          .select('name')
          .eq('id', projectId)
          .single()

        if (projectError) throw projectError
        setProjectName(project.name)
        setIsLoadingProject(false)
      } catch (err: any) {
        console.error('Error loading project:', err)
        setError('Failed to load project')
        setIsLoadingProject(false)
      }
    }

    loadProject()
  }, [projectId, supabase])

  // Initialize speech recognition
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
      if (SpeechRecognition) {
        const recognitionInstance = new SpeechRecognition()
        recognitionInstance.continuous = true
        recognitionInstance.interimResults = true
        recognitionInstance.lang = 'en-US'

        recognitionInstance.onresult = (event: any) => {
          let interimTranscript = ''
          let finalTranscript = ''

          for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript
            if (event.results[i].isFinal) {
              finalTranscript += transcript + ' '
            } else {
              interimTranscript += transcript
            }
          }

          if (finalTranscript) {
            setTranscript((prev) => prev + finalTranscript)
          }
        }

        recognitionInstance.onerror = (event: any) => {
          console.error('Speech recognition error:', event.error)
          if (event.error === 'no-speech') {
            // Continue listening
            return
          }
          setIsRecording(false)
          setError(`Speech recognition error: ${event.error}`)
        }

        recognitionInstance.onend = () => {
          // Check if we should restart (handled by isRecording state)
        }

        setRecognition(recognitionInstance)
        setSpeechSupported(true)
      }
    }
  }, [])

  const toggleRecording = () => {
    if (!recognition) return

    if (isRecording) {
      recognition.stop()
      setIsRecording(false)
    } else {
      setError('')
      try {
        recognition.start()
        setIsRecording(true)
      } catch (err) {
        console.error('Error starting speech recognition:', err)
        setError('Failed to start speech recognition')
      }
    }
  }

  const handleGenerate = async () => {
    if (!transcript.trim()) {
      setError('Please enter meeting notes or transcript')
      return
    }

    setIsGenerating(true)
    setError('')

    try {
      const response = await fetch('/api/generate-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          transcript,
          previousResponseId: generatedStatus?.previousResponseId,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to generate status')
      }

      const data = await response.json()
      setGeneratedStatus(data)
    } catch (err: any) {
      console.error('Error generating status:', err)
      setError(err.message || 'Failed to generate status update')
    } finally {
      setIsGenerating(false)
    }
  }

  const handlePublish = async () => {
    if (!generatedStatus) return

    setIsPublishing(true)
    setError('')

    try {
      const response = await fetch('/api/publish-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          updateText: generatedStatus.updateText,
          transcript,
          ragStatus: generatedStatus.ragStatus,
          aiAnalysis: generatedStatus.aiAnalysis,
          previousResponseId: generatedStatus.previousResponseId,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to publish status')
      }

      // Redirect back to project page
      router.push(`/projects/${projectId}`)
    } catch (err: any) {
      console.error('Error publishing status:', err)
      setError(err.message || 'Failed to publish status update')
      setIsPublishing(false)
    }
  }

  const getRAGIcon = (status: RAGStatus) => {
    switch (status) {
      case 'green':
        return <CheckCircle2 className="h-5 w-5 text-[hsl(var(--rag-green))]" />
      case 'amber':
        return <AlertTriangle className="h-5 w-5 text-[hsl(var(--rag-amber))]" />
      case 'red':
        return <XCircle className="h-5 w-5 text-destructive" />
    }
  }

  if (isLoadingProject) {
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

  return (
    <div className="container-responsive py-6 sm:py-8 max-w-5xl mx-auto">
      {/* Header */}
      <Link href={`/projects/${projectId}`}>
        <Button variant="ghost" size="sm" className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Project
        </Button>
      </Link>

      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">New Status Update</h1>
        <p className="text-sm sm:text-base text-muted-foreground mt-1">
          {projectName}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left Column - Input */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Meeting Notes</CardTitle>
              <CardDescription>
                Enter meeting notes, transcript, or status details
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="transcript">
                    Transcript <span className="text-destructive">*</span>
                  </Label>
                  {speechSupported && (
                    <Button
                      type="button"
                      variant={isRecording ? "destructive" : "outline"}
                      size="sm"
                      onClick={toggleRecording}
                      disabled={isGenerating || isPublishing}
                      className="flex items-center gap-2"
                    >
                      {isRecording ? (
                        <>
                          <MicOff className="h-4 w-4" />
                          <span className="hidden sm:inline">Stop Recording</span>
                          <span className="animate-pulse">●</span>
                        </>
                      ) : (
                        <>
                          <Mic className="h-4 w-4" />
                          <span className="hidden sm:inline">Start Dictation</span>
                        </>
                      )}
                    </Button>
                  )}
                </div>
                <Textarea
                  id="transcript"
                  placeholder="Enter what was discussed in the meeting, key updates, progress made, any blockers or concerns... Or click 'Start Dictation' to speak."
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  disabled={isGenerating || isPublishing}
                  rows={16}
                  className="font-mono text-sm"
                />
                {isRecording && (
                  <div className="flex items-center gap-2 text-sm text-destructive animate-pulse">
                    <span className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-destructive"></span>
                    </span>
                    Listening...
                  </div>
                )}
                <p className="text-xs text-muted-foreground">
                  Be specific about progress, timeline, risks, and any changes
                </p>
              </div>

              <Button
                onClick={handleGenerate}
                disabled={isGenerating || isPublishing || !transcript.trim()}
                className="w-full"
              >
                {isGenerating ? (
                  <div className="flex items-center space-x-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current"></div>
                    <span>Generating...</span>
                  </div>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Generate Status Update
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Generated Status */}
        <div className="space-y-6">
          {generatedStatus ? (
            <>
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">Generated Update</CardTitle>
                    <RAGBadge status={generatedStatus.ragStatus} />
                  </div>
                  <CardDescription>
                    AI-generated executive summary
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="prose prose-sm max-w-none">
                    <p className="text-sm whitespace-pre-wrap leading-relaxed">
                      {generatedStatus.updateText}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Analysis Details */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Analysis</CardTitle>
                  <CardDescription>
                    AI-identified items from the transcript
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {generatedStatus.aiAnalysis.timeline_assessment && (
                    <div>
                      <h4 className="text-sm font-semibold mb-2">Timeline Assessment</h4>
                      <p className="text-sm text-muted-foreground">
                        {generatedStatus.aiAnalysis.timeline_assessment}
                      </p>
                    </div>
                  )}

                  {generatedStatus.aiAnalysis.key_achievements && generatedStatus.aiAnalysis.key_achievements.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5">
                        {getRAGIcon('green')}
                        Key Achievements
                      </h4>
                      <ul className="text-sm space-y-1 list-disc list-inside text-muted-foreground">
                        {generatedStatus.aiAnalysis.key_achievements.map((achievement, idx) => (
                          <li key={idx}>{achievement}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {generatedStatus.aiAnalysis.risks_identified && generatedStatus.aiAnalysis.risks_identified.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-[hsl(var(--rag-amber))] mb-2 flex items-center gap-1.5">
                        {getRAGIcon('amber')}
                        Risks Identified
                      </h4>
                      <ul className="text-sm space-y-1 list-disc list-inside text-muted-foreground">
                        {generatedStatus.aiAnalysis.risks_identified.map((risk, idx) => (
                          <li key={idx}>{risk}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {generatedStatus.aiAnalysis.blockers && generatedStatus.aiAnalysis.blockers.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-destructive mb-2 flex items-center gap-1.5">
                        {getRAGIcon('red')}
                        Blockers
                      </h4>
                      <ul className="text-sm space-y-1 list-disc list-inside text-muted-foreground">
                        {generatedStatus.aiAnalysis.blockers.map((blocker, idx) => (
                          <li key={idx}>{blocker}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {generatedStatus.aiAnalysis.scope_changes_detected && generatedStatus.aiAnalysis.scope_changes_detected.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold mb-2">Scope Changes</h4>
                      <ul className="text-sm space-y-1 list-disc list-inside text-muted-foreground">
                        {generatedStatus.aiAnalysis.scope_changes_detected.map((change, idx) => (
                          <li key={idx}>{change}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <Button
                  onClick={handlePublish}
                  disabled={isPublishing}
                  className="flex-1"
                >
                  {isPublishing ? (
                    <div className="flex items-center space-x-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current"></div>
                      <span>Publishing...</span>
                    </div>
                  ) : (
                    'Publish Update'
                  )}
                </Button>
                <Button
                  onClick={handleGenerate}
                  variant="outline"
                  disabled={isGenerating || isPublishing}
                >
                  Regenerate
                </Button>
              </div>
            </>
          ) : (
            <Card>
              <CardContent className="py-12 text-center">
                <Sparkles className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
                <p className="text-muted-foreground">
                  Enter your meeting notes and click Generate to create an AI-powered status update
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {error && (
        <div className="mt-4 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-md p-3">
          {error}
        </div>
      )}
    </div>
  )
}
