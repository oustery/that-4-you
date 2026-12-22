const DEFAULT_SESSION_HOURS = 8;

function firstValue(...values) {
  return values.find((value) => typeof value === 'string' && value.trim())?.trim() || '';
}

export function getAnalyticsConfig(env = process.env) {
  const supabaseUrl = firstValue(env.SUPABASE_URL).replace(/\/+$/, '');
  const supabaseKey = firstValue(env.SUPABASE_SERVICE_ROLE_KEY, env.SUPABASE_SECRET_KEY);
  const hasSupabaseSettings = Boolean(supabaseUrl || supabaseKey);
  const requestedMode = firstValue(env.ANALYTICS_STORAGE).toLowerCase();
  const mode = requestedMode || (hasSupabaseSettings ? 'supabase' : 'memory');
  const isVercel = env.VERCEL === '1';
  const memoryAllowed = mode === 'memory' && (!isVercel || env.ALLOW_MEMORY_ANALYTICS === 'true');
  const supabaseConfigured = mode === 'supabase' && Boolean(supabaseUrl && supabaseKey);
  const demoMode = mode === 'memory' && memoryAllowed && !isVercel;
  const configuredPassword = firstValue(env.ADMIN_PASSWORD);
  const sessionHours = Math.min(168, Math.max(1, Number.parseInt(env.ADMIN_SESSION_HOURS || DEFAULT_SESSION_HOURS, 10) || DEFAULT_SESSION_HOURS));

  return {
    mode,
    isVercel,
    supabaseUrl,
    supabaseKey,
    supabaseConfigured,
    memoryAllowed,
    available: memoryAllowed || supabaseConfigured,
    adminPassword: configuredPassword,
    adminConfigured: Boolean(configuredPassword),
    sessionSecret: firstValue(env.ADMIN_SESSION_SECRET) || `derived:${configuredPassword}`,
    demoMode,
    sessionHours,
    trackingEnabled: env.ANALYTICS_ENABLED !== 'false',
    allowTestHeaders: env.ANALYTICS_ALLOW_TEST_HEADERS === 'true' || (env.ANALYTICS_ALLOW_TEST_HEADERS !== 'false' && mode === 'memory' && !isVercel),
    allowTestReset: env.ANALYTICS_ALLOW_TEST_RESET === 'true' && mode === 'memory' && !isVercel,
  };
}

export function publicAnalyticsConfig(config) {
  return {
    mode: config.mode,
    available: config.available,
    adminConfigured: config.adminConfigured,
    demoMode: config.demoMode,
    trackingEnabled: config.trackingEnabled,
  };
}
