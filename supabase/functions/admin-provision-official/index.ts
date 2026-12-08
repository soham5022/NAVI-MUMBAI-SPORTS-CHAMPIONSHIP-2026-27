// ============================================================================
// SPORTXTREME EVENTS — Server-Side Admin Official Provisioning Edge Function
// Verifies caller JWT + Admin role, links existing Auth user OR invites new
// official via official Supabase Auth invite (never invents passwords, never
// exposes SUPABASE_SERVICE_ROLE_KEY to frontend, never creates duplicates).
// ============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const VALID_ROLES = new Set([
  'super_admin',
  'admin',
  'chief_referee',
  'umpire',
  'referee',
  'timekeeper',
  'scorer',
]);

interface ProvisionPayload {
  displayName: string;
  email: string;
  phoneNumber?: string;
  role: string;
  federation?: string;
  assignedSportIds: string[];
  assignedCategoryIds?: string[];
  isActive?: boolean;
  headUmpireBySport?: Record<string, string>;
  redirectTo?: string;
}

async function findAuthUserByEmail(
  adminClient: ReturnType<typeof createClient>,
  cleanEmail: string
): Promise<string | null> {
  let page = 1;
  while (true) {
    const { data: listed, error: listErr } = await adminClient.auth.admin.listUsers({
      page,
      perPage: 200,
    });
    if (listErr) throw listErr;
    const users = listed?.users || [];
    const matched = users.find((u) => (u.email || '').toLowerCase() === cleanEmail);
    if (matched) return matched.id;
    if (users.length < 200) return null;
    page += 1;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const authHeader = req.headers.get('Authorization') ?? '';

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ error: 'Server configuration missing Supabase environment credentials.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!authHeader.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'UNAUTHENTICATED: Missing bearer token.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: userRes, error: authErr } = await callerClient.auth.getUser();
    if (authErr || !userRes?.user) {
      return new Response(JSON.stringify({ error: 'UNAUTHENTICATED: Invalid session token.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: callerProfile, error: callerProfileErr } = await adminClient
      .from('profiles')
      .select('id, role, is_active')
      .eq('id', userRes.user.id)
      .single();

    if (
      callerProfileErr ||
      !callerProfile ||
      !callerProfile.is_active ||
      !['super_admin', 'admin'].includes(callerProfile.role)
    ) {
      return new Response(
        JSON.stringify({ error: 'UNAUTHORIZED: Master Admin or SPORTXTREME Admin access required.' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const body = (await req.json()) as ProvisionPayload;
    const cleanName = (body.displayName || '').trim();
    const cleanEmail = (body.email || '').trim().toLowerCase();
    const cleanPhone = (body.phoneNumber || '').trim() || null;
    const role = (body.role || 'umpire').trim();
    const isActive = body.isActive !== false;
    const sportIds = Array.from(new Set((body.assignedSportIds || []).filter(Boolean)));
    const categoryIds = Array.from(new Set((body.assignedCategoryIds || []).filter(Boolean)));

    if (!cleanName || !cleanEmail || !VALID_ROLES.has(role)) {
      return new Response(
        JSON.stringify({ error: 'VALIDATION_FAILED: Valid name, email, and role are required.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (callerProfile.role !== 'super_admin' && role === 'super_admin') {
      return new Response(
        JSON.stringify({ error: 'UNAUTHORIZED: Only super_admin may assign super_admin role.' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let targetUserId = (await findAuthUserByEmail(adminClient, cleanEmail)) || '';
    let existedInAuth = Boolean(targetUserId);
    let invited = false;

    if (!targetUserId) {
      const safeRedirectTo =
        typeof body.redirectTo === 'string' && /^https?:\/\//i.test(body.redirectTo.trim())
          ? body.redirectTo.trim()
          : undefined;
      const { data: inviteRes, error: inviteErr } = await adminClient.auth.admin.inviteUserByEmail(
        cleanEmail,
        {
          data: {
            display_name: cleanName,
            role,
          },
          ...(safeRedirectTo ? { redirectTo: safeRedirectTo } : {}),
        }
      );
      if (inviteErr || !inviteRes?.user) {
        // Guard against race conditions where the email registered concurrently
        const retryId = await findAuthUserByEmail(adminClient, cleanEmail);
        if (!retryId) {
          return new Response(
            JSON.stringify({ error: inviteErr?.message || 'Failed to invite official via Supabase Auth.' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        targetUserId = retryId;
        existedInAuth = true;
      } else {
        targetUserId = inviteRes.user.id;
        invited = true;
      }
    }

    // Prevent duplicate profile row under a mismatched Auth UUID for the same email
    const { data: emailProfileConflict } = await adminClient
      .from('profiles')
      .select('id')
      .ilike('email', cleanEmail)
      .neq('id', targetUserId)
      .maybeSingle();

    if (emailProfileConflict) {
      return new Response(
        JSON.stringify({
          error: `DUPLICATE_ACCOUNT: Email ${cleanEmail} already belongs to another profile (${emailProfileConflict.id}).`,
        }),
        { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: existingProfile } = await adminClient
      .from('profiles')
      .select('id, role')
      .eq('id', targetUserId)
      .maybeSingle();

    if (callerProfile.role !== 'super_admin' && existingProfile?.role === 'super_admin') {
      return new Response(
        JSON.stringify({ error: 'UNAUTHORIZED: SPORTXTREME Admin cannot modify super_admin profile.' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { error: upsertErr } = await adminClient.from('profiles').upsert({
      id: targetUserId,
      display_name: cleanName,
      email: cleanEmail,
      phone_number: cleanPhone,
      role,
      certified_federation: (body.federation || '').trim() || 'SPORTXTREME Certified Official',
      is_active: isActive,
      updated_at: new Date().toISOString(),
    });
    if (upsertErr) throw upsertErr;

    await adminClient
      .from('umpire_sport_assignments')
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq('official_user_id', targetUserId);

    for (const sid of sportIds) {
      await adminClient.from('umpire_sport_assignments').upsert(
        {
          official_user_id: targetUserId,
          sport_id: sid,
          assigned_by: callerProfile.id,
          is_active: true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'official_user_id,sport_id' }
      );
    }

    await adminClient
      .from('umpire_category_assignments')
      .update({ is_active: false })
      .eq('official_user_id', targetUserId);

    if (categoryIds.length > 0) {
      const uuidCategories = categoryIds.filter((c) => /^[0-9a-f-]{36}$/i.test(c));
      const codeCategories = categoryIds.filter((c) => !/^[0-9a-f-]{36}$/i.test(c));
      const eventRows: Array<{ id: string; sport_id: string }> = [];

      if (uuidCategories.length > 0) {
        const { data } = await adminClient
          .from('sport_events')
          .select('id, sport_id')
          .in('id', uuidCategories);
        if (data) eventRows.push(...data);
      }
      if (codeCategories.length > 0) {
        const { data } = await adminClient
          .from('sport_events')
          .select('id, sport_id')
          .in('code', codeCategories);
        if (data) eventRows.push(...data);
      }

      for (const ev of eventRows) {
        await adminClient.from('umpire_category_assignments').upsert(
          {
            official_user_id: targetUserId,
            sport_id: ev.sport_id,
            event_id: ev.id,
            assigned_by: callerProfile.id,
            is_active: true,
          },
          { onConflict: 'official_user_id,event_id' }
        );
      }
    }

    if (body.headUmpireBySport && ['umpire', 'referee', 'timekeeper', 'scorer'].includes(role)) {
      for (const [sid, headId] of Object.entries(body.headUmpireBySport)) {
        if (!sportIds.includes(sid) || !headId) continue;
        await adminClient.from('head_umpire_team_assignments').upsert(
          {
            head_umpire_user_id: headId,
            umpire_user_id: targetUserId,
            sport_id: sid,
            assigned_by: callerProfile.id,
            is_active: true,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'umpire_user_id,sport_id' }
        );
      }
    }

    await adminClient.from('audit_logs').insert({
      actor_id: callerProfile.id,
      action: existingProfile ? 'update_official' : 'provision_official',
      entity_type: 'profiles',
      entity_id: targetUserId,
      payload: {
        email: cleanEmail,
        role,
        sports: sportIds,
        invited,
        existedInAuth,
      },
    });

    return new Response(
      JSON.stringify({
        success: true,
        officialId: targetUserId,
        invited,
        existedInAuth,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err?.message || 'Unexpected error provisioning official.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
