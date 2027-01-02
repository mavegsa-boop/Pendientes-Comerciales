/* Módulo Chat: ventana de preguntas. Solo dibuja; entender y calcular está en motor.js.
   Usa los registros que el usuario ya puede ver (rows): no consulta al servidor ni cambia datos. */
let CHAT_PAUSA=1300; /* milisegundos que Mavi "escribe" antes de responder */
(function(){
const log=$('#ch-log'),pan=$('#ch-pan'),btn=$('#ch-btn'),q=$('#ch-q');let ctx=null,acc=[],ult=null;
const EJ=['Cuánto nos falta cobrar','Qué proveedor debe más','Cuánto cobramos este mes','Los 5 pendientes más antiguos','Cobrado octubre vs noviembre','Cuántos pendientes hay por área'];
const EJM=[['promociones','Promociones vigentes'],['promociones','Promociones que requieren reporte'],['promociones','A quién llega la alerta de promociones'],['acuerdos','Acuerdos por proveedor'],['usuarios','Quién está en Marketing']];
const CAMP=['Estados','Proveedores','Facturas','Sin factura','Por finalizar gestión','Áreas','Tipos','Responsables','Última modificación'];
const f2=s=>s?fdate(s):'Sin fecha',val=(c)=>c.k==='pct'?c.v.toFixed(1).replace(/\.0$/,'')+'%':fmt(c.v,c.m),moneda=m=>MONN[m]||({EUR:'Euros'})[m]||m;
const botones=l=>l.length?`<div class="su">${l.map(x=>`<button type="button" data-ch="${acc.push(x)-1}">${esc(x.t)}</button>`).join('')}</div>`:'';
const ayuda=()=>`<p>Puedes preguntarme, por ejemplo:</p>${botones([...EJ,...(typeof ok==='function'?EJM.filter(([m])=>ok(m)).map(x=>x[1]):[]),...CAMP].map(t=>({t,q:t})))}`;
const saludo=()=>`<p>Hola${ST&&ST.me.nombre?', '+esc(ST.me.nombre.split(' ')[0]):''}. Soy Mavi.</p>`,puntos='<span class="pts" role="status" aria-label="Escribiendo"><i></i><i></i><i></i></span>',verEj=()=>botones([{t:'Ver ejemplos',ej:1}]);
function ficha(r,abierta){const d=[['Tipo',r.concepto],['Área',[r.area,r.subarea].filter(Boolean).join(' / ')],['Registro',f2(r.fecha)],['Monto',fmt(r.monto,r.moneda)],['Cobrado',fmt(r.cobrado,r.moneda)],['Saldo',fmt(r.saldo,r.moneda)],['Estado',r.estado],['Forma de cobro',r.forma],['Responsable',r.resp],['F0',r.f0],['NC / Factura',r.factura],['Gestión',r.gestionFin==='SI'?'Finalizada':''],['Vence',r.venc?f2(r.venc):''],['Descripción',r.detalle]].filter(x=>x[1]);
  return`<details${abierta?' open':''}><summary><b>${esc(r.prov)}</b><span class="n">${esc(fmt(r.saldo>0?r.saldo:r.monto,r.moneda))}</span><small>${esc(f2(r.fecha))} · ${r.saldo>0?'saldo':'monto'} · ${esc(r.estado)}${r.detalle?' · '+esc(r.detalle):''}</small></summary><dl>${d.map(([a,b])=>`<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>${typeof openDlg==='function'&&r.enCobro&&ok('cobros')?`<button type="button" class="ab" data-ab="${esc(r.id)}">Abrir en Cobros</button>`:''}</details>`}
const pago=h=>`<details><summary><b>${esc(h.r.prov)}</b><span class="n">${esc(fmt(h.cob,h.r.moneda))}</span><small>${esc(f2(h.f))}${h.p.doc?' · '+esc(h.p.doc):''}${h.r.detalle?' · '+esc(h.r.detalle):''}</small></summary>${ficha(h.r,1).replace(/^<details open><summary>.*?<\/summary>/,'').replace(/<\/details>$/,'')}</details>`;
/* ficha de promoción, acuerdo o usuario: los valores de d ya vienen escapados */
const tarj=x=>`<details${x.ab?' open':''}><summary><b>${esc(x.t)}</b><span class="n">${esc(x.n)}</span><small>${esc(x.s)}</small></summary><dl>${x.d.map(([a,b])=>`<dt>${esc(a)}</dt><dd>${b}</dd>`).join('')}</dl></details>`;
const cambio=x=>`<div class="cb"><b>${esc(x.quien)}</b><span class="n">${esc(f2(x.fecha))} ${esc(String(x.fecha).slice(11,16))}</span><p>${esc(x.accion)}</p><small>${esc(x.de)}</small></div>`;
/* listas largas: de 10 en 10 */
function lista(l,f){if(!l.length)return'';const id=acc.push({mas:l,f,i:10})-1;return`<div>${l.slice(0,10).map(x=>f(x)).join('')}</div>${l.length>10?`<div class="su"><button type="button" data-ch="${id}">Ver más (${l.length-10})</button></div>`:''}`}
function tabla(t,R){const mx=Math.max(...t.filas.map(x=>x.v),0),pc=R.med==='pct',g=R.tit.split(' por ').pop();
  return`<table>${t.m?`<caption>${esc(moneda(t.m))}</caption>`:''}<thead><tr><th scope="col">${esc(g[0].toUpperCase()+g.slice(1))}</th><th scope="col" class="n">${R.med==='n'?R.col||'Registros':esc(R.tit.replace(/ por [^ ]+( de cobro)?$/,''))}</th></tr></thead><tbody>${t.filas.map(x=>`<tr><td>${esc(x.k)}<span class="ba" style="width:${mx?Math.max(0,x.v/mx*100).toFixed(1):0}%"></span></td><td class="n">${R.med==='n'?x.v:esc(val({v:x.v,m:t.m,k:pc?'pct':''}))}</td></tr>`).join('')}</tbody></table>`}
function pinta(R){
  if(R.tipo==='ayuda')return ayuda();
  if(R.tipo==='gracias')return'<p>De nada.</p>';
  if(R.tipo==='nose')return`<p>No entendí la pregunta${R.palabras.length?`: no encontré ${R.palabras.map(w=>'"'+esc(w)+'"').join(' ni ')} en los registros`:''}. Prueba con otras palabras.</p>${verEj()}`;
  if(R.tipo==='noesta')return`<p>No encontré ${R.palabras.map(w=>'"'+esc(w)+'"').join(' ni ')} en los registros que puedes ver.</p>${botones([...R.sug,{t:'Ver ejemplos',ej:1}])}`;
  let h=R.avisos.map(a=>`<div class="av">${esc(a)}</div>`).join('');
  h+=`<div class="tit">${esc(R.tit)}</div>`;
  if(R.nota)h+=`<p>${esc(R.nota)}</p>`;
  if(R.cifras&&R.cifras.length)h+=`<div class="cif">${R.cifras.map(c=>`<b>${esc(val(c))}${c.de!=null?`<small>de ${esc(fmt(c.de,c.m))}</small>`:''}</b>`).join('')}</div>`;
  if(R.sub&&R.sub[0].length)h+=`<p>${R.sub[0].map(c=>esc(val(c))).join(' y ')} ${esc(R.sub[1])}</p>`;
  if(R.tres)h+=R.tres.map(m=>`<table><caption>${esc(moneda(m.m))}</caption><tbody>${[['Monto',m.monto],['Cobrado',m.cobrado],['Saldo por cobrar',m.saldo]].map(([a,b])=>`<tr><td>${a}</td><td class="n">${esc(fmt(b,m.m))}</td></tr>`).join('')}</tbody></table>`).join('');
  if(R.gana)h+=`<p>${R.gana.map(g=>`<b>${esc(g.k)}</b>${g.m||R.med==='n'?`, ${R.med==='n'?g.v+' registros':esc(val({v:g.v,m:g.m,k:R.med==='pct'?'pct':''}))}`:''}`).join('<br>')}</p>`;
  if(R.dif)h+=R.dif.map(d=>`<p>${d.d===0?'Son iguales':`${esc(d.b.k)} tiene ${esc(R.med==='n'?String(Math.abs(d.d)):fmt(Math.abs(d.d),d.m))} ${d.d>0?'más':'menos'} que ${esc(d.a.k)} (${d.d>0?'+':'-'}${Math.abs(d.d/d.a.v*100).toFixed(1)}%)`}.</p>`).join('');
  if(R.tablas)h+=R.tablas.map(t=>tabla(t,R)).join('');
  if(R.items)h+=lista(R.items,cambio);if(R.tarj)h+=lista(R.tarj,tarj);
  if(R.lista)h+=lista(R.lista,x=>ficha(x,R.ficha));if(R.pagos)h+=lista(R.pagos,pago);
  if(R.chips.length)h+=`<div class="ent">Entendí: ${R.chips.map(esc).join(' · ')}</div>`;
  const s=[...R.sug];if(R.tipo==='hist'&&typeof drModo==='function')s.push({t:'Abrir el historial completo (F6)',hg:1});if(R.ver&&R.ver.length)s.unshift({t:`Ver ${R.ver.length===1?'el registro':'los '+R.ver.length+' registros'}`,ver:R.ver});
  if(R.mod)return h+botones(s)+`<div class="su ir"><button type="button" data-ch="${acc.push({mod:R.mod})-1}">Abrir ${esc(R.mod.t)}</button></div>`;
  return h+botones(s)+irA(R)}
/* ---------- abrir un módulo con los registros de la respuesta ---------- */
const MODS={cobros:['cobros','Cobros'],resumen:['overview','Resumen'],reportes:['reportes','Reportes']};
const hay=d=>typeof go==='function'&&ok(MODS[d][0]);
const enMod=(d,l)=>d==='resumen'?l:l.filter(r=>r.enCobro);
function irA(R){if(!R.ids||!R.ids.length)return'';const b=['cobros','resumen','reportes'].filter(hay).map(d=>({t:'Abrir en '+MODS[d][1],n:enMod(d,R.ids).length,ir:d,R})).filter(x=>x.n);
  return b.length?`<div class="su ir">${b.map(x=>`<button type="button" data-ch="${acc.push(x)-1}">${esc(x.t)} (${x.n})</button>`).join('')}</div>`:''}
/* usa los filtros normales si dan exactamente los mismos registros; si no, fija la lista y lo indica en la barra */
function abreMod(d,R){const l=enMod(d,R.ids),ids=new Set(l.map(r=>r.id)),q=R.q||{},v=MODS[d][0],uno=x=>x&&x.length===1?x[0]:'',f=uno(q.fechas),mes=f&&f.mes&&!q.porv;
  const pone=o=>{Object.assign(S,{prov:'',area:'',anio:'',mes:'',mon:'',req:'',q:'',ids:null,idsT:''},o);$('#s-q').value=S.q};
  const est=d==='resumen'?'':q.fin==='por'?'finalizar':q.est==='parcial'?'Parcial':q.est==='cobrado'?'Cobrado':q.est==='abierto'||q.med==='saldo'&&q.op!=='contar'?'abiertos':'';
  const tab=d!=='resumen'?'':q.est==='cobrado'?'Cobrado':q.est==='abierto'||q.med==='saldo'&&q.op!=='contar'?'Pendiente':'';
  const D=q.dims||{},base={prov:uno(D.prov)||'',area:uno(D.area)||'',mon:uno(q.mon)||'',anio:mes?f.d.slice(0,4):'',mes:mes?f.d.slice(5,7):'',q:d==='resumen'?(q.texto||[]).join(' '):''};
  const igual=(e,t)=>{const x=rows.filter(r=>(d==='resumen'||r.enCobro)&&slice(r)&&(d!=='resumen'||busca(r)&&(!t||(r.estado==='Cobrado')===(t==='Cobrado')))&&(d==='resumen'||pasaEstado(r,e)));return x.length===ids.size&&x.every(r=>ids.has(r.id))};
  let e='',t='';pone(base);if(igual('',''));else if(igual(est,tab)){e=est;t=tab}else pone({ids,idsT:q.n&&q.op==='listar'?R.tit:R.chips.filter(c=>!/^(Resumen|Cantidad de|Registros$|Monto emitido$)/.test(c)).join(' · ')||l.length+' registros'});
  $('#s-req').value='';$('#c-est').value=e;ovTab=t;go(v);renderAll();scrollTo(0,0);abrir(false);toast(`${MODS[d][1]}: ${l.length} ${l.length===1?'registro':'registros'} de tu pregunta`)}
/* promociones, acuerdos, usuarios y Reporte BI: responde modulos.js */
function abreOtro(m){Object.assign(S,{prov:m.prov||'',area:'',anio:'',mes:'',mon:'',req:'',q:'',ids:null,idsT:''});$('#s-q').value='';$('#s-req').value='';if(m.v==='promociones')prTab=m.est==='Vencida'?'vencidas':m.est?'activas':'todas';go(m.v);renderAll();scrollTo(0,0);abrir(false)}
function otros(t,o,R=OTROS.responder(t,today())){if(!R)return false;prevH=ctx=null;anota(o||t,R);const y=pon('yo',esc(o||t));pon('re',pinta(R));gesto(R.vacio?'duda':'habla');baja(y);if(R.ir&&R.mod)abreOtro(R.mod);return true}
/* preguntas sobre cambios: pide el historial al servidor (el mismo de F6) solo cuando hace falta */
let prevH=null;
function historia(t){const sig=prevH&&/^(y|e|ahora) /.test(CHAT.nm(t).replace(/[¿?¡!]/g,'').trim())&&!CHAT.orden(t);if(!CAMBIOS.es(t)&&!sig){prevH=null;return false}
  const y=pon('yo',esc(t)),d=pon('re',puntos);baja(y);
  piensa(1);
  (async()=>{try{await cargaGlobal();if(!d.isConnected)return;
    const R=CAMBIOS.responder(t,rows,HG.lista,c=>c?nomU(c,HG.nombres):'',today(),sig?prevH:null);if(!HG.completo)R.avisos.push('El servidor no devolvió el historial completo: faltan los registros eliminados.');
    prevH=R.q;if(R.ids&&R.ids.length)ult=R;d.innerHTML=pinta(R)}catch(e){d.innerHTML='<p>No pude leer el historial. Intenta de nuevo.</p>';console.error(e)}finally{if(mv().classList.contains('piensa'))gesto('habla')}baja(y)})();
  return true}
/* orden escrita: "llévame a Cobros", con o sin pregunta */
function ordena(t){const o=typeof go==='function'&&CHAT.orden(t);if(!o)return false;pon('yo',esc(t));
  const R=o.resto?CHAT.responder(o.resto,rows,ctx,today()):ult;const aviso=h=>{baja(pon('re',h));return true};
  if(!R)return aviso('<p>Primero hazme una pregunta y te abro el módulo con esos registros.</p>');
  if(R.tipo!=='dato'&&R.tipo!=='hist'||!R.ids||!R.ids.length)return aviso(pinta(R));
  const d=o.dest||(hay('cobros')&&enMod('cobros',R.ids).length?'cobros':'resumen');if(!hay(d))return aviso(`<p>No tienes acceso a ${MODS[d][1]}.</p>`);
  if(!enMod(d,R.ids).length)return aviso(`<p>Esos registros todavía no están en ${MODS[d][1]}.</p>${irA(R)}`);
  ctx=R.ctx;ult=R;aviso(pinta(R));abreMod(d,R);return true}
/* al enviar: aparece la pregunta, Mavi "escribe" un momento y luego responde */
const mv=()=>pan.querySelector('.mavi');let gT=0;
const piensa=si=>{clearTimeout(gT);mv().classList.remove('habla','duda');mv().classList.toggle('piensa',!!si)};
/* al responder habla un momento; si no entendió, duda */
const gesto=g=>{piensa(0);mv().classList.add(g);gT=setTimeout(()=>mv().classList.remove(g),g==='duda'?2600:1700)};
let yaDijo=null,ocup=false;
function pregunta(txt,fn){if(ocup)return false;ocup=true;const y=pon('yo',esc(txt)),d=pon('re',puntos);piensa(1);baja(y);
  setTimeout(()=>{ocup=false;piensa(0);if(!y.isConnected)return;d.remove();yaDijo=y;try{fn()}finally{yaDijo=null}},CHAT_PAUSA);return true}
/* lo que no entendió se guarda en Chat_Pendientes para que el administrador le enseñe la palabra */
function anota(txt,R){if(ST&&Array.isArray(ST.catalogos.chat)&&(R.tipo==='nose'||R.tipo==='noesta'||(R.avisos||[]).some(a=>/^No encontré/.test(a))))rpc('chatNoEntendida',[token,txt]).catch(()=>{})}
const trad=t=>CHAT.traduce(t,ST&&ST.catalogos.chat);
function pon(cl,h){if(cl==='yo'&&yaDijo)return yaDijo;const d=document.createElement('div');d.className=cl;d.innerHTML=h;log.appendChild(d);return d}
function baja(d){log.scrollTop=Math.max(0,d.offsetTop-log.offsetTop-12)}
function responde(txt,R){const y=pon('yo',esc(txt));if(R){ctx=R.ctx;if(R.ids)ult=R;pon('re',pinta(R));gesto(R.tipo==='nose'||R.tipo==='noesta'?'duda':'habla')}baja(y)}
function limpia(){log.innerHTML='';acc=[];ctx=ult=prevH=null;OTROS.olvida();pon('re',saludo())}
function abrir(si){pan.hidden=!si;btn.hidden=si;btn.setAttribute('aria-expanded',si);if(si){if(!log.children.length)limpia();q.focus()}else btn.focus()}
btn.onclick=()=>abrir(true);$('#ch-x').onclick=()=>abrir(false);$('#ch-new').onclick=()=>{limpia();q.focus()};
pan.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();abrir(false)}});
$('#ch-f').onsubmit=e=>{e.preventDefault();const o=q.value.trim(),t=trad(o);if(!o||!pregunta(o,()=>{if(ordena(t)||historia(t)||otros(t,o))return;const R=CHAT.responder(t,rows,ctx,today());anota(o,R);responde(o,R)}))return;q.value=''};
log.addEventListener('click',e=>{const a=e.target.closest('[data-ab]');if(a)return openDlg(a.dataset.ab);
  const b=e.target.closest('[data-ch]');if(!b)return;const x=acc[+b.dataset.ch];
  if(x.mas){b.closest('.su').previousElementSibling.insertAdjacentHTML('beforeend',x.mas.slice(x.i,x.i+20).map(r=>x.f(r)).join(''));x.i+=20;if(x.i>=x.mas.length)b.closest('.su').remove();else b.textContent=`Ver más (${x.mas.length-x.i})`;return}
  if(x.hg){abrir(false);drawer(true);return drModo('all')}
  if(x.ir)return abreMod(x.ir,x.R);if(x.mod)return abreOtro(x.mod);
  pregunta(x.t,()=>{
    if(x.ej){const y=pon('yo','');pon('re',ayuda());return baja(y)}
    if(x.ver){const y=pon('yo','');pon('re',lista([...x.ver].sort((p,r)=>(r.fecha||'').localeCompare(p.fecha||'')),r=>ficha(r)));return baja(y)}
    if(x.otro)return otros(x.otro,x.t,OTROS.sigue(x.otro,x.de,today()));
    if(x.q&&historia(x.q))return;if(x.q&&x.t===x.q&&otros(x.q))return;
    responde(x.t,x.ctx?CHAT.seguir(x.ctx,rows,today()):CHAT.responder(x.q,rows,null,today()))})});
btn.insertAdjacentHTML('afterbegin',mavi());pan.insertAdjacentHTML('afterbegin',mavi());
/* visible solo con sesión iniciada; al salir se borra la conversación, porque puede entrar otra persona */
const lg=$('#login'),sesion=()=>{if(lg&&!lg.hidden){pan.hidden=btn.hidden=true;log.innerHTML='';acc=[];ctx=ult=prevH=null;S.ids=null;S.idsT=''}else if(pan.hidden)btn.hidden=false};
if(lg)new MutationObserver(sesion).observe(lg,{attributes:true,attributeFilter:['hidden']});sesion();
})();
