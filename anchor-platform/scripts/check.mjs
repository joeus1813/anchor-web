import fs from 'node:fs';
import path from 'node:path';

// Fast, dependency-free repository checks; NOT a penetration test or integration test.
const must = ['index.html','prototype.html','src/product.css','src/prototype.css','src/prototype.js','assets/frame-concept.svg','privacy.html','terms.html','config.js','src/app.js','src/backend.js','src/styles.css','src/console.css','assets/anchor-mark.png','assets/anchor-logo.png','manifest.webmanifest','OneSignalSDKWorker.js','vercel.json','supabase/config.toml','supabase/migrations/202612010001_init.sql','supabase/functions/device-ingest/index.ts','supabase/functions/provision-device/index.ts','supabase/functions/send-test-push/index.ts','supabase/functions/push-identity-token/index.ts','supabase/functions/delete-account/index.ts'];
let failures=0;
function fail(message){console.error('FAIL:',message);failures++}
for(const filename of must){if(!fs.existsSync(filename)||!fs.statSync(filename).size)fail('Missing/empty '+filename)}
const html=fs.readFileSync('index.html','utf8');
for(const marker of ['id="site"','id="app-root"','/src/app.js','/src/console.css','/assets/anchor-mark.png'])if(!html.includes(marker))fail('Index missing '+marker);
const preview=fs.readFileSync('prototype.html','utf8');
for(const marker of ['Simulation only','id="motion"','id="report"','/src/prototype.js'])if(!preview.includes(marker))fail('Prototype missing '+marker);
const app=fs.readFileSync('src/app.js','utf8');
for(const marker of ['Simulated motion detected','Apple Find My','not connected','delete-account-form','provision-device','function lockedShell()','console-dashboard-grid'])if(!app.includes(marker))fail('App missing '+marker);
if(!/productionMode:\s*true/.test(fs.readFileSync('config.js','utf8')))fail('Public build must require authenticated cloud access');
const schema=fs.readFileSync('supabase/migrations/202612010001_init.sql','utf8');
for(const marker of ['enable row level security','owner reads devices','owner reads events','device_credentials','token_sha256'])if(!schema.includes(marker))fail('Schema missing '+marker);
for(const filename of ['config.js','config.example.js']){
 const file=fs.readFileSync(filename,'utf8');
 for(const secret of ['SUPABASE_SERVICE_ROLE_KEY','ONESIGNAL_REST_API_KEY','ONESIGNAL_IDENTITY_PRIVATE_KEY']){
  if(new RegExp(secret+'\\s*:\\s*[\'\"`][^\'\"`]+').test(file))fail('A secret may be hardcoded in '+filename);
 }
}
console.log(`${failures?'FAILED':'PASS'}: ${must.length} required files and design/security markers verified.`);
if(failures)process.exitCode=1;
