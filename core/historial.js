/* Historial lateral (F6), estilo chatter de Odoo */
let selKey=null;
function recOf(k){if(!k||!ST)return null;const i=k.indexOf(':'),t=k.slice(0,i),id=k.slice(i+1);
  if(t==='reporte'){const r=rows.find(x=>x.id===id);return r&&{title:r.prov+' · '+(r.detalle||r.periodo),sub:'Reporte · '+r.concepto+' · '+fmt(r.monto,r.moneda),log:r.log}}
  if(t==='promo'){const p=promos.find(x=>x.id===id);return p&&{title:p.prov+' · '+p.nom,sub:'Promoción · '+fdate(p.desde)+' – '+fdate(p.hasta)+(p.finStock==='SI'?' y/o hasta agotar stock':''),log:p.log||[]}}
  if(t==='acuerdo'){const a=acs.find(x=>x.id===id);return a&&{title:a.prov+' · '+(a.mes?mesFolder(a.mes):''),sub:'Acuerdo comercial'+(a.desc?' · '+a.desc:''),log:a.log||[]}}
  if(t==='usuario'){const u=(ST.usuarios||[]).find(x=>x.email===id);return u&&{title:u.nombre,sub:'Usuario · '+u.email,log:u.log||[]}}
  return null}
function markSel(){for(const t of document.querySelectorAll('tr.sel'))t.classList.remove('sel');if(selKey)for(const t of document.querySelectorAll('tr[data-k]'))if(t.dataset.k===selKey)t.classList.add('sel')}
const accHtml=s=>{const m=/^(.*?)\s*\[file:([\w-]+)\]\s*$/.exec(String(s||''));if(!m)return esc(s);const id=m[2];if(!IMG_RE.test(m[1]))return esc(m[1])+` <a href="https://drive.google.com/file/d/${id}/view" target="_blank" rel="noopener">Abrir archivo</a>`;return esc(m[1])+`<a class="thumb" href="#" data-view="${id}"><img data-drv="${id}" alt="" loading="lazy"></a>`};
const nomU=(c,l)=>(l&&l[c])||(ST.usuarios||[]).find(u=>u.email===c)?.nombre||(c===ST.me.email?ST.me.nombre:c);
const itemHtml=(x,extra)=>{const n=nomU(x.usuario,HG&&HG.nombres);return `<li><span class="av">${esc(String(n||'?').charAt(0).toUpperCase())}</span><div><div class="who"><b>${esc(n)}</b><span>${esc(extra?String(x.fecha||'').slice(11,16):tsFmt(x.fecha))}</span></div>${extra||''}<div class="what">${accHtml(x.accion)}</div></div></li>`};
/* ---------- historial global: todos los cambios de la app ----------
   HG = {lista (más reciente primero), nombres, completo}. Se descarga cada vez que se abre el historial, no con cada refresco (historialGlobal);
   si el servidor aún no tiene esa función, se arma con los registros ya cargados (sin los eliminados). */
let DR='reg',HG=null,HG_ST=null,hgPide=0,drN=100,drAcc=0;
/* historial de un registro: el servidor nuevo ya no lo manda con los datos (ST.sinHist), se pide al abrirlo */
let RG={k:'',log:null,err:''},rgPide=0;
async function cargaReg(){const k=selKey,i=k.indexOf(':'),n=++rgPide,t=token;if(RG.k!==k)RG={k,log:null,err:''};
  let log=null,err='';try{log=await rpc('historialDe',[t,k.slice(0,i),k.slice(i+1)])}catch(e){if(/Sesión vencida/.test(e.message))return salir(true);err='No se pudo cargar el historial. Cierra y vuelve a abrir.'}
  if(n!==rgPide||t!==token)return;RG={k,log,err};if($('#drawer').classList.contains('open')&&DR==='reg'&&selKey===k)renderDrawer()}
/* pide al servidor lo que se está viendo */
function drPide(){drAcc=ACC_N;const r=recOf(selKey);if(DR==='all'||!r)cargaGlobal();else if(ST.sinHist)cargaReg()}
function hgLocal(){const l=[],mete=(t,id,log)=>(log||[]).forEach(x=>l.push({...x,tipo:t,refId:id}));
  rows.forEach(r=>mete('reporte',r.id,r.log));promos.forEach(p=>mete('promo',p.id,p.log));acs.forEach(a=>mete('acuerdo',a.id,a.log));(ST.usuarios||[]).forEach(u=>mete('usuario',u.email,u.log));
  return {lista:l.map((x,i)=>[x,i]).sort((a,b)=>String(b[0].fecha).localeCompare(String(a[0].fecha))||b[1]-a[1]).map(x=>x[0]),nombres:{},completo:false}}
async function cargaGlobal(){const st=HG_ST=ST,n=++hgPide,t=token;if(!HG)HG={...hgLocal(),carga:true};
  let h=null;try{h=await rpc('historialGlobal',[t])}catch(e){if(/Sesión vencida/.test(e.message))return salir(true)}
  if(n!==hgPide||t!==token)return;HG=h&&h.lista?{...h,completo:true}:{...hgLocal(),fallo:!!ST.sinHist};if($('#drawer').classList.contains('open')&&DR==='all')pintaGlobal()}
