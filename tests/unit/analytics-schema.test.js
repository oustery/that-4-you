import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const sql = readFileSync(new URL('../../supabase/migrations/20261218000000_analytics.sql', import.meta.url), 'utf8');

test('Supabase migration has private RLS storage and service-role-only functions', () => {
  assert.match(sql, /create table if not exists public\.analytics_visits/);
  assert.match(sql, /alter table public\.analytics_visits enable row level security/);
  assert.match(sql, /revoke all on table public\.analytics_visits from public, anon, authenticated/);
  assert.match(sql, /create or replace function public\.record_analytics_visit/);
  assert.match(sql, /create or replace function public\.get_analytics_stats/);
  assert.match(sql, /grant execute on function public\.get_analytics_stats\(integer\) to service_role/);
  assert.doesNotMatch(sql, /create policy/i);
});

test('visit schema stores no raw IP, User-Agent, name or precise coordinates', () => {
  const table = sql.split('create or replace function')[0];
  assert.doesNotMatch(table, /ip_address|user_agent|latitude|longitude|visitor_name|email/i);
  for (const column of ['visitor_id', 'session_id', 'visited_at', 'country_code', 'device_type', 'browser', 'os', 'page', 'is_returning']) {
    assert.match(table, new RegExp(column));
  }
});
