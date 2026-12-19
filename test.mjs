import { DatabaseSync } from 'node:sqlite';
import assert from 'node:assert/strict';
import { onRequest } from './functions/api.js';
const db=new DatabaseSync(':memory:');
const DB={
  prepare(q){
    const stmt=db.prepare(q);
    const bind=(...args)=>({
      run:()=>stmt.run(...args),
      first:()=>stmt.get(...args),
      all:()=>({results:stmt.all(...args)})
    });
    return {bind,...bind()};
  },
  batch:queries=>queries.map(q=>q.run())
};
const password=crypto.randomUUID();
let cookie='';
async function call(method,data,status=200){
  const request=new Request('https://test.local/api',{method,headers:{cookie,origin:'https://test.local','Content-Type':'application/json'},body:JSON.stringify(data)});
  const res=await onRequest({request,env:{ADMIN_PASSWORD:password,DB}});
  assert.equal(res.status,status);
  return res;
}
const notice={kind:'notice',title:'Event',body:'Tomorrow'};
await call('POST',notice,401);
await call('POST',{password:'wrong'},401);
cookie=(await call('POST',{password})).headers.get('Set-Cookie').split(';')[0];
await call('POST',notice,201);
const lecture={...notice,kind:'lecture',grade:6,subject:'English'};
await call('POST',lecture,400);
await call('POST',{...lecture,body:'https://youtu.be/NybHckSEQBI'},201);
await call('DELETE',{id:2});
await call('POST',{logout:true});
await call('DELETE',{id:1},401);
const feed=await (await call('GET')).json();
assert.equal(feed.admin,false);
assert.equal(feed.entries.length,1);
assert.equal(feed.entries[0].title,'Event');
import {parseIssue} from './public/feed.mjs';
const issue={state:'open',title:'[MHS notice] School event',body:'Public notice',user:{id:261776700}};
assert.equal(parseIssue(issue).title,'School event');
assert.equal(parseIssue({...issue,state:'closed'}),null);
assert.equal(parseIssue({...issue,user:{id:1}}),null);
assert.equal(parseIssue({...issue,title:'[MHS lecture 10 Life Science] Video',body:'https://youtu.be/NybHckSEQBI'}).subject,'Life Science');
assert.equal(parseIssue({...issue,title:'[MHS resource 7 English] Book',body:'javascript:alert()'}),null);
