// Signed OneSignal identity token for authenticated Supabase users.
// Requires ONESIGNAL_IDENTITY_PRIVATE_KEY (PEM ES256) and ONESIGNAL_APP_ID server secrets.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { importPKCS8, SignJWT } from 'npm:jose@5.9.6';
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,apikey,content-type','Access-Control-Allow-Methods':'POST, OPTIONS'};
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,'Content-Type':'application/json','Cache-Control':'no-store'}});
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:cors});
 if(req.method!=='POST')return json({error:'Method not allowed'},405);
 try{
  const auth=req.headers.get('Authorization')||'';if(!auth.startsWith('Bearer '))return json({error:'Unauthorized'},401);
  const url=Deno.env.get('SUPABASE_URL')!,anon=Deno.env.get('SUPABASE_ANON_KEY')!;
  const client=createClient(url,anon,{global:{headers:{Authorization:auth}}});
  const {data:{user},error}=await client.auth.getUser();if(error||!user)return json({error:'Unauthorized'},401);
  const app=Deno.env.get('ONESIGNAL_APP_ID');
  const secret=Deno.env.get('ONESIGNAL_IDENTITY_PRIVATE_KEY')?.replace(/\\n/g,'\n');
  if(!app||!secret)return json({error:'Push identity signing not configured'},503);
  const pk=await importPKCS8(secret,'ES256');
  const jwt=await new SignJWT({identity:{external_id:user.id}})
    .setProtectedHeader({alg:'ES256',typ:'JWT'}).setIssuer(app)
    .setExpirationTime('45m').sign(pk);
  return json({jwt});
 }catch(e){console.error('push-identity-token',e);return json({error:'Could not sign push identity'},500)}
});
