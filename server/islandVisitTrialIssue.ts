import {randomBytes} from 'node:crypto';
import {issueIslandVisitTrialCredential} from './islandVisitTrialGate';
try{
 const {ISLAND_TRIAL_ENABLE:enable,ISLAND_TRIAL_ORIGIN:origin,ISLAND_TRIAL_SIGNING_KEY:key,ISLAND_TRIAL_SUBJECT:existing}=process.env;
 if(enable!=='1'||!origin||!key||!/^[A-Za-z0-9_-]{43}$/.test(key))throw Error('Missing trial setup');
 const bytes=Buffer.from(key,'base64url');
 if(bytes.length!==32||bytes.toString('base64url')!==key)throw Error('Invalid trial key');
 const result=issueIslandVisitTrialCredential(origin,bytes,existing??randomBytes(16).toString('hex'));
 // Caller must privately deliver this trial credential; it is never included in a URL.
 process.stdout.write(JSON.stringify(result)+'\n');
}catch{
 console.error('Could not issue a closed-test access key. Check the trial configuration and anonymous participant reference.');
 process.exitCode=1;
}
