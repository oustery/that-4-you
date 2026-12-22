import { HttpError } from './http.js';
import { getMemoryStats, recordMemoryVisit } from './memory-store.js';
import { getSupabaseStats, recordSupabaseVisit } from './supabase-store.js';

function assertAvailable(config) {
  if (!config.available) {
    throw new HttpError(503, 'analytics_unavailable', 'Analytics storage is not configured');
  }
}

export async function recordVisit(config, visit) {
  assertAvailable(config);
  if (config.mode === 'memory' && config.memoryAllowed) return recordMemoryVisit(visit);
  if (config.mode === 'supabase' && config.supabaseConfigured) return recordSupabaseVisit(config, visit);
  throw new HttpError(503, 'analytics_unavailable', 'Analytics storage is not configured');
}

export async function getStats(config, days) {
  assertAvailable(config);
  if (config.mode === 'memory' && config.memoryAllowed) return getMemoryStats(days);
  if (config.mode === 'supabase' && config.supabaseConfigured) return getSupabaseStats(config, days);
  throw new HttpError(503, 'analytics_unavailable', 'Analytics storage is not configured');
}
