// Public client-side configuration. NEVER place service-role, OneSignal REST, or device secrets here.
window.ANCHOR_CONFIG = {
  supabaseUrl: '',      // Example: https://your-project.supabase.co
  supabaseAnonKey: '',  // Supabase publishable/anon key ONLY; RLS must be enabled
  oneSignalAppId: '',   // Optional: OneSignal public app ID
  productionMode: true // Public account area is locked until Supabase Auth is configured
};
