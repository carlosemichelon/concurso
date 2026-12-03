/* Treino de conjugação, sem gravação de dados nem acesso ao SRS. */
(function(root){
'use strict';
const persons=['Eu','Tu','Ele/ela/você','Nós','Vós','Eles/elas/vocês'];
const imp=['Tu','Você','Nós','Vós','Vocês'];
const names=['Infinitivo impessoal','Gerúndio','Particípio'];
const norm=s=>String(s??'').trim().replace(/\s+/g,' ').normalize('NFC').toLocaleLowerCase('pt-BR');
const cells=s=>s.trim().replace(/^\|/,'').replace(/\|$/,'').split('|').map(x=>x.trim());
function parse(profile){
 const txt=(profile?.modules||[]).find(x=>Number(x.ord)===6)?.texto;
 if(typeof txt!=='string')return null;
 const groups=[],irregular=[];let kind='',headers=[];
 for(const line of txt.split(/\r?\n/)){
  if(!line.trim().startsWith('|')){kind='';continue;}
  const c=cells(line);if(c.every(x=>/^:?-{2,}:?$/.test(x)))continue;
  if(c.length===3&&['tempo e modo','modo'].includes(norm(c[0]))&&norm(c[1])==='ter'&&norm(c[2])==='haver'){kind=norm(c[0])==='modo'?'imperativo':'paradigma';continue;}
  if(c.length===6&&norm(c[0])==='verbo'&&norm(c[1]).startsWith('presente indic')){kind='irregulares';headers=c.slice(1);continue;}
  if(kind==='paradigma'||kind==='imperativo'){
   if(c.length!==3)continue;
   const p=kind==='imperativo'?imp:persons;
   const a=c[1].split(',').map(x=>x.trim()),b=c[2].split(',').map(x=>x.trim());
   if(a.length!==p.length||b.length!==p.length||[...a,...b].some(x=>!x))continue;
   groups.push({label:kind==='imperativo'?'Imperativo — '+c[0]:c[0],people:p,verbs:['TER','HAVER'],forms:[a,b]});
  }else if(kind==='irregulares'&&c.length===6&&c.every(Boolean)){irregular.push(c);}
 }
 const nominal=txt.match(/Formas nominais:\s*([^/\s]+)\/([^\s(]+)\s*\(infinitivo impessoal\),\s*([^/\s]+)\/([^\s(]+)\s*\(gerúndio\),\s*([^/\s]+)\/([^\s(]+)\s*\(particípio\)/i);
 if(nominal)groups.push({label:'Formas nominais',people:names,verbs:['TER','HAVER'],forms:[[nominal[1],nominal[3],nominal[5]],[nominal[2],nominal[4],nominal[6]]]});
 if(groups.length!==13||new Set(groups.map(x=>x.label)).size!==13||irregular.length!==15||new Set(irregular.map(x=>norm(x[0]))).size!==15||headers.length!==5)return null;
 return {groups,irregular,headers};
}
function node(tag,text,cls){const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;}
function select(label,items,handler){const l=node('label',label),s=node('select');for(const [i,v] of items.entries()){const o=node('option',v);o.value=String(i);s.append(o);}s.addEventListener('change',handler);l.append(s);return {label:l,select:s};}
function btn(label,fn){const b=node('button',label);b.type='button';b.addEventListener('click',fn);return b;}
function tab(headers,rows){const wrap=node('div',null,'table-wrap');wrap.tabIndex=0;const t=node('table'),head=node('thead'),hr=node('tr');for(const h of headers){const th=node('th',h);th.scope='col';hr.append(th);}head.append(hr);t.append(head);const body=node('tbody');for(const row of rows){const tr=node('tr');row.forEach((v,i)=>{const c=node(i?'td':'th',v);if(!i)c.scope='row';tr.append(c);});body.append(tr);}t.append(body);wrap.append(t);return wrap;}
function mount(profile){
 const d=parse(profile);if(!d)return null;
 const sec=node('section',null,'bm-verb-practice');sec.setAttribute('aria-label','Treinador de conjugação');
 sec.append(node('h2','Treinador de conjugação'),node('p','Escolha um paradigma, consulte as formas ou pratique uma resposta de cada vez. O treino não altera a revisão espaçada.'));
 const toolbar=node('div',null,'bm-verb-controls'),panel=node('div',null,'bm-verb-panel');
 let group=0,person=0,verb=0,mode=0,kind=0,correct=0,wrong=0;
 const dataset=select('Conteúdo',['TER e HAVER — paradigmas','15 verbos irregulares — formas de referência'],()=>{kind=+dataset.select.value;group=0;person=0;verb=0;step.select.value='0';pick.select.value='0';render();});
 const use=select('Modo de uso',['Consulta','Treino'],()=>{mode=+use.select.value;person=0;render();});
 const step=select('Tempo e modo',d.groups.map(g=>g.label),()=>{group=+step.select.value;person=0;render();});
 const pick=select('Verbo',['TER','HAVER'],()=>{verb=+pick.select.value;person=0;render();});
 toolbar.append(dataset.label,use.label,step.label,pick.label);sec.append(toolbar,panel);
 const controls=node('div',null,'bm-verb-controls');const prev=btn('Tempo anterior',()=>{group--;person=0;step.select.value=String(group);render();});const next=btn('Próximo tempo',()=>{group++;person=0;step.select.value=String(group);render();});controls.append(prev,next);sec.append(controls);
 function render(){
  panel.replaceChildren();step.label.hidden=kind===1;controls.hidden=kind===1;pick.label.hidden=kind===1||mode===0;prev.disabled=group===0;next.disabled=group===d.groups.length-1;
  const g=d.groups[group];
  if(mode===0){panel.append(kind===0?tab(['Pessoa / forma',...g.verbs],g.people.map((p,i)=>[p,...g.forms.map(a=>a[i])])):tab(['Verbo',...d.headers],d.irregular));return;}
  const size=kind===0?g.people.length:d.irregular.length*d.headers.length;
  person=person%size;const row=Math.floor(person/d.headers.length),col=person%d.headers.length;
  const prompt=kind===0?g.verbs[verb]+' · '+g.label+' · '+g.people[person]:d.irregular[row][0]+' · '+d.headers[col]+' · eu';
  const answer=kind===0?g.forms[verb][person]:d.irregular[row][col+1];
  panel.append(node('h3',prompt));
  const label=node('label','Digite a conjugação');const input=node('input');input.type='text';input.autocomplete='off';input.spellcheck=false;label.append(input);panel.append(label);
  const status=node('p');status.setAttribute('aria-live','polite');const tally=node('p');const update=()=>tally.textContent='Sessão: '+correct+' acertos · '+wrong+' erros';update();let resolved=false;
  const check=()=>{if(resolved||!norm(input.value))return;resolved=true;const ok=norm(input.value)===norm(answer);if(ok)correct++;else wrong++;status.textContent=(ok?'Correto! ':'Revise: ')+answer;status.dataset.result=ok?'correct':'incorrect';update();};
  const buttons=node('div',null,'bm-verb-controls');buttons.append(btn('Conferir',check),btn('Revelar',()=>{resolved=true;status.textContent='Resposta: '+answer;status.dataset.result='revealed';}),btn(kind===0?'Próxima pessoa / forma':'Próxima forma',()=>{person=(person+1)%size;render();panel.querySelector('input')?.focus();}));
  input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();check();}});
  panel.append(buttons,status,tally);
 }
 render();return sec;
}
root.BMVerbPractice=Object.freeze({parse,mount});
})(window);
(()=>{'use strict';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined&&text!==null)n.textContent=text;if(cls)n.className=cls;return n};
const ids=new Set(Array.from({length:43},(_,i)=>'CARD-'+(1560+i)));let records=null,loading;const legacyIds=new Set(["CARD-0052","CARD-0082","CARD-0097","CARD-0123","CARD-0152","CARD-0163","CARD-0168","CARD-0185","CARD-0186","CARD-0188","CARD-0190","CARD-0199","CARD-0203","CARD-0208","CARD-0213","CARD-0230","CARD-0267","CARD-0308","CARD-0381","CARD-0388","CARD-0404","CARD-0424","CARD-0432","CARD-0445","CARD-0449","CARD-0450","CARD-0454","CARD-0457","CARD-0479","CARD-0482","CARD-0500","CARD-0518","CARD-0521","CARD-0529","CARD-0543","CARD-0547","CARD-0548","CARD-0549","CARD-0551","CARD-0552","CARD-0553","CARD-0567","CARD-0570","CARD-0578","CARD-0587","CARD-0603","CARD-0606","CARD-0610","CARD-0611","CARD-0622","CARD-0623","CARD-0625","CARD-0626","CARD-0628","CARD-0629","CARD-0631","CARD-0632","CARD-0633","CARD-0637","CARD-0638","CARD-0641","CARD-0642","CARD-0643","CARD-0645","CARD-0683","CARD-0688","CARD-0690","CARD-0694","CARD-0697","CARD-0700","CARD-0709","CARD-0720","CARD-0728","CARD-0731","CARD-0732","CARD-0751","CARD-0752","CARD-0753","CARD-0755","CARD-0806","CARD-0857","CARD-0858","CARD-0924","CARD-0949","CARD-0976","CARD-0999","CARD-1000","CARD-1002","CARD-1003","CARD-1027","CARD-1028","CARD-1033","CARD-1034","CARD-1053","CARD-1062","CARD-1064","CARD-1065","CARD-1066","CARD-1071","CARD-1072","CARD-1087","CARD-1089","CARD-1093","CARD-1096","CARD-1122","CARD-1140","CARD-1141","CARD-1142","CARD-1143","CARD-1155","CARD-1212","CARD-1304","CARD-1306","CARD-1319","CARD-1320","CARD-1364","CARD-1378","CARD-1379","CARD-1380","CARD-1381","CARD-1385","CARD-1386","CARD-1399","CARD-1413","CARD-1432","CARD-1434","CARD-1435","CARD-1487","CARD-1521","CARD-1523","CARD-1526","CARD-1527","CARD-1528","CARD-1529","CARD-1530","CARD-1531","CARD-1532","CARD-1533","CARD-1534","CARD-1535","CARD-1536","CARD-1537","CARD-1538","CARD-1539","CARD-1540","CARD-1541","CARD-1542","CARD-1543","CARD-1544","CARD-1545","CARD-1546","CARD-1547","CARD-1548","CARD-1549","CARD-1550","CARD-1551","CARD-1552","CARD-1553","CARD-1554","CARD-1555","CARD-1556","CARD-1557","CARD-1558","CARD-1559"]);for(const id of legacyIds)ids.add(id);const previousLayers=window.BM276LayerData;
const packets=[['assets/petro28_sync_v345.json','approved'],['assets/petro24_regularizacao_v346.json','profiles'],['assets/petro20_29_delta_v347.json','profiles']];let history={};
function load(){return loading||(loading=Promise.all([fetch('assets/restauracao_didatica_v349.json').then(r=>{if(!r.ok)throw Error('Conteúdo restaurado indisponível');return r.json()}),fetch('assets/restauracao_legados_v349.json').then(r=>{if(!r.ok)throw Error('Cartões antigos restaurados indisponíveis');return r.json()}),...packets.map(([p])=>fetch(p).then(r=>{if(!r.ok)throw Error('Histórico indisponível');return r.json()}))]).then(([d,l,...old])=>{records={...d.cards,...l.cards};for(let i=0;i<old.length;i++){const p=old[i];for(const [id,r] of Object.entries(p[packets[i][1]]||{}))if(ids.has(id)){history[id]={card:p.new_cards.find(x=>x.id===id),profile:r};}}if(Object.keys(records).length!==ids.size||[...ids].some(id=>!records[id])||Object.keys(history).length!==43)throw Error('Pacote incompleto');return records}).catch(e=>{loading=null;throw e}));}
function marked(text,marks){const p=el('p');const s=String(text);if(!marks||!marks.length){p.textContent=s;return p}let i=0;const choices=marks.filter(m=>typeof m?.text==='string'&&m.text.length>0).slice().sort((a,b)=>b.text.length-a.text.length);if(!choices.length){p.textContent=s;return p}const used=new Set();while(i<s.length){let found=null,at=s.length;for(const m of choices){if(used.has(m.text))continue;const j=s.indexOf(m.text,i);if(j>=0&&j<at){found=m;at=j}}if(!found){p.append(document.createTextNode(s.slice(i)));break}if(at>i)p.append(document.createTextNode(s.slice(i,at)));const mark=el('mark',s.slice(at,at+found.text.length),found.kind+(found.bold&&found.error_evidence?' error':''));mark.dataset.category=found.kind;p.append(mark);used.add(found.text);i=at+found.text.length}return p}
const legacyPalette=Object.freeze({core:'#FDE68A',agent:'#BBF7D0',condition:'#BAE6FD',exception:'#FECDD3'});
function decorateLegacyText(host,card){
 if(!host||host.querySelector(".bm-legacy-editorial-mark")||card?.consolidation?.profile||!Array.isArray(card?.editorial_highlights))return;
 const marks=card.editorial_highlights.filter(m=>typeof m?.text==='string'&&m.text.trim()&&Object.hasOwn(legacyPalette,m.kind)&&m.color===legacyPalette[m.kind]&&m.bold===false);
 if(!marks.length)return;
 const walker=document.createTreeWalker(host,NodeFilter.SHOW_TEXT),nodes=[];
 while(walker.nextNode())nodes.push(walker.currentNode);
 for(const n of nodes){
  if(n.parentElement?.closest('mark,button,a,svg,math,textarea,input,[contenteditable="true"]'))continue;
  const p=marked(n.nodeValue,marks),items=p.querySelectorAll('mark');if(!items.length)continue;
  for(const m of items){m.classList.add('bm-legacy-editorial-mark');m.style.backgroundColor=legacyPalette[m.dataset.category];m.style.color='inherit';m.style.fontWeight='inherit';}
  n.replaceWith(...p.childNodes);
 }
}
function mathNode(xml){const doc=new DOMParser().parseFromString(xml,'application/xml'),n=doc.documentElement;const allowed=new Set(['math','mrow','mi','mn','mo','mtext','msub','msup','mfrac','msqrt','mspace','msubsup','mover']);if(n.localName!=='math'||n.namespaceURI!=='http://www.w3.org/1998/Math/MathML'||[n,...n.querySelectorAll('*')].some(x=>!allowed.has(x.localName)||[...x.attributes].some(a=>!['xmlns','display','mathvariant','width'].includes(a.name))))throw Error('MathML inválido');return document.importNode(n,true)}
// Convert only an exact, unambiguous match to an already authored MathML formula.
function inlineMathText(n){
 const children=[...n.children],parts=()=>children.map(inlineMathText);
 const sub={'0':'₀','1':'₁','2':'₂','3':'₃','4':'₄','5':'₅','6':'₆','7':'₇','8':'₈','9':'₉'};
 const sup={'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹'};
 if(['mi','mn','mo'].includes(n.localName))return n.textContent.trim();
 if(n.localName==='math'||n.localName==='mrow'){const a=parts();return a.every(x=>x!==null)?a.join(''):null;}
 if(n.localName==='msub'||n.localName==='msup'){
  if(children.length!==2)return null;const a=parts();if(!a[0]||!/^[0-9]+$/.test(a[1]||''))return null;
  const map=n.localName==='msub'?sub:sup;return a[0]+[...a[1]].map(x=>map[x]).join('');
 }
 if(n.localName==='mfrac'){
  const a=parts();if(a.length!==2||a.some(x=>!x||!/^[\p{L}\p{N}.,₀-₉⁰¹²³⁴⁵⁶⁷⁸⁹]+$/u.test(x)))return null;
  return a[0]+'/'+a[1];
 }
 return null;
}
function renderExactInlineMath(p,formulas,marks){
 const matches=[];
 for(const f of formulas||[]){try{
  const math=mathNode(f.mathml),literal=inlineMathText(math);
  if(literal&&literal.length>=5&&literal.includes('='))matches.push({math,literal});
 }catch{}}
 if(!matches.length)return p;
 // Keep all existing highlight elements; replace text only within a single text node.
 const walker=document.createTreeWalker(p,NodeFilter.SHOW_TEXT),nodes=[];
 while(walker.nextNode())nodes.push(walker.currentNode);
 matches.sort((a,b)=>b.literal.length-a.literal.length);
 for(const n of nodes){
  const text=n.nodeValue||'';let at=0,changed=false;const fragment=document.createDocumentFragment();
  while(at<text.length){
   let best=null,pos=text.length;
   for(const m of matches){const k=text.indexOf(m.literal,at);if(k>=0&&k<pos){best=m;pos=k}}
   if(!best){fragment.append(document.createTextNode(text.slice(at)));break;}
   changed=true;fragment.append(document.createTextNode(text.slice(at,pos)));
   const math=best.math.cloneNode(true);math.setAttribute('display','inline');math.setAttribute('aria-label',best.literal);math.style.verticalAlign='middle';
   window.BM417Math?.decorate(math,marks||[]);fragment.append(math);at=pos+best.literal.length;
  }
  if(changed)n.replaceWith(fragment);
 }
 return p;
}
function formula(f,marks){const b=el('div',undefined,'formula');if(f.title)b.append(el('div',f.title,'formula-label'));const equation=el('div',undefined,'formula-equation');const math=mathNode(f.mathml);window.BM417Math?.decorate(math,marks||[]);equation.append(math);b.append(equation);if(f.units)b.append(el('small',f.units,'formula-units'));return b}
function table(t,marks=[]){const s=el('section');s.append(el('h2',t.title));const w=el('div',undefined,'table-wrap');w.tabIndex=0;w.setAttribute('aria-label',t.title);const tb=el('table'),head=el('thead'),hr=el('tr');for(const h of t.headers){const th=el('th',h);th.scope='col';hr.append(th)}head.append(hr);tb.append(head);const b=el('tbody');for(const row of t.rows){const tr=el('tr');row.forEach((v,i)=>{const cell=el(i===0?'th':'td');if(i===0)cell.scope='row';if(v&&typeof v==='object'&&v.mathml)cell.append(mathNode(v.mathml));else if(marks.length)cell.append(...marked(v,marks).childNodes);else cell.textContent=v;tr.append(cell)});b.append(tr)}tb.append(b);w.append(tb);s.append(w);return s}
function parseEditorialBlocks(text){
 const lines=String(text??'').split(/\r?\n/),out=[];
 const cells=s=>s.trim().replace(/^\|/,'').replace(/\|$/,'').split('|').map(v=>v.trim());
 let pending=[];
 const flush=()=>{if(pending.length){out.push({type:'text',text:pending.join('\n')});pending=[];}};
 for(let i=0;i<lines.length;){
  const line=lines[i].trim(),next=lines[i+1]?.trim()||'';
  const head=line.startsWith('|')&&line.endsWith('|')?cells(line):[];
  const divider=next.startsWith('|')&&next.endsWith('|')?cells(next):[];
  if(head.length>=2&&divider.length===head.length&&divider.every(v=>/^:?-{2,}:?$/.test(v))){
   let j=i+2,rows=[];
   while(j<lines.length){
    const line=lines[j].trim();if(!line.startsWith('|')||!line.endsWith('|'))break;
    const row=cells(line);if(row.length!==head.length)break;
    rows.push(row);j++;
   }
   if(rows.length){flush();out.push({type:'table',headers:head,rows});i=j;continue;}
  }
  pending.push(lines[i++]);
 }
 flush();return out;
}
function editorialBlocks(host,text,marks=[],formulas=[],answer=false){
 for(const b of parseEditorialBlocks(text)){
  if(b.type==='table'){host.append(table({title:'Quadro comparativo',headers:b.headers,rows:b.rows},marks));continue;}
  let currentUl=null;
  const flushUl=()=>{if(currentUl){host.append(currentUl,document.createTextNode('\n\n'));currentUl=null;}};
  const blocks=b.text.split(/\r?\n(?:[ \t]*\r?\n)*/).map(x=>x.trim()).filter(Boolean);
  for(let idx=0;idx<blocks.length;idx++){
   const block=blocks[idx];
   const bulletMatch=block.match(/^(?:•|-)\s+([\s\S]+)$/);
   if(bulletMatch){
    if(!currentUl)currentUl=el('ul',undefined,'bm349-list');
    const li=el('li');
    const p=marked(bulletMatch[1],marks);
    if(answer){li.dataset.bmAnswerParagraph='true';renderExactInlineMath(p,formulas,marks);}
    li.append(...p.childNodes);
    currentUl.append(li);
    continue;
   }
   flushUl();
   const nextIsBullet=idx+1<blocks.length&&/^(?:•|-)\s+/.test(blocks[idx+1]);
   if(nextIsBullet&&block.endsWith(':')&&block.length<=130){
    const h=el('h3',undefined,'bm349-subhead');
    const p=marked(block,marks);
    if(answer){h.dataset.bmAnswerParagraph='true';renderExactInlineMath(p,formulas,marks);}
    h.append(...p.childNodes);
    host.append(h,document.createTextNode('\n\n'));
    continue;
   }
   const p=marked(block,marks);if(answer){p.dataset.bmAnswerParagraph='true';renderExactInlineMath(p,formulas,marks);}host.append(p,document.createTextNode('\n\n'));
  }
  flushUl();
 }
}
function validEditorialTable(t){return !!t&&Array.isArray(t.headers)&&t.headers.length>0&&Array.isArray(t.rows)&&t.rows.length>0&&t.rows.every(r=>Array.isArray(r)&&r.length===t.headers.length);}
function safeLink(url){try{const u=new URL(url);return u.protocol==='https:'||u.protocol==='http:'}catch{return false}}

