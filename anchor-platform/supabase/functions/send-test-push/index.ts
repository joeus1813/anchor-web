// Authenticated owner-only test push, restricted to once per minute.
import { createClient } from 'npm:@supabase/supabase-js@2';
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,apikey,content-type','Access-Control-Allow-Methods':'POST, OPTIONS'};
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,'Content-Type':'application/json'}});
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:cors});
 if(req.method!=='POST')return json({error:'Method not allowed'},405);
 try{
   const auth=req.headers.get('Authorization')||'';if(!auth.startsWith('Bearer '))return json({error:'Unauthorized'},401);
   const url=Deno.env.get('SUPABASE_URL')!,anon=Deno.env.get('SUPABASE_ANON_KEY')!;
   const client=createClient(url,anon,{global:{headers:{Authorization:auth}}});
   const {data:{user},error}=await client.auth.getUser();if(error||!user)return json({error:'Unauthorized'},401);
   const admin=createClient(url,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
   const {data:prior}=await admin.from('push_rate_limits').select('last_test_at').eq('user_id',user.id).maybeSingle();
   if(prior&&Date.now()-new Date(prior.last_test_at).getTime()<60000)return json({error:'Wait 60 seconds between tests'},429);
   const key=Deno.env.get('ONESIGNAL_REST_API_KEY'),app=Deno.env.get('ONESIGNAL_APP_ID');
   if(!key||!app)return json({error:'OneSignal is not configured on the server'},503);
   await admin.from('push_rate_limits').upsert({user_id:user.id,last_test_at:new Date().toISOString()});
   const response=await fetch('https://api.onesignal.com/notifications',{method:'POST',headers:{Authorization:`Key ${key}`,'Content-Type':'application/json'},body:JSON.stringify({app_id:app,target_channel:'push',include_aliases:{external_id:[user.id]},headings:{en:'ANCHOR — Test Notification'},contents:{en:'Your test notification was sent. This is not a security event.'},url:(Deno.env.get('ANCHOR_SITE_URL')||'https://example.com')+'/?app=1&tab=security'})});
   const body=await response.json().catch(()=>({}));
   if(!response.ok)return json({error:'Push provider rejected request',details:body},502);
   return json({ok:true,message:'Push requested. Delivery depends on device settings and subscription status.',provider_response:body.id?'accepted':'accepted-no-id'});
 }catch(e){console.error('test-push',e);return json({error:'Could not send test push'},500)}
});
