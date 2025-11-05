import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export const runtime = 'edge'

interface GenerateStatusRequest {
  projectId: string
  transcript: string
  previousResponseId?: string
}

interface AIAnalysis {
  timeline_assessment?: string
  scope_changes_detected?: string[]
  risks_identified?: string[]
  key_achievements?: string[]
  blockers?: string[]
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as GenerateStatusRequest
    const { projectId, transcript, previousResponseId } = body

    if (!projectId || !transcript) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Get project details and SOW
    const supabase = await createClient()
    const { data: project, error: projectError } = await supabase
      .from('status_app_projects')
      .select('name, scope_of_work, target_end_date, start_date')
      .eq('id', projectId)
      .single()

    if (projectError || !project) {
      return NextResponse.json(
        { error: 'Project not found' },
        { status: 404 }
      )
    }

    // Get previous status updates for context
    const { data: previousUpdates } = await supabase
      .from('status_app_status_updates')
      .select('update_text, rag_status, published_at, ai_analysis')
      .eq('project_id', projectId)
      .not('published_at', 'is', null)
      .order('published_at', { ascending: false })
      .limit(3)

    // Build context for AI
    const systemPrompt = `You are a project management assistant that analyzes meeting transcripts and generates concise, executive-level status updates.

Your task is to:
1. Analyze the meeting transcript against the project's scope of work
2. Identify key achievements, risks, scope changes, and blockers
3. Assess timeline health (on track, at risk, or critical)
4. Generate a clear, concise status update (2-4 paragraphs)
5. Determine the RAG status:
   - GREEN: On track, no significant risks
   - AMBER: At risk, some concerns about timeline/scope/blockers
   - RED: Critical issues, major delays or blockers

Project Context:
- Project Name: ${project.name}
- Start Date: ${project.start_date || 'Not specified'}
- Target End Date: ${project.target_end_date || 'Not specified'}

Scope of Work:
${project.scope_of_work}

${previousUpdates && previousUpdates.length > 0 ? `
Previous Updates (for context):
${previousUpdates.map((u, i) => `
Update ${i + 1} (${u.published_at}):
RAG: ${u.rag_status.toUpperCase()}
${u.update_text}
`).join('\n')}
` : ''}

Meeting Transcript to Analyze:
${transcript}

Respond with a JSON object in this exact format:
{
  "updateText": "2-4 paragraph executive summary",
  "ragStatus": "green" | "amber" | "red",
  "aiAnalysis": {
    "timeline_assessment": "brief assessment",
    "scope_changes_detected": ["change1", "change2"],
    "risks_identified": ["risk1", "risk2"],
    "key_achievements": ["achievement1", "achievement2"],
    "blockers": ["blocker1", "blocker2"]
  }
}

Keep the update text professional, concise, and focused on what executives need to know.`

    // Call OpenAI to generate status update
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: systemPrompt,
        },
        {
          role: 'user',
          content: transcript,
        },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.7,
      store: true, // Enable storing for response ID
    })

    const responseText = completion.choices[0].message.content
    if (!responseText) {
      throw new Error('No response from OpenAI')
    }

    const aiResponse = JSON.parse(responseText)

    // Return the generated update with response ID for continuity
    return NextResponse.json({
      updateText: aiResponse.updateText,
      ragStatus: aiResponse.ragStatus,
      aiAnalysis: aiResponse.aiAnalysis,
      previousResponseId: completion.id, // Store this for future iterations
    })
  } catch (error) {
    console.error('Error generating status update:', error)
    return NextResponse.json(
      { error: 'Failed to generate status update' },
      { status: 500 }
    )
  }
}