// Private map is looked up by name inside the authenticated user's own Drive.
// No private IDs or bytes are embedded in the public data.
const mediaMapName='CAND_V349_MAPA_PRIVADO_DE_MIDIAS_43_CARTOES.json';
let mapToken='',mapPromise=null;
const currentToken=()=>window.BMVS41PrivateReviews?.sessionKey()||'';
function privateMap(token){if(!token)throw Error('Conecte o Google Drive pelo cabeçalho.');if(token!==mapToken){mapToken=token;mapPromise=null;}return mapPromise||(mapPromise=(async()=>{const headers={Authorization:'Bearer '+token};const q="name = '"+mediaMapName+"' and trashed = false";const u='https://www.googleapis.com/drive/v3/files?'+new URLSearchParams({q,fields:'files(id,name,modifiedTime),nextPageToken',orderBy:'modifiedTime desc',pageSize:'100'});const res=await fetch(u,{headers,cache:'no-store'});if(!res.ok)throw Error('Consulta do índice privado: HTTP '+res.status);const list=await res.json();if(list.files?.length!==1||list.nextPageToken)throw Error(list.files?.length?'Mais de um índice privado encontrado; escolha uma fonte única no Drive.':'Índice privado não localizado nesta conta.');const r=await fetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(list.files[0].id)+'?alt=media',{headers,cache:'no-store'});if(!r.ok)throw Error('Índice privado indisponível: HTTP '+r.status);const d=await r.json();if(!d.cards||typeof d.cards!=='object')throw Error('Índice privado inválido.');return d.cards})().catch(e=>{mapPromise=null;throw e}));}
const privateURLs=new Map();let observingPrivate=false;
function syncPrivateObserver(){if(privateURLs.size&&!observingPrivate){privateCleanup.observe(document.body,{childList:true,subtree:true});observingPrivate=true;}else if(!privateURLs.size&&observingPrivate){privateCleanup.disconnect();observingPrivate=false;}}
function revokePrivate(node){const url=privateURLs.get(node);if(url){URL.revokeObjectURL(url);privateURLs.delete(node);syncPrivateObserver();}}
const privateCleanup=new MutationObserver(()=>{if(!privateURLs.size){syncPrivateObserver();return;}for(const n of privateURLs.keys())if(!n.isConnected||!currentToken()||currentToken()!==mapToken){revokePrivate(n);n.querySelector('.bm349-private-preview')?.remove();const st=n.querySelector('[data-private-state]');if(st){st.dataset.privateState='PENDENTE';st.textContent='Acesso privado encerrado. Conecte novamente o Drive.';}}});
function privateFigure(f,m){
 const b=el('button',m.editorialStatic?'Exibir figura':'Exibir original do Drive','secondary zoom');b.type='button';const status=el('small',' Acesso restrito à conta autorizada.');status.dataset.privateState='PENDENTE';f.append(b,status);
 const cardId=m.private_card_id;
 b.onclick=async()=>{if(b.disabled)return;const requestedSession=currentToken();let obj;b.disabled=true;status.dataset.privateState='CARREGANDO';status.textContent='Consultando o arquivo privado…';
  try{const blob=await window.BMVS41PrivateMedia.read(cardId,m.id,!!m.editorialStatic);if(!(/^image\/(png|jpeg|webp|gif)$/.test(blob.type)||(m.editorialStatic&&blob.type==='image/svg+xml')))throw Error('Formato inválido');
   if(!f.isConnected||!requestedSession||currentToken()!==requestedSession)throw Error('Sessão privada encerrada. Conecte novamente o Drive.');obj=URL.createObjectURL(blob);const im=el('img');im.alt=m.alt||m.caption;im.src=obj;await im.decode();
   if(!f.isConnected||currentToken()!==requestedSession){URL.revokeObjectURL(obj);obj=null;throw Error('Sessão privada encerrada.');}revokePrivate(f);privateURLs.set(f,obj);syncPrivateObserver();mapToken=currentToken();f.querySelector('.bm349-private-preview')?.remove();
   const wrap=el('div',undefined,'diagram bm349-private-preview');wrap.append(im);status.before(wrap);status.dataset.privateState='CARREGADA';status.textContent='Original carregado nesta sessão autorizada.';b.textContent=m.editorialStatic?'Recarregar figura':'Recarregar original';obj=null;
  }catch(e){if(obj)URL.revokeObjectURL(obj);status.dataset.privateState='BLOQUEADO';status.textContent=e.message}finally{b.disabled=false}
 };
 // Load originals automatically only after the appropriate side is revealed and in an authorized session.
 if(currentToken())queueMicrotask(()=>{if(f.isConnected&&currentToken()&&!b.disabled)b.click();});
 }
