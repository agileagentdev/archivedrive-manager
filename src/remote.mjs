import {execFile} from 'node:child_process';import {promisify} from 'node:util';import {safeId,validTarget} from './core.mjs';
const run=promisify(execFile);
// Explicit opt-in adapter. Account IDs map to preconfigured rclone remotes.
export class RcloneRemote {
 constructor(binary,config){this.binary=binary;this.config=config;}
 target(j){return `${safeId(j.account)}:${validTarget(j.target)}`;}
 async inspect(j){try{const {stdout}=await run(this.binary,['lsjson',this.target(j),'--stat','--hash','--config',this.config],{timeout:120000,windowsHide:true,maxBuffer:1024*1024});const r=JSON.parse(stdout);if(!r||r.IsDir||!Number.isSafeInteger(r.Size))throw Error('Invalid remote stat');return {size:r.Size,md5:r.Hashes?.MD5??r.Hashes?.md5??null};}catch(e){if(e.code===4)return null;throw e;}}
 async upload(j,p){await run(this.binary,['copyto',p,this.target(j),'--immutable','--config',this.config,'--retries','1','--low-level-retries','1'],{timeout:3600000,windowsHide:true,maxBuffer:1024*1024});}
}
