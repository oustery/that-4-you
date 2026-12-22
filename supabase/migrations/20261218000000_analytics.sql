-- Anonymous, privacy-minimised visit analytics. Apply in the Supabase SQL editor
-- or with `supabase db push`. No anon/authenticated read policy is created.
create extension if not exists pgcrypto;

create table if not exists public.analytics_visits (
  id bigint generated always as identity primary key,
  visitor_id text not null check (visitor_id ~ '^[A-Za-z0-9_-]{8,80}$'),
  session_id text not null check (session_id ~ '^[A-Za-z0-9_-]{8,80}$'),
  visited_at timestamptz not null default now(),
  country_code text check (country_code is null or country_code ~ '^[A-Z]{2}$'),
  device_type text not null check (device_type in ('desktop', 'mobile', 'tablet', 'unknown')),
  browser text not null check (char_length(browser) between 1 and 50),
  os text not null check (char_length(os) between 1 and 50),
  page text not null check (char_length(page) between 1 and 200),
  is_returning boolean not null default false
);

create index if not exists analytics_visits_visited_at_idx
  on public.analytics_visits (visited_at desc);
create index if not exists analytics_visits_visitor_idx
  on public.analytics_visits (visitor_id, visited_at desc);
create index if not exists analytics_visits_country_idx
  on public.analytics_visits (country_code, visited_at desc);

alter table public.analytics_visits enable row level security;
revoke all on table public.analytics_visits from public, anon, authenticated;

create or replace function public.record_analytics_visit(
  p_visitor_id text,
  p_session_id text,
  p_country_code text,
  p_device_type text,
  p_browser text,
  p_os text,
  p_page text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_returning boolean;
begin
  if p_visitor_id is null or p_visitor_id !~ '^[A-Za-z0-9_-]{8,80}$'
    or p_session_id is null or p_session_id !~ '^[A-Za-z0-9_-]{8,80}$' then
    raise exception 'Invalid anonymous identifier';
  end if;
  if p_country_code is not null and p_country_code !~ '^[A-Z]{2}$' then
    raise exception 'Invalid country code';
  end if;
  if p_device_type not in ('desktop', 'mobile', 'tablet', 'unknown') then
    raise exception 'Invalid device type';
  end if;
  if char_length(p_browser) not between 1 and 50
    or char_length(p_os) not between 1 and 50
    or char_length(p_page) not between 1 and 200 then
    raise exception 'Invalid visit metadata';
  end if;

  select exists (
    select 1 from public.analytics_visits
    where visitor_id = p_visitor_id
    limit 1
  ) into v_returning;

  insert into public.analytics_visits (
    visitor_id, session_id, country_code, device_type, browser, os, page, is_returning
  ) values (
    p_visitor_id, p_session_id, p_country_code, p_device_type,
    p_browser, p_os, p_page, v_returning
  );

  return v_returning;
end;
$$;

revoke all on function public.record_analytics_visit(text, text, text, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.record_analytics_visit(text, text, text, text, text, text, text)
  to service_role;

create or replace function public.get_analytics_stats(p_days integer default 30)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_days integer := least(greatest(coalesce(p_days, 30), 7), 365);
  v_since timestamptz := date_trunc('day', now()) - make_interval(days => v_days - 1);
  v_result jsonb;
begin
  with filtered as (
    select * from public.analytics_visits where visited_at >= v_since
  ), country_stats as (
    select country_code as code, count(*) as visits,
      count(distinct visitor_id) as visitors
    from filtered where country_code is not null group by country_code
  ), device_stats as (
    select device_type as name, count(*) as visits,
      count(distinct visitor_id) as visitors
    from filtered group by device_type
  ), browser_stats as (
    select browser as name, count(*) as visits,
      count(distinct visitor_id) as visitors
    from filtered group by browser
  )
  select jsonb_build_object(
    'rangeDays', v_days,
    'generatedAt', now(),
    'totals', (
      select jsonb_build_object(
        'visits', count(*),
        'visitors', count(distinct visitor_id),
        'returningVisitors', count(distinct visitor_id) filter (where is_returning),
        'countries', count(distinct country_code) filter (where country_code is not null),
        'today', count(*) filter (where visited_at >= date_trunc('day', now())),
        'last7Days', count(*) filter (
          where visited_at >= date_trunc('day', now()) - interval '6 days'
        )
      ) from filtered
    ),
    'daily', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'date', to_char(d.day at time zone 'UTC', 'YYYY-MM-DD'),
        'visits', coalesce(a.visits, 0),
        'visitors', coalesce(a.visitors, 0)
      ) order by d.day), '[]'::jsonb)
      from (
        select generate_series(v_since, date_trunc('day', now()), interval '1 day') as day
      ) d
      left join (
        select date_trunc('day', visited_at) as day, count(*) as visits,
          count(distinct visitor_id) as visitors
        from filtered group by 1
      ) a on a.day = d.day
    ),
    'countries', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'code', s.code, 'visits', s.visits, 'visitors', s.visitors
      ) order by s.visits desc, s.code), '[]'::jsonb)
      from country_stats s
    ),
    'devices', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'name', s.name, 'visits', s.visits, 'visitors', s.visitors
      ) order by s.visits desc, s.name), '[]'::jsonb)
      from device_stats s
    ),
    'browsers', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'name', s.name, 'visits', s.visits, 'visitors', s.visitors
      ) order by s.visits desc, s.name), '[]'::jsonb)
      from browser_stats s
    ),
    'recentVisits', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', r.id,
        'visitorId', r.visitor_id,
        'visitedAt', r.visited_at,
        'countryCode', r.country_code,
        'deviceType', r.device_type,
        'browser', r.browser,
        'os', r.os,
        'page', r.page,
        'isReturning', r.is_returning
      ) order by r.visited_at desc), '[]'::jsonb)
      from (
        select * from public.analytics_visits
        order by visited_at desc limit 50
      ) r
    )
  ) into v_result;

  return v_result;
end;
$$;

revoke all on function public.get_analytics_stats(integer) from public, anon, authenticated;
grant execute on function public.get_analytics_stats(integer) to service_role;