function figure(m){const f=el('figure');f.dataset.mediaId=m.id;f.dataset.role=m.role;const im=el('img'),wrap=el('div',undefined,'diagram'),zoom=el('button','Ampliar figura','secondary zoom');if(typeof m.src==='string'&&(m.src.startsWith('data:image/svg+xml;charset=utf-8,')||/^assets\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+\.svg$/.test(m.src))){im.decoding='async';im.src=m.src;im.alt=m.alt||m.caption;im.addEventListener('error',()=>{if(!wrap.querySelector('.bm-media-error'))wrap.append(el('small','Figura indisponível nesta sessão. O vínculo e a legenda foram preservados.','bm-media-error'));},{once:true});wrap.append(im);zoom.type='button';zoom.setAttribute('aria-expanded','false');zoom.onclick=()=>{const expanded=wrap.classList.toggle('expanded');zoom.setAttribute('aria-expanded',String(expanded));zoom.textContent=expanded?'Reduzir figura':'Ampliar figura'};f.append(wrap,el('figcaption',m.caption),zoom)}else{f.append(el('figcaption',m.caption+' — original preservado no acervo privado; a exibição requer acesso autorizado.'))}if(m.private_original)privateFigure(f,m);if(false&&safeLink(m.url)){const a=el('a','Arquivo de origem no Drive');a.href=m.url;a.target='_blank';a.rel='noopener noreferrer';a.className='origin';f.append(a)}return f}
function details(title,content,cls='',marks=[]){const det=el('details',undefined,cls),box=el('div');det.append(el('summary',title));if(typeof content==='string')box.append(marks.length?marked(content,marks):el('p',content));else box.append(content);det.append(box);return det}
// Histórico: preserve o texto original no JSON e renderize tabelas Markdown em células reais sem injetar HTML.
function historic(text){const root=el('div',undefined,'historic-content');const lines=String(text||'').split('\n');for(let i=0;i<lines.length;){const l=lines[i].trim();if(l.startsWith('|')&&i+1<lines.length&&/^\s*\|[\s:|\-]+\|\s*$/.test(lines[i+1])){const cells=s=>s.trim().replace(/^\||\|$/g,'').split('|').map(t=>t.trim().replaceAll('**',''));const headers=cells(l);let rows=[];i+=2;while(i<lines.length&&lines[i].trim().startsWith('|')){const r=cells(lines[i++]);if(r.length===headers.length)rows.push(r);else root.append(el('p',r.join(' | ')))}if(rows.length)root.append(table({title:'Quadro histórico',headers,rows}));continue}i++;if(!l)continue;const stripped=l.replace(/^#{1,6}\s*/,'').replaceAll('**','');root.append(el(l.startsWith('### ')?'h3':'p',stripped))}return root}

async function ensureHistory(id){if(history[id]?.card&&history[id]?.profile)return;if(!legacyIds.has(id))throw Error('Histórico público ausente para '+id);const c=(typeof cards!=='undefined'&&Array.isArray(cards)?cards:[]).find(x=>x.id===id);if(!c)throw Error('Cartão original indisponível no catálogo: '+id);let p=null;try{p=await previousLayers?.get?.(id)}catch(e){console.warn('Ponte de histórico indisponível',id,e)}if(!p||p.layers?.length!==11)p=await window.BM194VersosPublicos?.load?.(id);if(!p||p.layers?.length!==11)throw Error('Onze módulos históricos indisponíveis: '+id);history[id]={card:c,profile:{...p,source:c.reference}};}
function build(id){const r=records[id],m=r.learning_model,h=history[id];const a=el('article',undefined,'bm349-reading');a.dataset.bm349Card=id;a.append(el('h3',r.title));if(m.literal_text){const b=el('section',undefined,'literal');b.append(el('div','Texto legal literal','formula-label'));for(const p of m.literal_text.split('\n'))b.append(marked(p,m.literal_marks));a.append(b)}for(const b of m.sequence){const k=b.index;if(b.type==='paragraph')a.append(marked(m.paragraphs[k],m.marks));else if(b.type==='formula')a.append(formula(m.formula.items[k],m.marks));else if(b.type==='table')a.append(table(m.table.items[k]));else if(b.type==='media')a.append(figure(m.media.items[k]));}a.append(details('Macete',m.mnemonic),details('Recuperação adicional — sem gabarito',m.transfer_question));const source=el('div');source.append(el('p',m.source_note));for(const s of m.sources||[]){if(!safeLink(s.url))continue;const link=el('a',s.label||s.url);link.href=s.url;link.target='_blank';link.rel='noopener noreferrer';const p=el('p');p.append(link);source.append(p)}source.append(el('p',h.profile.source||h.card.reference));a.append(details('Fundamento e fontes',source));const hist=el('div');hist.append(el('h4','Frente e verso anteriores'),historic(h.card.front),historic(h.card.back),el('h4','Explicação anterior'),historic(h.card.expl),el('h4','Onze módulos históricos'));for(const l of h.profile.layers){const section=el('section',undefined,'historic-module');section.dataset.ord=l.ord;section.append(el('h4',l.titulo),historic(l.texto));hist.append(section)}a.append(details('Resposta evolutiva integral',hist,'evolution'));const rel=el('div');for(const next of r.related_card_ids){const b=el('button',next+' · consultar na lateral','bm349-related');b.type='button';b.dataset.cardId=next;b.onclick=()=>window.BM317RelatedNavigator?.openReferenced?.(next);rel.append(b)}if(rel.children.length)a.append(details('Cartões relacionados',rel));return a;}

// Consolidated profiles are compiled into the existing immutable catalog.
// No observer, extra request, SRS write or second catalog in the browser.
let consolidatedIndex=null,consolidatedSource=null;
function consolidated(id){
 const list=typeof cards!=='undefined'&&Array.isArray(cards)?cards:null;
 if(!list)return null;
 if(list!==consolidatedSource){consolidatedSource=list;consolidatedIndex=new Map(list.filter(c=>c.consolidation?.profile).map(c=>[c.id,c]));}
 return consolidatedIndex.get(id)||null;
}
function consolidatedProfile(id){
 const c=consolidated(id);
 if(!c?.consolidation?.profile)return null;
 const p=c.consolidation.profile;
 if(!p.front&&c.front)p.front=c.front;
 if(!p.title)p.title=c.portuguese_guide?.title||[c.subject,c.sub].filter(Boolean).join(' — ')||c.id;
 return p;
}
function editorialTables(m){
 const list=[],seen=new Set();
 const push=t=>{if(!validEditorialTable(t))return;const key=JSON.stringify([t.title||'',t.headers,t.rows]);if(seen.has(key))return;seen.add(key);list.push(t);};
 if(Array.isArray(m?.tables))for(const t of m.tables)push(t);
 if(m?.table)push(m.table);
 return list;
}
function buildConsolidated(id){
 const c=consolidated(id),r=c.consolidation.profile,m=r.editorial||{};
 const a=el('article',undefined,'bm349-reading');a.dataset.bm349Card=id;a.dataset.bmConsolidated=id;
 const draftKey='BM_CARD_DRAFT_V71:'+id;
 const loadDraft=()=>{try{const raw=localStorage.getItem(draftKey);return raw?JSON.parse(raw):null}catch{return null}};
 const applyDraftToCard=draft=>{
  if(!draft||typeof draft!=='object')return;
  if(typeof draft.front==='string'&&draft.front.trim())c.front=draft.front;
  if(typeof draft.back==='string'&&draft.back.trim()){
   c.back=draft.back;r.back=draft.back;
   m.answer_paragraphs=draft.back.split(/\n{2,}/).map(s=>s.trim()).filter(Boolean);
   if(Array.isArray(r.modules)){const m2=r.modules.find(x=>x.ord===2);if(m2)m2.texto=draft.back;}
  }
  if(typeof draft.mnemonic==='string'){c.mnemonic=draft.mnemonic;r.mnemonic=draft.mnemonic;}
  if(Array.isArray(draft.highlights))m.highlights=draft.highlights;
  if(Array.isArray(draft.media_captions)&&Array.isArray(m.media)){
   for(const item of draft.media_captions){const target=m.media.find(x=>x.id===item.id);if(target&&typeof item.caption==='string')target.caption=item.caption;}
  }
 };
 const existingDraft=loadDraft();
 if(existingDraft)applyDraftToCard(existingDraft);
 a.append(el('h3',r.title));
 const addParagraphs=(host,text,paragraphs,tag=false)=>editorialBlocks(host,Array.isArray(paragraphs)&&paragraphs.join('\n\n')===text?paragraphs.join('\n\n'):text,m.highlights,m.formulas,tag);
 const verbPractice=window.BMVerbPractice?.mount(r)||null;
 const tabDefs=[
  {key:'resposta',label:'Resposta'},
  {key:'regras',label:'Aplicação & Regras'},
  {key:'macete',label:'Macete & Fontes'},
  {key:'modulos',label:'11 Módulos & Histórico'},
  {key:'editar',label:'✎ Editar & Formatar'}
 ];
 if(verbPractice)tabDefs.splice(1,0,{key:'conjugacao',label:'Treino de conjugação'});
 const tabBar=el('div',undefined,'bm349-tabs');tabBar.setAttribute('role','tablist');tabBar.setAttribute('aria-label','Seções do cartão');
 const panels={},tabs=[];
 let editMounted=false,onEditOpen=null;
 const activate=key=>{
  for(const t of tabs){
   const on=t.dataset.tabKey===key;
   t.setAttribute('aria-selected',String(on));
   t.tabIndex=on?0:-1;
  }
  for(const [k,panel] of Object.entries(panels))panel.hidden=k!==key;
  if(key==='editar'&&!editMounted&&typeof onEditOpen==='function'){editMounted=true;onEditOpen();}
 };
 tabDefs.forEach((def,idx)=>{
  const btn=el('button',def.label,'bm349-tab');
  btn.type='button';btn.dataset.tabKey=def.key;
  btn.setAttribute('role','tab');
  btn.setAttribute('aria-selected',idx===0?'true':'false');
  btn.tabIndex=idx===0?0:-1;
  btn.onclick=()=>activate(def.key);
  btn.onkeydown=e=>{
   if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;
   e.preventDefault();
   const next=tabs[(idx+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length];
   activate(next.dataset.tabKey);next.focus();
  };
  tabs.push(btn);tabBar.append(btn);
  const panel=el('div',undefined,'bm349-tab-panel');
  panel.setAttribute('role','tabpanel');panel.dataset.tabPanel=def.key;
  if(idx!==0)panel.hidden=true;
  panels[def.key]=panel;
 });
 a.append(tabBar);
 if(verbPractice)panels.conjugacao.append(verbPractice);
 const renderRespostaInto=(target,backText,paragraphs,highlightsList,mediaList,tablesList)=>{
  target.replaceChildren();
  editorialBlocks(target,Array.isArray(paragraphs)&&paragraphs.join('\n\n')===backText?paragraphs.join('\n\n'):backText,highlightsList,m.formulas,true);
  if(tablesList.length){
   for(const t of tablesList){try{target.append(table({...t,title:t.title||'Quadro comparativo'},highlightsList||[]));}catch(e){if(r.modules?.[5]?.texto)editorialBlocks(target,r.modules[5].texto,highlightsList);}}
  }else if(r.modules?.[5]?.texto){target.append(el('h2','Comparação'));editorialBlocks(target,r.modules[5].texto,highlightsList);}
  for(const f of m.formulas||[]){try{target.append(formula(f,highlightsList));}catch(e){const fallback=el('div',undefined,'formula');fallback.append(el('div',f.title||'Fórmula','formula-label'),el('p',r.modules?.[4]?.texto||''),el('small',f.units||'','formula-units'));target.append(fallback);}}
  const mediaFigs=[];
  for(const x of mediaList||[]){
   if(!['VERSO_APOS_TENTATIVA','IMAGEM_DO_CARTAO','IMAGEM_DO_CARTÃO'].includes(x.role))continue;
   const src=x.inline_svg?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(x.inline_svg):x.src;
   if(src||x.private_original)mediaFigs.push(figure({...x,id:x.id,role:x.role,caption:x.caption||x.id,src,private_card_id:id}));
  }
  if(mediaFigs.length){
   target.append(el('h2','Mapas visuais e figuras ('+mediaFigs.length+')'));
   for(const f of mediaFigs.slice(0,2))target.append(f);
   if(mediaFigs.length>2){
    const extraWrap=el('div');
    for(const f of mediaFigs.slice(2))extraWrap.append(f);
    target.append(details('Ver mais '+(mediaFigs.length-2)+' figura(s) / mapa(s) visual(is)',extraWrap,'bm349-more-media'));
   }
  }
 };
 const pResp=panels.resposta;
 const tables=editorialTables(m);
 renderRespostaInto(pResp,r.back,m.answer_paragraphs,m.highlights||[],m.media||[],tables);
 const pRegras=panels.regras;
 const addBlock=(host,heading,txt)=>{if(!txt)return;const sec=el('section',undefined,'bm349-section-block');sec.append(el('h2',heading));addParagraphs(sec,txt);host.append(sec);};
 addBlock(pRegras,c.group==='PORTUGUES'?'Como aplicar':'Mecanismo',r.modules?.[3]?.texto);
 addBlock(pRegras,'Aplicação e transferência',r.modules?.[6]?.texto);
 addBlock(pRegras,'Critérios e unidades',r.modules?.[4]?.texto);
 addBlock(pRegras,'Condições e exceções',r.modules?.[8]?.texto);
 addBlock(pRegras,'Pegadinhas',r.modules?.[9]?.texto);
 const pMacete=panels.macete;
 addBlock(pMacete,'Macete',r.mnemonic);
 if(r.source){const sec=el('section',undefined,'bm349-section-block');sec.append(el('h2','Fundamento e fontes'),el('p',r.source));pMacete.append(sec);}
 const related=el('div');
 for(const next of c.related_card_ids||[]){const b=el('button',next+' · consultar na lateral','bm349-related');b.type='button';b.dataset.cardId=next;b.onclick=()=>window.BM317RelatedNavigator?.openReferenced?.(next);related.append(b);}
 if(related.children.length){const sec=el('section',undefined,'bm349-section-block');sec.append(el('h2','Cartões relacionados'),related);pMacete.append(sec);}
 const pMod=panels.modulos;
 const hist=el('div');
 for(const layer of r.modules||[]){const block=el('section',undefined,'historic-module');block.dataset.ord=layer.ord;block.append(el('h4',layer.ord+' · '+layer.titulo),historic(layer.texto));hist.append(block);}
 const original=c.consolidation.original;
 if(original){hist.append(el('h4','Versão anterior do núcleo'),historic(original.front),historic(original.back),historic(original.expl));}
 hist.append(el('p','IDs históricos preservados: '+(c.consolidation.historical_ids||[]).join(', ')));
 pMod.append(details('Resposta evolutiva integral — 11 módulos e histórico',hist,'evolution'));

 // VS71: 5ª aba — Editor visual com prévia ao vivo (grifos M04 + SVGs + tabelas) e botão Sincronizar
 const pEdit=panels.editar;
 const edGrid=el('div',undefined,'bm349-editor-grid');
 const edForm=el('div',undefined,'bm349-editor-form');
 const edLive=el('div',undefined,'bm349-editor-live');
 const liveHead=el('div','Prévia ao vivo (idêntica ao verso com grifos e SVGs)','bm349-editor-live-head');
 const liveBody=el('div',undefined,'bm349-editor-live-body');
 edLive.append(liveHead,liveBody);

 const state={
  front:String(c.front||''),
  back:String(r.back||c.back||''),
  mnemonic:String(r.mnemonic||c.mnemonic||''),
  highlights:JSON.parse(JSON.stringify(m.highlights||[])),
  media:JSON.parse(JSON.stringify(m.media||[]))
 };

 const mkField=(lbl,val,rows)=>{
  const wrap=el('label',undefined,'bm349-ed-field');
  wrap.append(el('span',lbl,'bm349-ed-label'));
  const ta=document.createElement('textarea');ta.rows=rows;ta.value=val;ta.className='bm349-ed-ta';
  wrap.append(ta);return {wrap,ta};
 };
 const fFront=mkField('Pergunta (Frente)',state.front,3);
 const fBack=mkField('Verso (selecione um trecho abaixo para grifar)',state.back,8);
 const fMnem=mkField('Macete',state.mnemonic,3);

 const hlBar=el('div',undefined,'bm349-hl-bar');
 const hlInfo=el('span','Grifar seleção no verso:','bm349-hl-info');
 const boldChkWrap=el('label',undefined,'bm349-hl-bold-chk');
 const boldChk=document.createElement('input');boldChk.type='checkbox';
 boldChkWrap.append(boldChk,document.createTextNode(' Negrito (Erro real)'));
 const palette=[
  {kind:'core',color:'#FDE68A',label:'Regra'},
  {kind:'agent',color:'#BBF7D0',label:'Agente/Ação'},
  {kind:'condition',color:'#BAE6FD',label:'Condição'},
  {kind:'exception',color:'#FECDD3',label:'Exceção'}
 ];
 const chipsHost=el('div',undefined,'bm349-hl-chips');
 const edStatus=el('p',existingDraft?'Rascunho local ativo neste navegador. Clique em Sincronizar para exportar o delta atualizado.':'Edite texto, grifos ou legendas dos SVGs e clique em Sincronizar.','bm349-ed-status');

 const refreshLive=()=>{
  const paras=state.back.split(/\n{2,}/).map(s=>s.trim()).filter(Boolean);
  renderRespostaInto(liveBody,state.back,paras,state.highlights,state.media,tables);
  chipsHost.replaceChildren();
  if(!state.highlights.length){chipsHost.append(el('small','Nenhum grifo ativo neste cartão.','muted'));return;}
  state.highlights.forEach((h,idx)=>{
   const chip=el('span',undefined,'bm349-hl-chip');
   chip.style.background=h.color||'#FDE68A';
   const txt=el('span',(h.text||'').slice(0,48)+((h.text||'').length>48?'…':''));
   if(h.bold)txt.style.fontWeight='800';
   const bBtn=el('button','B','bm349-chip-btn');bBtn.type='button';bBtn.title='Alternar negrito (erro real)';
   bBtn.onclick=()=>{h.bold=!h.bold;if(h.bold&&!h.error_evidence)h.error_evidence='EDIT-MANUAL-'+id;refreshLive();};
   const xBtn=el('button','×','bm349-chip-btn');xBtn.type='button';xBtn.title='Remover grifo';
   xBtn.onclick=()=>{state.highlights.splice(idx,1);refreshLive();};
   chip.append(txt,bBtn,xBtn);chipsHost.append(chip);
  });
 };

 hlBar.append(hlInfo);
 for(const p of palette){
  const b=el('button',p.label,'bm349-hl-btn');b.type='button';b.style.background=p.color;
  b.onclick=()=>{
   const s=fBack.ta.selectionStart,e=fBack.ta.selectionEnd;
   const sel=fBack.ta.value.slice(s,e).trim();
   if(!sel||sel.length<2){edStatus.textContent='Selecione primeiro um trecho dentro do campo Verso para aplicar o grifo.';return;}
   const item={text:sel,kind:p.kind,color:p.color};
   if(boldChk.checked){item.bold=true;item.error_evidence='EDIT-MANUAL-'+id;}
   const prevIdx=state.highlights.findIndex(x=>x.text===sel);
   if(prevIdx>=0)state.highlights[prevIdx]=item;else state.highlights.push(item);
   edStatus.textContent='Grifo adicionado na prévia ao vivo ('+p.label+').';
   refreshLive();
  };
  hlBar.append(b);
 }
 hlBar.append(boldChkWrap);

 // SVGs captions editor
 const svgBox=el('div',undefined,'bm349-ed-svgs');
 const svgItems=state.media.filter(x=>x.inline_svg||x.svg_inline);
 if(svgItems.length){
  svgBox.append(el('span','SVGs do cartão ('+svgItems.length+') — ajuste a legenda se precisar:','bm349-ed-label'));
  svgItems.forEach(item=>{
   const row=el('div',undefined,'bm349-ed-svg-row');
   const inp=document.createElement('input');inp.type='text';inp.value=item.caption||item.id;inp.className='bm349-ed-inp';
   inp.addEventListener('input',()=>{item.caption=inp.value;refreshLive();});
   row.append(el('small',item.id,'bm349-ed-svg-id'),inp);
   svgBox.append(row);
  });
 }

 fFront.ta.addEventListener('input',()=>{state.front=fFront.ta.value;});
 fBack.ta.addEventListener('input',()=>{state.back=fBack.ta.value;refreshLive();});
 fMnem.ta.addEventListener('input',()=>{state.mnemonic=fMnem.ta.value;});

 const actions=el('div',undefined,'bm349-ed-actions');
 const btnSync=el('button','⟳ Aplicar local + Baixar Delta','bm349-btn-sync');btnSync.type='button';
 const btnReset=el('button','Restaurar original','bm349-btn-reset');btnReset.type='button';

 btnSync.onclick=()=>{
  const draft={
   schema:'BM-CARD-EDIT-DELTA/1',
   card_id:id,
   updated_at:new Date().toISOString(),
   front:state.front.trim(),
   back:state.back.trim(),
   answer_paragraphs:state.back.trim().split(/\n{2,}/).map(s=>s.trim()).filter(Boolean),
   mnemonic:state.mnemonic.trim(),
   highlights:state.highlights.filter(h=>h.text&&state.back.includes(h.text)),
   media_captions:state.media.map(x=>({id:x.id,caption:x.caption||x.id})),
   srs_modified:false
  };
  try{localStorage.setItem(draftKey,JSON.stringify(draft));}catch{}
  applyDraftToCard(draft);
  const modalFront=document.querySelector('#bmCardPeekV050 .bm-v050-peek-front');
  if(modalFront&&window.BancoMestreVisualizarCardV050?.currentId===id)modalFront.textContent=draft.front;
  renderRespostaInto(pResp,r.back,m.answer_paragraphs,m.highlights||[],m.media||[],tables);
  try{
   const blob=new Blob([JSON.stringify(draft,null,2)],{type:'application/json;charset=utf-8'});
   const url=URL.createObjectURL(blob);
   const dl=document.createElement('a');dl.href=url;dl.download='DELTA_EDIT_'+id+'.json';dl.click();
   setTimeout(()=>URL.revokeObjectURL(url),1500);
  }catch{}
  edStatus.textContent='Aplicado neste navegador e delta DELTA_EDIT_'+id+'.json baixado (não promove no Drive automaticamente; SRS intacto).';
 };
 btnReset.onclick=()=>{
  try{localStorage.removeItem(draftKey);}catch{}
  edStatus.textContent='Rascunho local removido. Recarregue a consulta para restaurar os dados originais do Drive.';
 };

 actions.append(btnSync,btnReset);
 edForm.append(fFront.wrap,fBack.wrap,hlBar,chipsHost,fMnem.wrap,svgBox,actions,edStatus);
 edGrid.append(edForm,edLive);
 pEdit.append(edGrid);
 onEditOpen=refreshLive;

 a.append(pResp,pRegras,pMacete,pMod,pEdit);
 return a;
}

const stamp=new WeakMap();async function renderAnswer(host,id){const token={};stamp.set(host,token);if(consolidated(id)){if(host.isConnected&&!host.closest('[hidden]')){try{host.replaceChildren(buildConsolidated(id));}catch(e){const c=consolidated(id),p=c.consolidation.profile,fallback=el('article',undefined,'bm349-reading');fallback.dataset.bm349Card=id;fallback.dataset.bmConsolidated=id;fallback.dataset.renderFallback='true';fallback.append(el('h3',p.title),el('p',p.back));for(const layer of p.modules||[]){if(layer.ord===1||layer.ord===2)continue;fallback.append(details(layer.titulo,layer.texto));}fallback.append(el('small','Parte da apresentação gráfica não pôde ser exibida; conteúdo textual preservado.'));host.replaceChildren(fallback);console.warn('Falha de apresentação consolidada',id,e);}}return;}host.replaceChildren(el('p','Cartão não disponível no perfil.'));return;try{await load();await ensureHistory(id);if(host.isConnected&&stamp.get(host)===token&&!host.closest('[hidden]')&&(!host.matches('.bm-v050-peek-answer')||window.BancoMestreVisualizarCardV050?.currentId===id))host.replaceChildren(build(id));}catch(e){if(host.isConnected&&stamp.get(host)===token)host.replaceChildren(el('p','Falha ao carregar: '+e.message));}}
async function renderFront(host,id){const token={};stamp.set(host,token);host.replaceChildren();if(consolidated(id)){for(const m of consolidatedProfile(id).editorial.media||[])if(['FRONT_ENUNCIADO','IMAGEM_DA_QUESTAO','IMAGEM_DA_QUESTÃO'].includes(m.role)){const src=m.inline_svg?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(m.inline_svg):m.src;if(src||m.private_original)host.append(figure({...m,src,private_card_id:id}));}return;}return;try{await load();if(!host.isConnected||stamp.get(host)!==token)return;const r=records[id];for(const m of r.learning_model.media.items||[])if(m.role==='FRONT_ENUNCIADO')host.append(figure(m))}catch(e){if(host.isConnected&&stamp.get(host)===token)host.append(el('p','Dados gráficos indisponíveis: '+e.message))}}
const prev=window.BM198Format;if(prev?.render){window.BM198Format=Object.freeze({...prev,render(host,rec,id,...rest){if(!consolidated(id))return prev.render(host,rec,id,...rest);void renderAnswer(host,id);return {modules:11,srsChanged:false,version:'V349-CANDIDATO'};}})}
window.BM349=Object.freeze({has:id=>!!consolidated(id),get:id=>consolidatedProfile(id),load:id=>consolidated(id)?Promise.resolve(consolidatedProfile(id)):Promise.reject(Error('Cartão fora do perfil')),renderAnswer,renderFront,decorateLegacyText});
// Pacotes de restauração carregados somente quando um cartão correspondente é aberto.
})();
