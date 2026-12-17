-- Database voor het projectmanagement systeem (/projecten/).
-- Staat nu in het Supabase-project mhvooofmvijbumkokaoe (gedeeld, eigen pb_-tabellen). Opnieuw opbouwen: dit hele bestand in de SQL-editor draaien,
-- daarna SB_URL en SB_KEY in projecten/index.html aanpassen.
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
