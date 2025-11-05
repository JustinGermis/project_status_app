import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { randomBytes } from 'crypto'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    // Get current user
    const { data: { user }, error: userError } = await supabase.auth.getUser()

    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get request body
    const body = await request.json()
    const { email, role = 'member' } = body

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    // Validate role
    const validRoles = ['admin', 'manager', 'member', 'guest']
    if (!validRoles.includes(role)) {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 })
    }

    // Get user's organization
    const { data: orgMember, error: orgError } = await supabase
      .from('organization_members')
      .select('organization_id, role')
      .eq('user_id', user.id)
      .single()

    if (orgError || !orgMember) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }

    // Check if user has permission to invite (admin or manager)
    if (orgMember.role !== 'admin' && orgMember.role !== 'manager') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 })
    }

    // Check if user is already a member
    const { data: existingMember } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', email)
      .single()

    if (existingMember) {
      const { data: alreadyMember } = await supabase
        .from('organization_members')
        .select('id')
        .eq('organization_id', orgMember.organization_id)
        .eq('user_id', existingMember.id)
        .single()

      if (alreadyMember) {
        return NextResponse.json({ error: 'User is already a member' }, { status: 400 })
      }
    }

    // Check if there's already a pending invitation
    const { data: existingInvite } = await supabase
      .from('invitations')
      .select('id')
      .eq('email', email)
      .eq('organization_id', orgMember.organization_id)
      .eq('status', 'pending')
      .single()

    if (existingInvite) {
      return NextResponse.json({ error: 'Invitation already sent' }, { status: 400 })
    }

    // Generate invite code
    const inviteCode = randomBytes(32).toString('hex')

    // Calculate expiration (3 days from now)
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 3)

    // Create invitation
    const { data: invitation, error: inviteError } = await supabase
      .from('invitations')
      .insert({
        email,
        organization_id: orgMember.organization_id,
        role,
        invite_code: inviteCode,
        invited_by: user.id,
        expires_at: expiresAt.toISOString(),
        status: 'pending',
      })
      .select()
      .single()

    if (inviteError) {
      console.error('Error creating invitation:', inviteError)
      return NextResponse.json({ error: 'Failed to create invitation' }, { status: 500 })
    }

    // TODO: Send email with invitation link
    // For now, we'll just return success
    // In production, you'd integrate with an email service like Resend, SendGrid, etc.
    // The invite URL would be: ${process.env.NEXT_PUBLIC_APP_URL}/invite/${inviteCode}

    return NextResponse.json({
      success: true,
      invitation: {
        id: invitation.id,
        email: invitation.email,
        role: invitation.role,
        expires_at: invitation.expires_at,
      },
    })
  } catch (error) {
    console.error('Error in invite-user API:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
