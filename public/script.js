const $ = id => document.getElementById(id);
const icons = {
  lock:'M5 10h14v11H5z M8 10V7a4 4 0 018 0v3 M12 14v3',
  book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5Q17 3 12 6v15',
  cap:'M2 9l10-5 10 5-10 5z M6 11v6q6 5 12 0v-6 M22 9v8',
  pin:'M12 22Q4 14 4 10a8 8 0 1116 0q0 4-8 12 M15 10a3 3 0 11-6 0 3 3 0 016 0',
  school:'M2 9l10-6 10 6z M5 12v6m5-6v6m4-6v6m5-6v6M2 21h20',
  bell:'M3 18h18q-3-3-3-9a6 6 0 00-12 0q0 6-3 9M10 21q2 2 4 0'
};
document.querySelectorAll('i').forEach(i=>i.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[i.dataset.icon]+'"/></svg>');
$('menu').onclick=()=> $('menu').setAttribute('aria-expanded',$('links').classList.toggle('open'));
$('links').onclick=()=>{$('links').classList.remove('open'); $('menu').setAttribute('aria-expanded',false)};

const practice = {
  Bengali:'Write a paragraph in Bengali describing',English:'Write five sentences in English about',
  Mathematics:'Solve and explain each step',
  'Environmental Studies':'List two ways to protect local water sources near',
  Science:'Describe a physical and a chemical change observed in',
  History:'Interview an elder about changes over time in',
  Geography:'Sketch a labelled map showing roads and water sources near',
  'Physical Science':'Identify three energy conversions in',
  'Life Science':'Draw a food chain involving organisms found near',
  Physics:'Estimate the speed of a cyclist passing',
  Chemistry:'Describe how to test the pH of water collected near',
  Biology:'Compare two plant species growing near',
  'Political Science':'Explain how local government provides services to',
  Economics:'Explain how prices affect demand in',
  Education:'Design a short literacy activity for children in',
  'Computer Science':'Write pseudocode to count daily visitors to',
  Accountancy:'Prepare a sample cash book for a shop near',
  'Business Studies':'Compare two forms of business ownership found near',
  Sanskrit:'Write three short sentences in Sanskrit about'
};
const places=['your school','your village','a local market','a railway station','a farm','a nearby town','a community centre','a district hospital'];
const math=['3/4 + 1/8','12% of 450','3x + 7 = 22','(x + 3)² − x² = 27','x² − 7x + 12 = 0','sin 30° + cos 60°','the sum of the first 20 terms of 3, 7, 11, …','the derivative of x² sin x'];
function subjects(g){
  return ['Bengali','English','Mathematics',...(
    g==5?['Environmental Studies']:
    g<9?['Science','History','Geography',...(g==8?['Sanskrit']:[])]:
    g<11?['Physical Science','Life Science','History','Geography']:
    ['Physics','Chemistry','Biology','History','Geography','Political Science','Education','Economics','Computer Science','Accountancy','Business Studies','Sanskrit']
  )];
}
const form=$('publish'), fields=form.elements;
let grade=5, entries=[], connected=false;
function node(tag,text){
  const el=document.createElement(tag);
  el.textContent=text;
  return el;
}
function options(select,list){select.replaceChildren(...list.map(s=>new Option(s,s)))}
for(let g=5;g<=12;g++){
  const button=node('button','Class '+g);
  button.onclick=()=>{
    grade=g;
    for(const el of $('grades').children){
      el.classList.toggle('selected',el===button);
      el.setAttribute('aria-pressed',el===button);
    }
    options($('subject'),subjects(g));
    renderLesson();
  };
  $('grades').append(button);
  fields.grade.add(new Option(g,g));
}
function link(title,url){
  const el=node('a',title+' ↗');
  el.href=url;
  return el;
}
function renderLesson(){
  const s=$('subject').value, target=$('lesson');
  const topic='Class '+grade+' · '+s;
  target.replaceChildren(node('h3',topic),node('p','Practice • '+practice[s]+': '+(s==='Mathematics'?math:places)[grade-5]+'.'));
  const matches=entries.filter(e=>e.grade==grade && e.subject===s);
  for(const kind of ['resource','lecture']){
    target.append(node('h3',kind==='lecture'?'YouTube lectures':'Reading materials'));
    const list=node('ul','');
    const add=(title,url)=>{const li=node('li','');li.append(link(title,url));list.append(li)};
    matches.filter(e=>e.kind===kind).forEach(e=>add(e.title,e.body));
    if(kind==='lecture'){
      if(s==='Mathematics' && grade>=6) add('Khan Academy · Introduction to variables (English)','https://www.youtube.com/watch?v=NybHckSEQBI');
      add('Find Bengali lectures for '+topic,'https://www.youtube.com/results?search_query='+encodeURIComponent('West Bengal board Bengali medium class '+grade+' '+s+' chapter 1'));
    }else add('Browse textbooks on DIKSHA','https://diksha.gov.in/');
    target.append(list);
  }
}
$('grades').firstChild.click();
$('subject').onchange=renderLesson;
const dialog=document.querySelector('dialog');
async function api(method='GET',data){
  const res=await fetch('/api',{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  if(!res.headers.get('content-type')?.includes('application/json')) throw Error('The school server is unavailable.');
  const result=await res.json();
  if(!res.ok) throw Error(result.error);
  return result;
}
async function refresh(){
  let admin=false, github=false;
  try{
    const result=await api();
    github=!!result.github;
    // Shared Cloudflare egress can exhaust GitHub's anonymous API allowance.
    if(github && result.unavailable){
      const {parseIssue,feedURL}=await import('./feed.mjs');
      const response=await fetch(feedURL,{credentials:'omit',referrerPolicy:'no-referrer'});
      if(response.ok){
        result.entries=(await response.json()).map(parseIssue).filter(Boolean);
        result.unavailable=false;
      }
    }
    entries=result.entries;
    admin=result.admin;
    connected=!result.unavailable;
  }catch{
    connected=false;
    entries=[];
  }
  $('login').hidden=admin || github || !connected;
  $('panel').hidden=!admin && !github;
  $('github').hidden=!github;
  $('logout').hidden=github;
  $('items').previousElementSibling.hidden=github;
  form.querySelector('button').textContent=github?'Continue to GitHub ↗':'Publish';
  fields.body.maxLength=github?1200:4000;
  if(!connected) $('message').textContent='Unable to load posts. Please try again later.';
  $('board').replaceChildren();
  $('items').replaceChildren();
  for(const e of entries){
    if(e.kind==='notice'){
      const article=node('article','');
      article.append(node('small',new Date(e.created).toLocaleDateString('en-IN',{dateStyle:'long',timeZone:'Asia/Kolkata'})),node('h3',e.title),node('p',e.body));
      $('board').append(article);
    }
    if(admin){
      const remove=node('button','Delete');
      remove.onclick=()=>{if(confirm('Delete '+e.title+'?')) act('DELETE',{id:e.id},remove)};
      $('items').append(node('p',(e.grade?'Class '+e.grade+' · '+e.subject+' · ':'')+e.title),remove);
    }
  }
  if(!$('board').childElementCount) $('board').append(node('article',connected?'No additional notices.':'Additional notices are temporarily unavailable. Please check back later.'));
  renderLesson();
}
async function act(method,data,button){
  button.disabled=true;
  $('message').textContent='';
  try{
    await api(method,data);
    $('login').reset();
    fields.title.value=fields.body.value='';
    await refresh();
    $('message').textContent=method==='DELETE'?'Deleted.':data.title?'Published.':'';
  }catch(err){$('message').textContent=err.message}
  finally{button.disabled=false}
}
$('login').onsubmit=form.onsubmit=e=>{
  e.preventDefault();
  const data=Object.fromEntries(new FormData(e.target));
  if(e.target===form && !$('github').hidden){
    const {kind,grade,subject,title,body}=data;
    const scope=kind==='notice'?'':' '+grade+' '+subject;
    if(!title.trim() || !body.trim()) return $('message').textContent='Enter a title and content.';
    if(kind!=='notice'){
      if(!URL.canParse(body) || new URL(body).protocol!=='https:') return $('message').textContent='Enter an HTTPS link.';
      if(kind==='lecture' && !['youtube.com','www.youtube.com','m.youtube.com','youtu.be'].includes(new URL(body).hostname)) return $('message').textContent='Enter a YouTube link.';
    }
    const params=new URLSearchParams({title:'[MHS '+kind+scope+'] '+title.trim(),body:body.trim()});
    window.open('https://github.com/rashalsekh43-pixel/MashraHighSchool/issues/new?'+params,'_blank','noopener,noreferrer');
    return;
  }
  act('POST',data,e.submitter);
};
fields.grade.onchange=()=>options(fields.subject,subjects(fields.grade.value));
fields.grade.onchange();
fields.kind.onchange=()=>{
  $('target').hidden=fields.kind.value==='notice';
  $('bodyLabel').textContent={notice:'Notice text',lecture:'YouTube video URL',resource:'HTTPS material URL'}[fields.kind.value];
  fields.body.value='';
};
$('logout').onclick=()=>act('POST',{logout:true},$('logout'));
$('close').onclick=()=>dialog.close();
dialog.onclose=()=>{
  $('login').reset();
  $('message').textContent='';
  if(location.hash==='#admin') history.replaceState(null,'',location.pathname);
};
function route(){
  if(location.hash==='#admin'){dialog.showModal();refresh()}
  else dialog.close();
}
window.onhashchange=route;
if(location.hash==='#admin') route(); else refresh();
