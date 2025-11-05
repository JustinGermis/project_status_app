'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { UserPlus, Mail, Calendar, Shield } from 'lucide-react'
import { InviteUserDialog } from '@/components/invite-user-dialog'

interface TeamMember {
  id: string
  email: string
  full_name: string | null
  role: string
  joined_at: string
  avatar_url: string | null
}

interface Invitation {
  id: string
  email: string
  role: string
  status: string
  invited_by_name: string
  created_at: string
  expires_at: string
}

export default function TeamPage() {
  const supabase = createClient()
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showInviteDialog, setShowInviteDialog] = useState(false)

  useEffect(() => {
    loadTeamData()
  }, [])

  async function loadTeamData() {
    try {
      // Get organization ID for current user
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: orgMember } = await supabase
        .from('organization_members')
        .select('organization_id')
        .eq('user_id', user.id)
        .single()

      if (!orgMember) return

      // Get team members
      const { data: members, error: membersError } = await supabase
        .from('organization_members')
        .select(`
          id,
          role,
          joined_at,
          user_id,
          profiles!organization_members_user_id_fkey (
            id,
            email,
            full_name,
            avatar_url
          )
        `)
        .eq('organization_id', orgMember.organization_id)
        .order('joined_at', { ascending: false })

      if (membersError) throw membersError

      const formattedMembers = members.map((m: any) => ({
        id: m.user_id,
        email: m.profiles.email,
        full_name: m.profiles.full_name,
        role: m.role,
        joined_at: m.joined_at,
        avatar_url: m.profiles.avatar_url,
      }))

      setTeamMembers(formattedMembers)

      // Get pending invitations
      const { data: invites, error: invitesError } = await supabase
        .from('invitations')
        .select(`
          id,
          email,
          role,
          status,
          created_at,
          expires_at,
          invited_by,
          profiles!invitations_invited_by_fkey (
            full_name
          )
        `)
        .eq('organization_id', orgMember.organization_id)
        .eq('status', 'pending')
        .order('created_at', { ascending: false })

      if (invitesError) throw invitesError

      const formattedInvites = invites.map((inv: any) => ({
        id: inv.id,
        email: inv.email,
        role: inv.role,
        status: inv.status,
        invited_by_name: inv.profiles?.full_name || 'Unknown',
        created_at: inv.created_at,
        expires_at: inv.expires_at,
      }))

      setInvitations(formattedInvites)
    } catch (error) {
      console.error('Error loading team data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  function getRoleColor(role: string) {
    switch (role) {
      case 'admin':
        return 'destructive'
      case 'manager':
        return 'default'
      case 'member':
        return 'secondary'
      case 'guest':
        return 'outline'
      default:
        return 'secondary'
    }
  }

  function getInitials(name: string | null, email: string) {
    if (name) {
      return name
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    }
    return email[0].toUpperCase()
  }

  if (isLoading) {
    return (
      <div className="container-responsive py-6 sm:py-8">
        <Card>
          <CardContent className="py-12 text-center">
            <div className="flex items-center justify-center space-x-2">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
              <span className="text-muted-foreground">Loading team...</span>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container-responsive py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Team</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">
            Manage team members and invitations
          </p>
        </div>
        <Button onClick={() => setShowInviteDialog(true)}>
          <UserPlus className="h-4 w-4 mr-2" />
          Invite User
        </Button>
      </div>

      {/* Team Members */}
      <Card>
        <CardHeader>
          <CardTitle>Team Members</CardTitle>
          <CardDescription>
            {teamMembers.length} {teamMembers.length === 1 ? 'member' : 'members'} in your organization
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {teamMembers.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between p-4 rounded-lg border hover:bg-secondary/50 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center font-semibold text-primary">
                    {getInitials(member.full_name, member.email)}
                  </div>
                  <div>
                    <p className="font-medium">{member.full_name || member.email}</p>
                    <p className="text-sm text-muted-foreground">{member.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant={getRoleColor(member.role)} className="capitalize">
                    <Shield className="h-3 w-3 mr-1" />
                    {member.role}
                  </Badge>
                  <span className="text-xs text-muted-foreground hidden sm:inline">
                    Joined {new Date(member.joined_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Pending Invitations */}
      {invitations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Pending Invitations</CardTitle>
            <CardDescription>
              {invitations.length} invitation{invitations.length === 1 ? '' : 's'} waiting to be accepted
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {invitations.map((invitation) => (
                <div
                  key={invitation.id}
                  className="flex items-center justify-between p-4 rounded-lg border bg-muted/30"
                >
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                      <Mail className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="font-medium">{invitation.email}</p>
                      <p className="text-sm text-muted-foreground">
                        Invited by {invitation.invited_by_name}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={getRoleColor(invitation.role)} className="capitalize">
                      {invitation.role}
                    </Badge>
                    <div className="text-xs text-muted-foreground hidden sm:flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      Expires {new Date(invitation.expires_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Invite Dialog */}
      <InviteUserDialog
        open={showInviteDialog}
        onOpenChange={setShowInviteDialog}
        onInviteSent={loadTeamData}
      />
    </div>
  )
}
