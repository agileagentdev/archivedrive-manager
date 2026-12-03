import fs from 'node:fs';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';

// Single controller owns this data root. No automatic purge anywhere.
export function syncDir(dir) {
  if(process.platform==='win32') return false; // Windows durability requires native validation.
  const fd=fs.openSync(dir,'r'); try {fs.fsyncSync(fd);} finally {fs.closeSync(fd);} return true;
}
export function durableWrite(file,data) {
  const fd=fs.openSync(file,'wx',0o600); try {fs.writeFileSync(fd,data);fs.fsyncSync(fd);} finally {fs.closeSync(fd);}
  syncDir(path.dirname(file));
}
export function hashes(file) {
  const md5=createHash('md5'),sha=createHash('sha256');const fd=fs.openSync(file,'r');let size=0;
  try {const b=Buffer.alloc(1024*1024);let n;while((n=fs.readSync(fd,b,0,b.length,null))>0){const chunk=b.subarray(0,n);md5.update(chunk);sha.update(chunk);size+=n;}} finally{fs.closeSync(fd);}
  return {size,md5:md5.digest('hex'),sha256:sha.digest('hex')};
}
export function safeId(s){if(typeof s!=='string'||! /^[a-zA-Z0-9_-]{1,80}$/.test(s)||/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i.test(s))throw Error('Invalid ID');return s;}
export function validTarget(s){if(typeof s!=='string'|| !/^[A-Za-z0-9][A-Za-z0-9_.-]*\/.+/.test(s)||s.includes('\\')||s.includes(':')||/[\x00-\x1f]/.test(s)||s.split('/').some(x=>!x||x==='.'||x==='..'))throw Error('Expected item/file path');return s;}
export function openDb(file){const db=new DatabaseSync(file);db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA foreign_keys=ON;');return db;}
export const defaults={cacheLimitBytes:50*1024**3,minFreeBytes:25*1024**3,retentionDays:7,accounts:[]};
export class Store {
 constructor(root,{freeBytes}={}){
  this.root=path.resolve(root);this.spool=path.join(this.root,'spool');this.backups=path.join(this.root,'backups');
  for(const d of [this.root,this.spool,this.backups])fs.mkdirSync(d,{recursive:true,mode:0o700});
  this.file=path.join(this.root,'state.sqlite');this.db=openDb(this.file);
  this.db.exec(`CREATE TABLE IF NOT EXISTS settings(id INTEGER PRIMARY KEY CHECK(id=1),value TEXT NOT NULL);
   CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY,account TEXT NOT NULL,target TEXT NOT NULL,size INTEGER NOT NULL,md5 TEXT NOT NULL,sha256 TEXT NOT NULL,state TEXT NOT NULL,error TEXT,attempts INTEGER NOT NULL DEFAULT 0);
   CREATE TABLE IF NOT EXISTS events(seq INTEGER PRIMARY KEY,id TEXT NOT NULL,state TEXT NOT NULL,detail TEXT,at TEXT NOT NULL);
   CREATE UNIQUE INDEX IF NOT EXISTS active_target ON jobs(account,target) WHERE state != 'verified';`);
  this.db.prepare('INSERT OR IGNORE INTO settings VALUES(1,?)').run(JSON.stringify(defaults));
  this.freeBytes=freeBytes??(()=>{const s=fs.statfsSync(this.spool);return s.bavail*s.bsize;});
 }
 close(){this.db.close();}
 tx(f){this.db.exec('BEGIN IMMEDIATE');try{const r=f();this.db.exec('COMMIT');return r;}catch(e){this.db.exec('ROLLBACK');throw e;}}
 config(){return JSON.parse(this.db.prepare('SELECT value FROM settings WHERE id=1').get().value);}
 setConfig(c){if(Object.keys(c).some(k=>!['cacheLimitBytes','minFreeBytes','retentionDays','accounts'].includes(k)))throw Error('Unknown setting; secrets not supported');const v={...this.config(),...c};for(const k of ['cacheLimitBytes','minFreeBytes'])if(!Number.isSafeInteger(v[k])||v[k]<0)throw Error('Invalid capacity');if(!Number.isInteger(v.retentionDays)||v.retentionDays<1)throw Error('Invalid retention');if(!Array.isArray(v.accounts))throw Error('Invalid accounts');const ids=new Set(),letters=new Set();for(const a of v.accounts){safeId(a.id);for(const k of ['auto','readOnly'])if(a[k]!==undefined&&typeof a[k]!=='boolean')throw Error('Invalid account flag');if(!/^[D-Z]:$/.test(a.drive)||ids.has(a.id.toLowerCase())||letters.has(a.drive))throw Error('Duplicate or invalid account/drive');ids.add(a.id.toLowerCase());letters.add(a.drive);if(Object.keys(a).some(k=>!['id','drive','name','auto','readOnly'].includes(k)))throw Error('Secrets and unknown fields not accepted');} this.db.prepare('UPDATE settings SET value=? WHERE id=1').run(JSON.stringify(v));return v;}
 dir(a,id){return path.join(this.spool,safeId(a),safeId(id));}
 event(id,state,detail=null){this.db.prepare('INSERT INTO events(id,state,detail,at) VALUES(?,?,?,?)').run(id,state,detail,new Date().toISOString());}
 state(id,state,error=null){this.tx(()=>{if(this.db.prepare('UPDATE jobs SET state=?,error=? WHERE id=?').run(state,error,id).changes!==1)throw Error('Unknown job');this.event(id,state,error);});}
 get(id){return this.db.prepare('SELECT * FROM jobs WHERE id=?').get(id);}
 all(){return this.db.prepare('SELECT * FROM jobs ORDER BY id').all();}
 usage(){let total=0;const walk=d=>{for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory())walk(p);else if(e.isFile())total+=fs.statSync(p).size;}};walk(this.spool);return total;}
 admit(size){const c=this.config();if(this.usage()+size>c.cacheLimitBytes||this.freeBytes()-size<c.minFreeBytes)throw Error('CACHE_CAPACITY: pending files preserved');}
 insert(m){this.tx(()=>{this.db.prepare('INSERT INTO jobs(id,account,target,size,md5,sha256,state) VALUES(?,?,?,?,?,?,?)').run(m.id,m.account,m.target,m.size,m.md5,m.sha256,'pending');this.event(m.id,'pending');});}
 enqueue(account,target,source){safeId(account);validTarget(target);if(!this.config().accounts.some(a=>a.id===account&&!a.readOnly))throw Error('Account not writable');if(this.db.prepare("SELECT id FROM jobs WHERE account=? AND target=? AND state!='verified'").get(account,target))throw Error('Target already pending');const stat=fs.statSync(source);if(!stat.isFile())throw Error('Not a regular file');this.admit(stat.size);const id=randomUUID(),dir=this.dir(account,id);fs.mkdirSync(dir,{recursive:true,mode:0o700});syncDir(this.spool);syncDir(path.dirname(dir));
  const m={id,account,target,...hashes(source)};this.admit(m.size);durableWrite(path.join(dir,'manifest.json'),JSON.stringify(m));const partial=path.join(dir,'payload.partial'),final=path.join(dir,'payload');
  const input=fs.openSync(source,'r');let out;try{out=fs.openSync(partial,'wx',0o600);const b=Buffer.alloc(1024*1024);let n,remaining=m.size;while((n=fs.readSync(input,b,0,b.length,null))>0){if(n>remaining)throw Error('Source grew');let off=0;while(off<n)off+=fs.writeSync(out,b,off,n-off);remaining-=n;}fs.fsyncSync(out);}finally{fs.closeSync(input);if(out!==undefined)fs.closeSync(out);}const h=hashes(partial);if(h.sha256!==m.sha256||h.size!==m.size)throw Error('Source changed or incomplete; partial retained');fs.renameSync(partial,final);syncDir(dir);this.insert(m);return id;
 }
 recover(){const issues=[];for(const a of fs.readdirSync(this.spool,{withFileTypes:true})){if(!a.isDirectory())continue;for(const j of fs.readdirSync(path.join(this.spool,a.name),{withFileTypes:true})){if(!j.isDirectory())continue;try{const d=this.dir(a.name,j.name);const m=JSON.parse(fs.readFileSync(path.join(d,'manifest.json'),'utf8'));if(m.id!==j.name||m.account!==a.name)throw Error('Manifest identity mismatch');validTarget(m.target);const row=this.get(m.id);const p=path.join(d,'payload');if(!fs.existsSync(p)){const part=path.join(d,'payload.partial');if(!fs.existsSync(part))throw Error('Missing payload');const h=hashes(part);if(h.sha256!==m.sha256||h.md5!==m.md5||h.size!==m.size)throw Error('Incomplete partial preserved');const fd=fs.openSync(part,'r+');try{fs.fsyncSync(fd);}finally{fs.closeSync(fd);}fs.renameSync(part,p);syncDir(d);}
 const h=hashes(p);if(h.sha256!==m.sha256||h.md5!==m.md5||h.size!==m.size)throw Error('Corrupt payload preserved');if(row&&['account','target','size','md5','sha256'].some(k=>row[k]!==m[k]))throw Error('Database/manifest mismatch');if(!row)this.insert(m);else if(['uploading','verifying'].includes(row.state))this.state(m.id,'pending','Interrupted; reconcile before upload');
 }catch(e){const row=this.get(j.name);if(row)this.state(j.name,'blocked',String(e.message));issues.push({account:a.name,id:j.name,error:e.message});}}}for(const r of this.all()){if(!fs.existsSync(path.join(this.dir(r.account,r.id),'payload'))&&r.state!=='blocked'){this.state(r.id,'blocked','Missing durable payload');issues.push({id:r.id,error:'Missing durable payload'});}}return issues;}
 // Inspect before retry; no overwrite; no automatic local deletion. Remote adapter must distinguish missing vs transient failure.
 async reconcile(id,remote){const j=this.get(id);if(!j||!['pending','uploading','verifying','retry'].includes(j.state))throw Error('Job not eligible');if(!this.config().accounts.some(a=>a.id===j.account&&!a.readOnly)){this.state(id,'blocked','Account missing or read-only');return 'blocked';}const p=path.join(this.dir(j.account,id),'payload');let h;try{h=hashes(p);}catch(e){this.state(id,'blocked','Payload unreadable');return 'blocked';}if(h.sha256!==j.sha256||h.md5!==j.md5||h.size!==j.size){this.state(id,'blocked','Payload integrity failure');return 'blocked';}
  const verify=r=>r&&r.size===j.size&&typeof r.md5==='string'&&r.md5.toLowerCase()===j.md5;
  try {this.state(id,'verifying');let r=await remote.inspect(j);if(verify(r)){this.state(id,'verified');return 'verified';}if(r!==null){if(r.md5&&r.md5.toLowerCase()!==j.md5||r.size!==j.size){this.state(id,'blocked','Remote conflict; never overwrite');return 'blocked';}this.state(id,'retry','Remote checksum not yet available');return 'retry';}
  this.tx(()=>{this.db.prepare("UPDATE jobs SET state='uploading',attempts=attempts+1 WHERE id=?").run(id);this.event(id,'uploading');});await remote.upload(j,p);this.state(id,'verifying');r=await remote.inspect(j);if(verify(r)){this.state(id,'verified');return 'verified';}this.state(id,'retry','Remote verification pending');return 'retry';
  }catch(e){this.state(id,'retry','Remote operation failed; local copy preserved');return 'retry';}
 }
 backup(){const f=path.join(this.backups,`state-${randomUUID()}.sqlite`);this.db.prepare('VACUUM INTO ?').run(f);const fd=fs.openSync(f,'r+');try{fs.fsyncSync(fd);}finally{fs.closeSync(fd);}syncDir(this.backups);const db=new DatabaseSync(f,{readOnly:true});try{if(db.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Invalid backup');}finally{db.close();}return f;}
 static restoreToEmpty(backup,destination){const root=path.resolve(destination);fs.mkdirSync(root,{recursive:true});if(fs.readdirSync(root).length)throw Error('Restore requires empty directory; existing data preserved');const db=new DatabaseSync(backup,{readOnly:true});try{if(db.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Invalid backup');}finally{db.close();}durableWrite(path.join(root,'state.sqlite'),fs.readFileSync(backup));return root;}
}
