// Public client-side configuration. NEVER place service-role, OneSignal REST, or device secrets here.
window.ANCHOR_CONFIG = {
  supabaseUrl: 'https://zknysvocwpssxntuppev.supabase.co',
  supabaseAnonKey: 'sb_publishable_g5so1TXsLheFtlExS8eBPQ_C1Nds0Qy', // Supabase publishable/anon key ONLY; RLS must be enabled
  oneSignalAppId: '',   // Optional: OneSignal public app ID
  hardwareReady: false, // Enable only after hardware integration is verified
  pushReady: false,     // Enable only after push functions and delivery are verified
  productionMode: true // Public account area is locked until Supabase Auth is configured
};
