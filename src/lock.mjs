import fs from 'node:fs';import path from 'node:path';
// Inspection only: never remove a lock automatically. PID reuse or unreadable metadata fail closed.
export function inspectLock(root){const p=path.join(root,'controller.lock');let record;try{record=JSON.parse(fs.readFileSync(p,'utf8'));}catch(e){return {state:e.code==='ENOENT'?'absent':'unknown'};}if(!Number.isSafeInteger(record.pid)||record.pid<=0)return {state:'unknown'};try{process.kill(record.pid,0);return {state:'possibly-active',pid:record.pid};}catch(e){return {state:e.code==='ESRCH'?'stale-candidate':'unknown',pid:record.pid};}}
