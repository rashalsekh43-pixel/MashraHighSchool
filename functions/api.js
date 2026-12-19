import { githubFeed } from '../github-feed.js';
const schema = [
  `CREATE TABLE IF NOT EXISTS entries (
 id INTEGER PRIMARY KEY AUTOINCREMENT, created INTEGER NOT NULL,
 kind TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL,
 grade INTEGER, subject TEXT
)`,
  `CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, expires INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS attempts (ip TEXT PRIMARY KEY, count INTEGER, expires INTEGER)`,
];

function reply(data,status=200,cookie){
  const headers={'Cache-Control':'no-store'};
  if(cookie) headers['Set-Cookie']='__Host-school='+cookie+'; Path=/; Secure; HttpOnly; SameSite=Strict';
  return Response.json(data,{status,headers});
}
const fail=(error,status=400)=>reply({error},status);
function video(url){
  const host=url.hostname.replace(/^(www|m)\./,'');
  const [,type,path]=url.pathname.split('/');
  const id=host==='youtu.be'?type:host==='youtube.com'?
    (type==='watch'?url.searchParams.get('v'):['embed','shorts','live'].includes(type)?path:null):null;
  return id && /^[\w-]{11}$/.test(id)?'https://www.youtube.com/watch?v='+id:null;
}
export async function onRequest({request,env}){
  const {DB,ADMIN_PASSWORD}=env;
  if(!DB && request.method==='GET') return githubFeed();
  if(!DB) return fail('Connect the school database first.',503);
  const sql=(query,...values)=>values.length?DB.prepare(query).bind(...values):DB.prepare(query);
  // A fresh D1 binding can initialize itself on first use.
  const tables=await sql("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('entries','sessions','attempts')").first();
  if(tables.n<3) await DB.batch(schema.map(query=>DB.prepare(query)));
  const now=Date.now();
  const token=request.headers.get('Cookie')?.match(/(?:^|;\s*)__Host-school=([a-f0-9-]{36})(?:;|$)/)?.[1]||'';
  const admin=!!(token && await sql('SELECT 1 FROM sessions WHERE token=? AND expires>?',token,now).first());
  if(request.method==='GET'){
    const {results}=await sql('SELECT * FROM entries ORDER BY id DESC').all();
    return reply({entries:results,admin});
  }
  if(request.headers.get('Origin')!==new URL(request.url).origin ||
     !request.headers.get('Content-Type')?.startsWith('application/json')) return fail('Invalid request.',403);
  const data=await request.json().catch(()=>null);
  if(!data || typeof data!=='object') return fail('Invalid request.');
  if(request.method==='POST' && 'password' in data){
    if(!ADMIN_PASSWORD || ADMIN_PASSWORD.length<16) return fail('Set a strong ADMIN_PASSWORD secret first.',503);
    const ip=request.headers.get('CF-Connecting-IP')||'local';
    await sql('DELETE FROM attempts WHERE expires<=?',now).run();
    const attempt=await sql('INSERT INTO attempts VALUES (?,1,?) ON CONFLICT(ip) DO UPDATE SET count=count+1 RETURNING count',ip,now+600000).first();
    if(attempt.count>8) return fail('Too many attempts. Try again in ten minutes.',429);
    if(data.password!==ADMIN_PASSWORD) return fail('Incorrect password.',401);
    const key=crypto.randomUUID();
    await DB.batch([
      sql('DELETE FROM attempts WHERE ip=?',ip),
      sql('DELETE FROM sessions WHERE expires<=? OR token=?',now,token),
      sql('INSERT INTO sessions VALUES (?,?)',key,now+28800000)
    ]);
    return reply({},200,key+'; Max-Age=28800');
  }
  if(!admin) return fail('Sign in again to continue.',401);
  if(request.method==='DELETE' && Number.isInteger(data.id)){
    await sql('DELETE FROM entries WHERE id=?',data.id).run();
    return reply({});
  }
  if(request.method!=='POST') return fail('Invalid method.',405);
  if(data.logout){
    await sql('DELETE FROM sessions WHERE token=?',token).run();
    return reply({},200,'; Max-Age=0');
  }
  const {kind,title,subject}=data;
  let {body}=data;
  const grade=Number(data.grade);
  if(!['lecture','resource','notice'].includes(kind) || typeof title!=='string'||!title.trim()||title.length>120||
    typeof body!=='string'||!body.trim()||body.length>4000) return fail('Check the title and content.');
  const scoped=kind!=='notice';
  if(scoped){
    if(!Number.isInteger(grade)||grade<5||grade>12||typeof subject!=='string'||!subject.trim()||subject.length>80) return fail('Choose a class and subject.');
    if(!URL.canParse(body)||new URL(body).protocol!=='https:') return fail('Enter an HTTPS link.');
    if(kind==='lecture') body=video(new URL(body));
    if(!body) return fail('Enter a YouTube video link.');
  }
  await sql('INSERT INTO entries(created,kind,title,body,grade,subject) VALUES (?,?,?,?,?,?)',
    now,kind,title.trim(),body.trim(),scoped?grade:null,scoped?subject:null).run();
  return reply({},201);
}