function pintaGlobal(){
  const us=[...new Set(HG.lista.map(x=>x.usuario).filter(Boolean))].map(c=>[c,nomU(c,HG.nombres)]).sort((a,b)=>String(a[1]).localeCompare(String(b[1]))),u0=$('#dr-u').value;
  $('#dr-u').innerHTML='<option value="">Todos los usuarios</option>'+us.map(([c,n])=>`<option value="${esc(c)}">${esc(n)}</option>`).join('');$('#dr-u').value=us.some(x=>x[0]===u0)?u0:'';
  const u=$('#dr-u').value,m=$('#dr-m').value,ws=norm($('#dr-q').value).split(/\s+/).filter(Boolean),tit={};
  const de=x=>{const k=x.tipo+':'+x.refId;if(!(k in tit)){const r=recOf(k);tit[k]=r?{k,t:r.title}:{t:'Registro eliminado'}}return tit[k]};
  const l=HG.lista.filter(x=>(!u||x.usuario===u)&&(!m||x.tipo===m)&&(!ws.length||(d=>ws.every(w=>d.includes(w)))(norm(de(x).t+' '+x.accion+' '+nomU(x.usuario,HG.nombres)))));
  $('#dr-title').textContent='Todos los cambios';$('#dr-sub').textContent=`${l.length} ${l.length===1?'cambio':'cambios'}, del más reciente al más antiguo.`+(HG.carga?' Cargando…':HG.fallo?' No se pudo cargar. Cierra y vuelve a abrir.':HG.completo?(HG.total>HG.lista.length?` Se cargan los últimos ${HG.lista.length} de ${HG.total}.`:''):' No incluye registros eliminados.');
  let dia='';$('#dr-list').innerHTML=l.slice(0,drN).map(x=>{const d=String(x.fecha||'').slice(0,10),h=d!==dia?`<li class="dia">${d===today()?'Hoy, ':''}${esc(fdate(d))}</li>`:'';dia=d;const r=de(x);
    return h+itemHtml(x,r.k?`<button type="button" class="dr-de" data-ir="${esc(r.k)}">${esc(r.t)}</button>`:`<span class="dr-de no">${esc(r.t)}</span>`)}).join('')
    +(l.length>drN?`<li class="mas"><button type="button" class="ghost sm" id="dr-mas">Ver ${Math.min(100,l.length-drN)} más</button></li>`:'')||'<li class="dia">Ningún cambio con estos filtros.</li>'}
function renderDrawer(){const r=recOf(selKey),all=DR==='all'||!r;
  $('#dr-t-reg').hidden=!r;$('#dr-t-reg').setAttribute('aria-pressed',!all);$('#dr-t-all').setAttribute('aria-pressed',all);$('#dr-fil').hidden=!all;$('#drawer').classList.toggle('all',all);
  if(all){DR='all';if(!HG)HG={...hgLocal(),carga:true};return pintaGlobal()}
  $('#dr-title').textContent=r.title;$('#dr-sub').textContent=r.sub;
  const log=!ST.sinHist?r.log:RG.k===selKey?RG.log:null;if(!log){$('#dr-list').innerHTML=`<li style="display:block" class="note">${esc(RG.k===selKey&&RG.err||'Cargando…')}</li>`;return}
  $('#dr-list').innerHTML=log.length?log.slice().reverse().map(x=>itemHtml(x)).join(''):'<li style="display:block" class="note">Sin cambios registrados todavía.</li>'}
function drawer(on){$('#drawer').classList.toggle('open',on);$('#app').classList.toggle('dr',on);if(on){drN=100;drPide();renderDrawer()}}
const drModo=m=>{DR=m;drN=100;drPide();renderDrawer();$('#dr-list').scrollTop=0};
$('#dr-t-reg').onclick=()=>drModo('reg');$('#dr-t-all').onclick=()=>drModo('all');
$('#dr-close').onclick=()=>drawer(false);
for(const i of ['#dr-q','#dr-u','#dr-m'])$(i).addEventListener('input',()=>{drN=100;pintaGlobal()});
$('#dr-list').addEventListener('click',e=>{if(e.target.closest('#dr-mas')){drN+=100;return pintaGlobal()}const b=e.target.closest('[data-ir]');if(b){selKey=b.dataset.ir;markSel();drModo('reg')}});
/* clic en una fila la selecciona; clic en un espacio vacío quita la selección */
document.querySelector('main').addEventListener('click',e=>{const tr=e.target.closest('tr[data-k]');
  if(!tr){if(selKey&&!e.target.closest('tr,button,a,input,select,label,summary')){selKey=null;markSel();if($('#drawer').classList.contains('open'))drModo('all')}return}
  selKey=tr.dataset.k;markSel();if($('#drawer').classList.contains('open'))drModo('reg')});
addEventListener('keydown',e=>{
  if(e.key==='Escape'&&$('#drawer').classList.contains('open')&&!document.querySelector('dialog[open]')){drawer(false);return}
  if(e.key!=='F6')return;e.preventDefault();if(!ST)return;
  if($('#dlg').open&&current){selKey='reporte:'+current;$('#dlg').close();current=null;markSel();DR='reg';drawer(true);return}
  if(document.querySelector('dialog[open]'))return;
  /* F6: con fila seleccionada, su historial; sin selección, todos los cambios de la app */
  const on=!$('#drawer').classList.contains('open');if(on)DR=recOf(selKey)?'reg':'all';drawer(on)});
