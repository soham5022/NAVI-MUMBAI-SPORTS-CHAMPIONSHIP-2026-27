// ============================================================================
// SPORTXTREME EVENTS — Server-Side Official Login Provisioning Edge Function
// Creates real Supabase Auth logins (temp password shown once, must change on
// first login) or links existing Auth accounts by email without duplicates or
// password overwrites. Enforces Super Admin, Admin & sport-scoped Head Umpire RBAC.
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
  manualPassword?: string;
}

function isStrongManualPassword(pw: string): boolean {
  return (
    pw.length >= 12 &&
    /[A-Z]/.test(pw) &&
    /[a-z]/.test(pw) &&
    /[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(pw)
  );
}

function generateSecureTemporaryPassword(length = 14): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%&*?';
  const all = `${upper}${lower}${digits}${symbols}`;

  const pick = (charset: string): string => {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return charset[buf[0] % charset.length];
  };

  const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  for (let i = chars.length; i < length; i += 1) {
    chars.push(pick(all));
  }

  for (let i = chars.length - 1; i > 0; i -= 1) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    const j = buf[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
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
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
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
      !['super_admin', 'admin', 'chief_referee'].includes(callerProfile.role)
    ) {
      return new Response(
        JSON.stringify({
          error: 'UNAUTHORIZED: Master Admin, SPORTXTREME Admin, or active Head Umpire access required.',
        }),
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

    if (!cleanName || !cleanEmail || !cleanEmail.includes('@') || !VALID_ROLES.has(role)) {
      return new Response(
        JSON.stringify({ error: 'VALIDATION_FAILED: Valid full name, email, and role are required.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Never allow creation or promotion of super_admin accounts via official provisioning
    if (role === 'super_admin') {
      return new Response(
        JSON.stringify({ error: 'UNAUTHORIZED: Cannot create or promote accounts to super_admin.' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Enforce Head Umpire (chief_referee) restrictions: regular umpires in own authorized sports only
    if (callerProfile.role === 'chief_referee') {
      if (role !== 'umpire') {
        return new Response(
          JSON.stringify({
            error: 'UNAUTHORIZED: Head Umpires may only create regular Umpire accounts.',
          }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (sportIds.length === 0) {
        return new Response(
          JSON.stringify({ error: 'VALIDATION_FAILED: Select at least one authorized sport.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const { data: callerSportRows, error: callerSportErr } = await adminClient
        .from('umpire_sport_assignments')
        .select('sport_id')
        .eq('official_user_id', callerProfile.id)
        .eq('is_active', true);
      if (callerSportErr) throw callerSportErr;

      const authorizedSports = new Set((callerSportRows || []).map((r: { sport_id: string }) => r.sport_id));
      const unauthorizedSports = sportIds.filter((sid) => !authorizedSports.has(sid));
      if (unauthorizedSports.length > 0) {
        return new Response(
          JSON.stringify({
            error: `UNAUTHORIZED: Head Umpires cannot assign unauthorized sport(s): ${unauthorizedSports.join(', ')}.`,
          }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Cross-verify against PostgreSQL DB policy function & ensure migration 013 exists BEFORE Auth mutations
      const { data: dbAllowed, error: dbRpcErr } = await callerClient.rpc(
        'can_head_umpire_provision_umpire',
        { p_sport_ids: sportIds }
      );
      if (dbRpcErr) {
        return new Response(
          JSON.stringify({
            error: `SCHEMA_NOT_READY: Required function can_head_umpire_provision_umpire missing or invalid (${dbRpcErr.message}). Apply pending SQL migrations 012 and 013 first.`,
          }),
          { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (dbAllowed === false) {
        return new Response(
          JSON.stringify({
            error: 'UNAUTHORIZED: Database guard rejected sport-scoped Head Umpire provisioning.',
          }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    } else if (role !== 'admin' && sportIds.length === 0) {
      return new Response(
        JSON.stringify({ error: 'VALIDATION_FAILED: Assign at least one sport for officiating accounts.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } else {
      // Preflight migration 013 DB policy function for admins too BEFORE creating any Auth user
      const { error: dbRpcErr } = await callerClient.rpc('can_head_umpire_provision_umpire', {
        p_sport_ids: sportIds.length > 0 ? sportIds : ['badminton'],
      });
      if (dbRpcErr) {
        return new Response(
          JSON.stringify({
            error: `SCHEMA_NOT_READY: Required migration 013 DB function unavailable (${dbRpcErr.message}). Apply pending SQL migrations before creating logins.`,
          }),
          { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Validate required database schema columns & tables BEFORE creating any Auth user
    const [profileSchemaCheck, teamSchemaCheck] = await Promise.all([
      adminClient
        .from('profiles')
        .select('id, phone_number, must_change_password, is_active')
        .limit(1),
      adminClient
        .from('head_umpire_team_assignments')
        .select('id')
        .limit(1),
    ]);
    if (profileSchemaCheck.error) {
      return new Response(
        JSON.stringify({
          error: `SCHEMA_NOT_READY: profiles schema missing required columns (${profileSchemaCheck.error.message}). Apply migrations 012 and 013 first.`,
        }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    if (teamSchemaCheck.error) {
      return new Response(
        JSON.stringify({
          error: `SCHEMA_NOT_READY: head_umpire_team_assignments table missing (${teamSchemaCheck.error.message}). Apply migration 012 first.`,
        }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const providedManual = typeof body.manualPassword === 'string' ? body.manualPassword : '';
    if (providedManual.length > 0 && !isStrongManualPassword(providedManual)) {
      return new Response(
        JSON.stringify({
          error:
            'VALIDATION_FAILED: Manual password must be at least 12 characters and include uppercase, lowercase, and a number or symbol.',
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let targetUserId = (await findAuthUserByEmail(adminClient, cleanEmail)) || '';
    const existedInAuth = Boolean(targetUserId);
    let created = false;
    let temporaryPassword: string | null = null;

    if (!targetUserId) {
      const chosenPassword =
        providedManual.length > 0 ? providedManual : generateSecureTemporaryPassword(14);
      const { data: createRes, error: createErr } = await adminClient.auth.admin.createUser({
        email: cleanEmail,
        password: chosenPassword,
        email_confirm: true,
        user_metadata: {
          display_name: cleanName,
          role,
          must_change_password: true,
        },
      });

      if (createErr || !createRes?.user) {
        const retryId = await findAuthUserByEmail(adminClient, cleanEmail);
        if (!retryId) {
          return new Response(
            JSON.stringify({ error: createErr?.message || 'Failed to create official Auth account.' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        targetUserId = retryId;
      } else {
        targetUserId = createRes.user.id;
        created = true;
        // Return auto-generated temporary password once; never echo manual plaintext password back unnecessarily
        temporaryPassword = providedManual.length > 0 ? null : chosenPassword;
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
      .select('id, role, must_change_password')
      .eq('id', targetUserId)
      .maybeSingle();

    if (existingProfile?.role === 'super_admin' && callerProfile.role !== 'super_admin') {
      return new Response(
        JSON.stringify({ error: 'UNAUTHORIZED: Cannot modify super_admin profile.' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (
      callerProfile.role === 'chief_referee' &&
      existingProfile &&
      !['umpire'].includes(existingProfile.role)
    ) {
      return new Response(
        JSON.stringify({
          error: 'UNAUTHORIZED: Head Umpires cannot alter existing Admin or Head Umpire profiles.',
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Never force-reset password flag for existing accounts whose passwords were not modified
    const nextMustChangePassword = created ? true : Boolean(existingProfile?.must_change_password);

    const { error: upsertErr } = await adminClient.from('profiles').upsert({
      id: targetUserId,
      display_name: cleanName,
      email: cleanEmail,
      phone_number: cleanPhone,
      role,
      certified_federation: (body.federation || '').trim() || 'SPORTXTREME Certified Official',
      is_active: isActive,
      must_change_password: nextMustChangePassword,
      updated_at: new Date().toISOString(),
    });
    if (upsertErr) throw upsertErr;

    if (callerProfile.role === 'chief_referee') {
      // Preserve umpire's other sports outside this Head Umpire's scope; activate caller's authorized sports
      for (const sid of sportIds) {
        const { error: sportUpsertErr } = await adminClient.from('umpire_sport_assignments').upsert(
          {
            official_user_id: targetUserId,
            sport_id: sid,
            assigned_by: callerProfile.id,
            is_active: true,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'official_user_id,sport_id' }
        );
        if (sportUpsertErr) throw sportUpsertErr;
      }
    } else {
      const { error: sportClearErr } = await adminClient
        .from('umpire_sport_assignments')
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq('official_user_id', targetUserId);
      if (sportClearErr) throw sportClearErr;

      for (const sid of sportIds) {
        const { error: sportUpsertErr } = await adminClient.from('umpire_sport_assignments').upsert(
          {
            official_user_id: targetUserId,
            sport_id: sid,
            assigned_by: callerProfile.id,
            is_active: true,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'official_user_id,sport_id' }
        );
        if (sportUpsertErr) throw sportUpsertErr;
      }
    }

    if (callerProfile.role !== 'chief_referee') {
      const { error: catClearErr } = await adminClient
        .from('umpire_category_assignments')
        .update({ is_active: false })
        .eq('official_user_id', targetUserId);
      if (catClearErr) throw catClearErr;
    }

    if (categoryIds.length > 0) {
      const uuidCategories = categoryIds.filter((c) => /^[0-9a-f-]{36}$/i.test(c));
      const codeCategories = categoryIds.filter((c) => !/^[0-9a-f-]{36}$/i.test(c));
      const eventRows: Array<{ id: string; sport_id: string }> = [];

      if (uuidCategories.length > 0) {
        const { data, error: uuidCatErr } = await adminClient
          .from('sport_events')
          .select('id, sport_id')
          .in('id', uuidCategories);
        if (uuidCatErr) throw uuidCatErr;
        if (data) eventRows.push(...data);
      }
      if (codeCategories.length > 0) {
        const { data, error: codeCatErr } = await adminClient
          .from('sport_events')
          .select('id, sport_id')
          .in('code', codeCategories);
        if (codeCatErr) throw codeCatErr;
        if (data) eventRows.push(...data);
      }

      for (const ev of eventRows) {
        if (!sportIds.includes(ev.sport_id)) continue;
        const { error: catUpsertErr } = await adminClient.from('umpire_category_assignments').upsert(
          {
            official_user_id: targetUserId,
            sport_id: ev.sport_id,
            event_id: ev.id,
            assigned_by: callerProfile.id,
            is_active: true,
          },
          { onConflict: 'official_user_id,event_id' }
        );
        if (catUpsertErr) throw catUpsertErr;
      }
    }

    if (callerProfile.role === 'chief_referee') {
      // Automatically link newly created/assigned umpire under the creating Head Umpire
      for (const sid of sportIds) {
        const { error: teamUpsertErr } = await adminClient.from('head_umpire_team_assignments').upsert(
          {
            head_umpire_user_id: callerProfile.id,
            umpire_user_id: targetUserId,
            sport_id: sid,
            assigned_by: callerProfile.id,
            is_active: true,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'umpire_user_id,sport_id' }
        );
        if (teamUpsertErr) throw teamUpsertErr;
      }
    } else if (body.headUmpireBySport && ['umpire', 'referee', 'timekeeper', 'scorer'].includes(role)) {
      for (const [sid, headId] of Object.entries(body.headUmpireBySport)) {
        if (!sportIds.includes(sid) || !headId) continue;
        const { error: teamUpsertErr } = await adminClient.from('head_umpire_team_assignments').upsert(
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
        if (teamUpsertErr) throw teamUpsertErr;
      }
    }

    // Never store temporaryPassword or any secret in audit_logs
    const { error: auditErr } = await adminClient.from('audit_logs').insert({
      actor_id: callerProfile.id,
      action: created ? 'create_official_login' : 'link_existing_official',
      entity_type: 'profiles',
      entity_id: targetUserId,
      payload: {
        email: cleanEmail,
        role,
        sports: sportIds,
        created,
        existedInAuth,
        recoveredPartialProfile: existedInAuth && !existingProfile,
      },
    });
    if (auditErr) throw auditErr;

    return new Response(
      JSON.stringify({
        success: true,
        officialId: targetUserId,
        created,
        existedInAuth,
        temporaryPassword,
        recoveryNote: existedInAuth
          ? 'Existing Auth account linked without modifying its password. Use Password Reset on Officials Login if recovery is needed.'
          : null,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err?.message || 'Unexpected error provisioning official login.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
