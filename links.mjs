import {deflateRawSync,inflateRawSync} from 'node:zlib';
import {validate,keys} from './intake.mjs';

// Public, editable snapshots. Only workload fields are allowed in URLs.
export function encode(rows){
 const values=validate(rows).map(row=>keys.map(k=>row[k]));
 return 'v1_'+deflateRawSync(JSON.stringify(values)).toString('base64url');
}
export function decode(id){
 if(!/^v1_[A-Za-z0-9_-]{1,2048}$/.test(id))throw Error('Invalid report');
 const values=JSON.parse(inflateRawSync(Buffer.from(id.slice(3),'base64url'),{maxOutputLength:8192}).toString());
 return validate(values.map(v=>Object.fromEntries(keys.map((k,i)=>[k,v[i]]))));
}
