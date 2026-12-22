import { createClient } from '@supabase/supabase-js';
import { HttpError } from './http.js';

let cachedClient;
let cachedUrl;
let cachedKey;

function clientFor(config) {
  if (!cachedClient || cachedUrl !== config.supabaseUrl || cachedKey !== config.supabaseKey) {
    cachedClient = createClient(config.supabaseUrl, config.supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    cachedUrl = config.supabaseUrl;
    cachedKey = config.supabaseKey;
  }
  return cachedClient;
}

function storageError(error) {
  console.error(`[analytics] Supabase: ${String(error?.message || error).slice(0, 300)}`);
  return new HttpError(503, 'storage_error', 'Analytics storage is unavailable');
}

export async function recordSupabaseVisit(config, visit) {
  const { data, error } = await clientFor(config).rpc('record_analytics_visit', {
    p_visitor_id: visit.visitorId,
    p_session_id: visit.sessionId,
    p_country_code: visit.countryCode,
    p_device_type: visit.deviceType,
    p_browser: visit.browser,
    p_os: visit.os,
    p_page: visit.page,
  });
  if (error) throw storageError(error);
  return Boolean(data);
}

export async function getSupabaseStats(config, days) {
  const { data, error } = await clientFor(config).rpc('get_analytics_stats', { p_days: days });
  if (error) throw storageError(error);
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new HttpError(503, 'storage_error', 'Analytics storage returned an invalid response');
  }
  return data;
}
