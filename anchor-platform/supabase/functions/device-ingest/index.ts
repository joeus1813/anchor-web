// Hardware -> ANCHOR event ingestion.
// Device must be online (Wi-Fi/LTE gateway) and have its per-device secret.
// BLE or a passive RF repeater alone cannot call this endpoint.
import { createClient } from 'npm:@supabase/supabase-js@2';
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
const hex=(buf:Uint8Array)=>Array.from(buf).map(x=>x.toString(16).padStart(2,'0')).join('');
function match(a:string,b:string){if(a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0}
Deno.serve(async req=>{
 if(req.method!=='POST')return json({error:'Method not allowed'},405);
 try{
  const rawToken=req.headers.get('x-anchor-device-token')||'';
  if(!/^[0-9a-f]{64}$/i.test(rawToken))return json({error:'Unauthorized'},401);
  const body=await req.json();
  if(typeof body.device_id!=='string'||!/^[-a-f0-9]{36}$/i.test(body.device_id))return json({error:'Invalid device_id'},400);
  if(body.event_type!=='motion'&&body.event_type!=='heartbeat')return json({error:'Unsupported event'},400);
  const admin=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const [{data:credential},{data:device}]=await Promise.all([
    admin.from('device_credentials').select('token_sha256').eq('device_id',body.device_id).maybeSingle(),
    admin.from('devices').select('id,user_id,armed,stolen').eq('id',body.device_id).maybeSingle()
  ]);
  if(!credential||!device)return json({error:'Unauthorized'},401);
  const digest=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(rawToken))));
  if(!match(digest,credential.token_sha256))return json({error:'Unauthorized'},401);
  // Suppress repetitive movement alarms within the last 30s to reduce spam.
  if(body.event_type==='motion'){
    const cutoff=new Date(Date.now()-30000).toISOString();
    const {data:recent}=await admin.from('events').select('id').eq('device_id',device.id).eq('source','hardware').eq('event_type','motion').gte('created_at',cutoff).limit(1);
    if(recent?.length)return json({ok:true,deduplicated:true});
  }
  const title=body.event_type==='motion'?'Motion detected by connected device':'Device heartbeat';
  const {error}=await admin.from('events').insert({user_id:device.user_id,device_id:device.id,source:'hardware',event_type:body.event_type,title,details:'Received from authenticated hardware. No GPS coordinates supplied.'});
  if(error)throw error;
  let push='skipped';
  if(body.event_type==='motion' && device.armed){
    const key=Deno.env.get('ONESIGNAL_REST_API_KEY'),app=Deno.env.get('ONESIGNAL_APP_ID');
    if(key&&app){
      const response=await fetch('https://api.onesignal.com/notifications',{method:'POST',headers:{Authorization:`Key ${key}`,'Content-Type':'application/json'},body:JSON.stringify({app_id:app,target_channel:'push',include_aliases:{external_id:[device.user_id]},headings:{en:'ANCHOR Security Alert'},contents:{en:'A registered device reported movement. Open Anchor to review.'},url:(Deno.env.get('ANCHOR_SITE_URL')||'https://example.com')+'/?app=1&tab=security'})});
      push=response.ok?'requested':'provider-error';if(!response.ok)console.error('OneSignal push failed',response.status,await response.text());
    }
  }
  return json({ok:true,push});
 }catch(e){console.error('device-ingest error',e);return json({error:'Device event could not be processed'},500)}
});
