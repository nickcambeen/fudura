-- Database voor het projectmanagement systeem (/projecten/).
-- Staat nu in het Supabase-project mhvooofmvijbumkokaoe (gedeeld, eigen pb_-tabellen). Opnieuw opbouwen: dit hele bestand in de SQL-editor draaien,
-- daarna SB_URL en SB_KEY in api/pb.js aanpassen.
-- De site praat via api/pb.js met de database; die stuurt een servercode mee (sha256('pb:'+TEAM_DATA_KEY)).
-- pb_auth accepteert de hash daarvan, of de hash van de site-toegangscode (zelfde als middleware.js). Tabellen zijn alleen via deze functies bereikbaar.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.pb_projects (
  id text primary key default gen_random_uuid()::text,
  kind text not null default 'project',
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.pb_log (
  id bigserial primary key,
  project text not null references public.pb_projects(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists pb_log_project on public.pb_log(project, created_at desc);
create table if not exists public.pb_attempts (
  who text not null,
  at timestamptz not null default now()
);
create index if not exists pb_attempts_who on public.pb_attempts(who, at);

alter table public.pb_projects enable row level security;
alter table public.pb_log enable row level security;
alter table public.pb_attempts enable row level security;
revoke all on public.pb_projects, public.pb_log, public.pb_attempts from anon, authenticated;

-- controleert de code; geeft null bij goed, anders 'bad' of 'locked'
create or replace function public.pb_auth(p_code text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_who text := coalesce(split_part(current_setting('request.headers', true)::json->>'x-forwarded-for', ',', 1), 'onbekend');
  v_fout int;
begin
  delete from pb_attempts where at < now() - interval '1 day';
  select count(*) into v_fout from pb_attempts where who = v_who and at > now() - interval '15 minutes';
  if v_fout >= 10 then return 'locked'; end if;
  if encode(digest(coalesce(p_code, ''), 'sha256'), 'hex') in ('4ef95be82f5d92f5213991e26d7072229bfeb6839bec60e18ba58d4ced17398b', 'ce8457d59078a699acb70416f88155a96a906b7b7aad43708402e3a3bcc8a4b4') then
    return null;
  end if;
  insert into pb_attempts(who) values (v_who);
  return 'bad';
end $$;

create or replace function public.pb_row(r public.pb_projects) returns jsonb
language sql immutable as $$
  select r.data || jsonb_build_object('id', r.id, 'kind', r.kind)
$$;

create or replace function public.pb_check(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e text := pb_auth(p_code);
begin
  if e is not null then return jsonb_build_object('error', e); end if;
  return jsonb_build_object('role', 'Beheerder');
end $$;

create or replace function public.pb_list(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e text := pb_auth(p_code);
begin
  if e is not null then return jsonb_build_object('error', e); end if;
  return jsonb_build_object('projects',
    coalesce((select jsonb_agg(pb_row(p) order by p.created_at) from pb_projects p), '[]'::jsonb));
end $$;

-- p_id leeg = nieuw project; anders worden de meegegeven velden samengevoegd met wat er al staat
create or replace function public.pb_save(p_code text, p_id text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e text := pb_auth(p_code); r pb_projects;
begin
  if e is not null then return jsonb_build_object('error', e); end if;
  p_data := coalesce(p_data, '{}'::jsonb) - 'id';
  if p_id is null or p_id = '' then
    insert into pb_projects(kind, data) values (coalesce(p_data->>'kind', 'project'), p_data - 'kind') returning * into r;
  else
    update pb_projects set data = data || (p_data - 'kind'), updated_at = now() where id = p_id returning * into r;
    if not found then return jsonb_build_object('error', 'not_found'); end if;
  end if;
  return jsonb_build_object('project', pb_row(r));
end $$;

create or replace function public.pb_delete(p_code text, p_id text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e text := pb_auth(p_code);
begin
  if e is not null then return jsonb_build_object('error', e); end if;
  delete from pb_projects where id = p_id and kind <> 'team';
  if not found then return jsonb_build_object('error', 'not_found'); end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.pb_log_list(p_code text, p_project text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e text := pb_auth(p_code);
begin
  if e is not null then return jsonb_build_object('error', e); end if;
  return jsonb_build_object('log', coalesce((select jsonb_agg(l.data || jsonb_build_object('id', l.id, 'createdAt', l.created_at) order by l.created_at desc)
    from pb_log l where l.project = p_project), '[]'::jsonb));
end $$;

create or replace function public.pb_log_add(p_code text, p_project text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e text := pb_auth(p_code);
begin
  if e is not null then return jsonb_build_object('error', e); end if;
  if not exists (select 1 from pb_projects where id = p_project) then return jsonb_build_object('error', 'not_found'); end if;
  insert into pb_log(project, data) values (p_project, coalesce(p_data, '{}'::jsonb));
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.pb_auth(text), public.pb_row(public.pb_projects) from public, anon, authenticated;
revoke all on function public.pb_check(text), public.pb_list(text), public.pb_save(text, text, jsonb),
  public.pb_delete(text, text), public.pb_log_list(text, text), public.pb_log_add(text, text, jsonb) from public;
grant execute on function public.pb_check(text), public.pb_list(text), public.pb_save(text, text, jsonb),
  public.pb_delete(text, text), public.pb_log_list(text, text), public.pb_log_add(text, text, jsonb) to anon;

-- lege teamregel (namen en rollen vult de site later in)
insert into public.pb_projects(kind, data)
select 'team', jsonb_build_object('members', '[]'::jsonb, 'tools', '{}'::jsonb)
where not exists (select 1 from public.pb_projects where kind = 'team');

-- ---------- accounts ----------
-- Collega's maken zelf een account (naam uit de teamlijst, e-mail, wachtwoord). Wachtwoorden als bcrypt-hash.
-- Rol: Nick Cambeen is beheerder, anderen krijgen hun eerste rol uit de teamlijst.
create table if not exists public.pb_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null,
  pw text not null,
  role text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.pb_sessions (
  token text primary key,
  user_id uuid not null references public.pb_users(id) on delete cascade,
  expires timestamptz not null default now() + interval '30 days'
);
alter table public.pb_users enable row level security;
alter table public.pb_sessions enable row level security;
revoke all on public.pb_users, public.pb_sessions from anon, authenticated;

create or replace function public.pb_user_json(u public.pb_users) returns jsonb
language sql immutable as $$ select jsonb_build_object('id', u.id, 'email', u.email, 'name', u.name, 'role', u.role) $$;

create or replace function public.pb_new_session(p_user uuid) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare t text := encode(gen_random_bytes(32), 'hex');
begin
  delete from pb_sessions where expires < now();
  insert into pb_sessions(token, user_id) values (t, p_user);
  return t;
end $$;

create or replace function public.pb_register(p_code text, p_email text, p_name text, p_pw text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare e text := pb_auth(p_code); v_email text := lower(trim(coalesce(p_email, ''))); v_role text; m jsonb; u pb_users;
begin
  if e is not null then return jsonb_build_object('error', e); end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then return jsonb_build_object('error', 'email'); end if;
  if length(coalesce(p_pw, '')) < 8 then return jsonb_build_object('error', 'pw_kort'); end if;
  if exists (select 1 from pb_users where email = v_email) then return jsonb_build_object('error', 'bestaat'); end if;
  select x into m from pb_projects t, jsonb_array_elements(t.data->'members') x
    where t.kind = 'team' and lower(x->>'name') = lower(trim(p_name)) limit 1;
  if m is null then return jsonb_build_object('error', 'naam'); end if;
  if exists (select 1 from pb_users where lower(name) = lower(m->>'name')) then return jsonb_build_object('error', 'naam_bezet'); end if;
  v_role := case when m->>'name' = 'Nick Cambeen' then 'Beheerder' else coalesce(m->'roles'->>0, m->>'title', 'Engineer') end;
  insert into pb_users(email, name, pw, role) values (v_email, m->>'name', crypt(p_pw, gen_salt('bf')), v_role) returning * into u;
  return jsonb_build_object('token', pb_new_session(u.id), 'user', pb_user_json(u));
end $$;

create or replace function public.pb_login(p_code text, p_email text, p_pw text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare e text := pb_auth(p_code); v_email text := lower(trim(coalesce(p_email, ''))); u pb_users; v_fout int;
begin
  if e is not null then return jsonb_build_object('error', e); end if;
  select count(*) into v_fout from pb_attempts where who = 'login:' || v_email and at > now() - interval '15 minutes';
  if v_fout >= 10 then return jsonb_build_object('error', 'locked'); end if;
  select * into u from pb_users where email = v_email;
  if u.id is null or u.pw <> crypt(coalesce(p_pw, ''), u.pw) then
    insert into pb_attempts(who) values ('login:' || v_email);
    return jsonb_build_object('error', 'bad_login');
  end if;
  return jsonb_build_object('token', pb_new_session(u.id), 'user', pb_user_json(u));
end $$;

create or replace function public.pb_me(p_code text, p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e text := pb_auth(p_code); u pb_users;
begin
  if e is not null then return jsonb_build_object('error', e); end if;
  select us.* into u from pb_sessions s join pb_users us on us.id = s.user_id where s.token = p_token and s.expires > now();
  if u.id is null then return jsonb_build_object('error', 'sessie'); end if;
  return jsonb_build_object('user', pb_user_json(u));
end $$;

create or replace function public.pb_logout(p_code text, p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e text := pb_auth(p_code);
begin
  if e is not null then return jsonb_build_object('error', e); end if;
  delete from pb_sessions where token = p_token;
  return jsonb_build_object('ok', true);
end $$;

-- teamnamen voor het registratieformulier (zonder rest van de data)
create or replace function public.pb_names(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e text := pb_auth(p_code);
begin
  if e is not null then return jsonb_build_object('error', e); end if;
  return jsonb_build_object('names', coalesce((select jsonb_agg(x->>'name' order by x->>'name') from pb_projects t, jsonb_array_elements(t.data->'members') x
    where t.kind = 'team' and not exists (select 1 from pb_users u where lower(u.name) = lower(x->>'name'))), '[]'::jsonb));
end $$;

revoke all on function public.pb_user_json(public.pb_users), public.pb_new_session(uuid) from public, anon, authenticated;
revoke all on function public.pb_register(text, text, text, text), public.pb_login(text, text, text), public.pb_me(text, text),
  public.pb_logout(text, text), public.pb_names(text) from public;
grant execute on function public.pb_register(text, text, text, text), public.pb_login(text, text, text), public.pb_me(text, text),
  public.pb_logout(text, text), public.pb_names(text) to anon;

-- e-mailadressen van collega's met een account (voor uitnodigingen in Outlook)
create or replace function public.pb_emails(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e text := pb_auth(p_code);
begin
  if e is not null then return jsonb_build_object('error', e); end if;
  return jsonb_build_object('emails', coalesce((select jsonb_object_agg(name, email) from pb_users), '{}'::jsonb));
end $$;
revoke all on function public.pb_emails(text) from public;
grant execute on function public.pb_emails(text) to anon;

-- feedback uit Puls (gaat ook naar Todoist als TODOIST_TOKEN in Vercel staat)
create table if not exists public.pb_feedback (id bigserial primary key, data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now());
alter table public.pb_feedback enable row level security;
revoke all on public.pb_feedback from anon, authenticated;
create or replace function public.pb_feedback_add(p_code text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e text := pb_auth(p_code);
begin
  if e is not null then return jsonb_build_object('error', e); end if;
  if length(coalesce(p_data->>'text','')) < 3 then return jsonb_build_object('error','leeg'); end if;
  insert into pb_feedback(data) values (p_data);
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.pb_feedback_add(text, jsonb) from public;
grant execute on function public.pb_feedback_add(text, jsonb) to anon;
