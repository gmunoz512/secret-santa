// Package exact tested source files; this script never connects to production.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { execFileSync } from "node:child_process";
const out = "release-bundle";
mkdirSync(out,{recursive:true});
const migrations=["account_phone_candidate.sql","organizer_ownership_candidate.sql","draw_reset_candidate.sql","organizer_delivery_candidate.sql"];
const edge=["supabase/functions/notify/index.ts","supabase/functions/draw/index.ts","supabase/functions/_shared/notify.ts","supabase/functions/_shared/draw.ts","supabase/functions/_shared/scheduled.ts"];
const paths=[...migrations.map(n=>"tests/sql/"+n),...edge,"RELEASE_CHECKLIST.md","NOTIFICATION_SETUP.md"];
const manifest={commit:execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim(),migrationOrder:migrations,files:[]};
for(const path of paths){
 const dest=join(out,path);
 mkdirSync(dirname(dest),{recursive:true});copyFileSync(path,dest);
 const bytes=readFileSync(dest);
 manifest.files.push({path,bytes:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")});
}
const combined=migrations.map(n=>"-- "+n+"\n"+readFileSync("tests/sql/"+n,"utf8")).join("\n\n");
writeFileSync(join(out,"ordered-candidate.sql"),combined);
manifest.files.push({path:"ordered-candidate.sql",bytes:Buffer.byteLength(combined),sha256:createHash("sha256").update(combined).digest("hex")});
writeFileSync(join(out,"manifest.json"),JSON.stringify(manifest,null,2)+"\n");
console.log("Packaged tested migration candidates, edge sources and release manifest for "+manifest.commit);
