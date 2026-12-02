/* ANCHOR Cloud adapter. Only public Supabase client keys may be included in config.js.
   The database's Row Level Security policies are the authoritative access control. */
(() => {
  'use strict';
  const cfg = window.ANCHOR_CONFIG || {};
  let client = null;
  let push = null;
  let initialized = false;
  let recoveryDetected = false;
  const hasConfig = Boolean(cfg.supabaseUrl && cfg.supabaseAnonKey);
  function loadScript(url) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = url; s.async = true;
      let timeout = setTimeout(() => reject(new Error('Timed out loading '+url)), 12000);
      s.onload = () => { clearTimeout(timeout); resolve(); };
      s.onerror = () => { clearTimeout(timeout); reject(new Error('Could not load '+url)); };
      document.head.appendChild(s);
    });
  }
  function normalizeError(error) {
    return error?.message || String(error || 'Unknown server error');
  }
  async function init() {
    if (initialized) return { enabled: !!client, configured: hasConfig };
    initialized = true;
    if (!hasConfig) return { enabled: false, configured: false };
    if (!/^https:\/\//.test(cfg.supabaseUrl)) throw new Error('Supabase URL must be HTTPS');
    await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js');
    if (!window.supabase?.createClient) throw new Error('Supabase SDK could not initialize');
    client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
      auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true }
    });
    client.auth.onAuthStateChange(event => { if(event==='PASSWORD_RECOVERY') recoveryDetected=true; });
    return { enabled: true, configured: true };
  }
  function db() { if (!client) throw new Error('Supabase is not connected'); return client; }
  async function currentUser() {
    const { data, error } = await db().auth.getUser();
    if(error && error.name !== 'AuthSessionMissingError' && error.status !== 400) throw new Error(normalizeError(error));
    return data?.user || null;
  }
  async function signIn(email,password) {
    const { data,error } = await db().auth.signInWithPassword({ email,password });
    if (error) throw new Error(normalizeError(error)); return data.user;
  }
  async function signUp(email,password) {
    const { data,error } = await db().auth.signUp({ email,password });
    if (error) throw new Error(normalizeError(error)); return data;
  }
  async function requestPasswordReset(email){const {error}=await db().auth.resetPasswordForEmail(email);if(error)throw new Error(normalizeError(error));}
  async function updatePassword(password){const {error}=await db().auth.updateUser({password});if(error)throw new Error(normalizeError(error));recoveryDetected=false;}
  async function signOut() {
    recoveryDetected=false;await signOutPush().catch(()=>{});
    const {error}=await db().auth.signOut(); if(error) throw new Error(normalizeError(error));
  }
  async function list(table,order='created_at') {
    const user=await currentUser(); if(!user) throw new Error('Sign in to load private data');
    const {data,error}=await db().from(table).select('*').eq('user_id',user.id).order(order,{ascending:false});
    if(error) throw new Error(normalizeError(error)); return data||[];
  }
  async function saveDevice(values) {
    const user=await currentUser(); if(!user) throw new Error('Sign in required');
    const safeKeys=['name','type','make','model','serial_number','color','registration_status','findmy_enabled','findmy_link','armed','stolen'];
    const data={user_id:user.id}; for(const k of safeKeys) if(Object.hasOwn(values,k)) data[k]=values[k];
    if(values.id) data.id=values.id;
    let result;
    if(values.id) result=await db().from('devices').update(data).eq('id',values.id).eq('user_id',user.id).select('*').single();
    else result=await db().from('devices').insert(data).select('*').single();
    if(result.error) throw new Error(normalizeError(result.error)); return result.data;
  }
  async function deleteDevice(id) {
    const user=await currentUser(); if(!user) throw new Error('Sign in required');
    const {error}=await db().from('devices').delete().eq('id',id).eq('user_id',user.id);
    if(error) throw new Error(normalizeError(error));
  }
  async function addEvent(values) {
    const user=await currentUser(); if(!user) throw new Error('Sign in required');
    const source=values.source==='manual' ? 'manual' : 'demo';
    const {data,error}=await db().from('events').insert({user_id:user.id,device_id:values.device_id,event_type:values.event_type,title:values.title,details:values.details||'',source}).select('*').single();
    if(error) throw new Error(normalizeError(error)); return data;
  }
  async function saveReport(values) {
    const user=await currentUser(); if(!user) throw new Error('Sign in required');
    const clean={ user_id:user.id,device_id:values.device_id,incident_at:values.incident_at, location_note:values.location_note||'',description:values.description||'',findmy_link:values.findmy_link||'',status:'draft' };
    const {data,error}=await db().from('reports').insert(clean).select('*').single();
    if(error) throw new Error(normalizeError(error)); return data;
  }
  async function saveFeedback(values) {
    const user=await currentUser(); if(!user) throw new Error('Sign in required');
    const {data,error}=await db().from('pilot_feedback').insert({user_id:user.id,rating:Number(values.rating),comments:values.comments||'',scenario:values.scenario||'general'}).select('*').single();
    if(error) throw new Error(normalizeError(error)); return data;
  }
  async function invoke(name,body) {
    const {data,error}=await db().functions.invoke(name,{body});
    if(error) throw new Error(normalizeError(error)); return data;
  }
  async function initPush() {
    if (!cfg.oneSignalAppId) throw new Error('OneSignal is not configured');
    if (!client) throw new Error('Sign in to the cloud account first');
    const user=await currentUser(); if(!user) throw new Error('Sign in before enabling notifications');
    if (!window.isSecureContext || !('serviceWorker' in navigator)) throw new Error('Secure HTTPS hosting is required');
    if (!push) {
      window.OneSignalDeferred = window.OneSignalDeferred || [];
      await loadScript('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js');
      push=await new Promise((resolve,reject)=>{
        window.OneSignalDeferred.push(async OneSignal => {
          try { await OneSignal.init({ appId:cfg.oneSignalAppId,allowLocalhostAsSecureOrigin:false }); resolve(OneSignal); }
          catch(e) { reject(e); }
        });
      });
    }
    // Signed identity proof prevents a browser from claiming another owner's OneSignal ID.
    const identity=await invoke('push-identity-token',{});
    if(!identity?.jwt) throw new Error('Push identity server is not configured');
    if(!push.__anchorJwtRefreshInstalled){
      push.User.addEventListener('userJwtInvalidated',async event=>{
        try{
          const refreshed=await invoke('push-identity-token',{});
          if(refreshed?.jwt)await push.updateUserJwt(event.externalId,refreshed.jwt);
        }catch(err){console.error('Could not refresh push authentication',normalizeError(err))}
      });
      push.__anchorJwtRefreshInstalled=true;
    }
    await push.login(user.id,identity.jwt);
    return push;
  }
  async function requestPush() {
    const os=await initPush();
    await os.Notifications.requestPermission();
    return os.Notifications.permission;
  }
  async function signOutPush() { if(push) await push.logout(); }
  window.ANCHOR_BACKEND={ config:cfg,hasConfig,init,db:()=>client,currentUser,signIn,signUp,signOut,requestPasswordReset,updatePassword,wasRecovery:()=>recoveryDetected,list,saveDevice,deleteDevice,addEvent,saveReport,saveFeedback,invoke,initPush,requestPush };
})();
