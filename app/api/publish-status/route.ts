import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const runtime = 'edge'

interface PublishStatusRequest {
  projectId: string
  updateText: string
  transcript: string
  ragStatus: 'red' | 'amber' | 'green'
  aiAnalysis: {
    timeline_assessment?: string
    scope_changes_detected?: string[]
    risks_identified?: string[]
    key_achievements?: string[]
    blockers?: string[]
  }
  previousResponseId?: string
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as PublishStatusRequest
    const { projectId, updateText, transcript, ragStatus, aiAnalysis, previousResponseId } = body

    if (!projectId || !updateText || !transcript || !ragStatus) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Validate RAG status
    if (!['red', 'amber', 'green'].includes(ragStatus)) {
      return NextResponse.json(
        { error: 'Invalid RAG status' },
        { status: 400 }
      )
    }

    const supabase = await createClient()

    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Insert status update with matching timestamps to satisfy constraint
    const now = new Date().toISOString()
    const { data: statusUpdate, error: insertError } = await supabase
      .from('status_app_status_updates')
      .insert({
        project_id: projectId,
        update_text: updateText,
        transcript: transcript,
        rag_status: ragStatus,
        ai_analysis: aiAnalysis,
        previous_response_id: previousResponseId,
        created_by: user.id,
        created_at: now,
        published_at: now,
      })
      .select()
      .single()

    if (insertError) {
      console.error('Error inserting status update:', insertError)
      return NextResponse.json(
        { error: 'Failed to publish status update' },
        { status: 500 }
      )
    }

    // Get the current RAG status to check if it changed
    const { data: currentRAG } = await supabase
      .from('status_app_rag_history')
      .select('rag_status')
      .eq('project_id', projectId)
      .order('changed_at', { ascending: false })
      .limit(1)
      .single()

    // If RAG status changed, record it in history
    if (!currentRAG || currentRAG.rag_status !== ragStatus) {
      await supabase
        .from('status_app_rag_history')
        .insert({
          project_id: projectId,
          rag_status: ragStatus,
          status_update_id: statusUpdate.id,
          changed_by: user.id,
        })
    }

    return NextResponse.json({
      success: true,
      statusUpdate,
    })
  } catch (error) {
    console.error('Error publishing status update:', error)
    return NextResponse.json(
      { error: 'Failed to publish status update' },
      { status: 500 }
    )
  }
}
