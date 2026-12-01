// Called by an authenticated owner to issue a device-specific ingestion token ONCE.
// Must run as Supabase Edge Function. Store SUPABASE_SERVICE_ROLE_KEY only in server secrets.
import { createClient } from 'npm:@supabase/supabase-js@2';
const cors = { 'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'authorization, apikey, content-type', 'Access-Control-Allow-Methods':'POST, OPTIONS' };
const respond = (data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,'Content-Type':'application/json'}});
const hex=(buf:Uint8Array)=>Array.from(buf).map(x=>x.toString(16).padStart(2,'0')).join('');
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:cors});
 if(req.method!=='POST')return respond({error:'Method not allowed'},405);
 try {
  const url=Deno.env.get('SUPABASE_URL')!,anon=Deno.env.get('SUPABASE_ANON_KEY')!,service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const auth=req.headers.get('Authorization')||''; if(!auth.startsWith('Bearer '))return respond({error:'Unauthorized'},401);
  const publicClient=createClient(url,anon,{global:{headers:{Authorization:auth}}});
  const {data:{user},error:authErr}=await publicClient.auth.getUser(); if(authErr||!user)return respond({error:'Unauthorized'},401);
  const {device_id}=await req.json();
  if(typeof device_id!=='string'||!/^[-a-f0-9]{36}$/i.test(device_id))return respond({error:'Invalid device ID'},400);
  const admin=createClient(url,service);
  const {data:device,error:dbErr}=await admin.from('devices').select('id').eq('id',device_id).eq('user_id',user.id).single();
  if(dbErr||!device)return respond({error:'Device not owned by this user'},403);
  const token=hex(crypto.getRandomValues(new Uint8Array(32)));
  const digest=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))));
  const {error}=await admin.from('device_credentials').upsert({device_id,token_sha256:digest});
  if(error)throw error;
  // Never store this token in the user-visible browser, database, or screenshots after provisioning.
  return respond({device_id,device_token:token,message:'This token is shown only once. Copy it securely into the hardware firmware.'});
 }catch(e){console.error('provision-device',e);return respond({error:'Could not provision this device'},500)}
});
