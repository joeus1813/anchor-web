// Delete authenticated owner's account and cascaded data. Irreversible.
import { createClient } from 'npm:@supabase/supabase-js@2';
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,apikey,content-type','Access-Control-Allow-Methods':'POST, OPTIONS'};
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,'Content-Type':'application/json'}});
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:cors});
 if(req.method!=='POST')return json({error:'Method not allowed'},405);
 try{
  const auth=req.headers.get('Authorization')||'';
  if(!auth.startsWith('Bearer '))return json({error:'Unauthorized'},401);
  const publicClient=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_ANON_KEY')!,{global:{headers:{Authorization:auth}}});
  const {data:{user},error}=await publicClient.auth.getUser();if(error||!user)return json({error:'Unauthorized'},401);
  const body=await req.json();if(body.confirmation!=='DELETE MY ACCOUNT'||body.email!==user.email)return json({error:'Confirmation phrase or email incorrect'},400);
  const admin=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const {error:deleted}=await admin.auth.admin.deleteUser(user.id);
  if(deleted)throw deleted;
  return json({ok:true,message:'Account deleted; associated records are removed by database cascade.'});
 }catch(e){console.error('delete account',e);return json({error:'Account deletion failed; contact support'},500)}
});
