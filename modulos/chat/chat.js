/* Módulo Chat: ventana de preguntas. Solo dibuja; entender y calcular está en motor.js.
   Usa los registros que el usuario ya puede ver (rows): no consulta al servidor ni cambia datos. */
(function(){
const log=$('#ch-log'),pan=$('#ch-pan'),btn=$('#ch-btn'),q=$('#ch-q');let ctx=null,acc=[];
const EJ=['Cuánto nos falta cobrar','Qué proveedor debe más','Cuánto cobramos este mes','Los 5 pendientes más antiguos','Cobrado octubre vs noviembre','Cuántos pendientes hay por área'];
const CAMP=['Estados','Proveedores','Facturas','Sin factura','Por finalizar gestión','Áreas','Tipos','Responsables'];
const f2=s=>s?fdate(s):'Sin fecha',val=(c)=>c.k==='pct'?c.v.toFixed(1).replace(/\.0$/,'')+'%':fmt(c.v,c.m),moneda=m=>MONN[m]||({EUR:'Euros'})[m]||m;
const botones=l=>l.length?`<div class="su">${l.map(x=>`<button type="button" data-ch="${acc.push(x)-1}">${esc(x.t)}</button>`).join('')}</div>`:'';
const ejemplos=()=>botones(EJ.map(t=>({t,q:t})));
const ayuda=()=>`<p>Escribe con tus palabras: proveedor, área, tipo, responsable, mes, moneda o parte de la descripción. También el F0 o la NC / Factura.</p>${ejemplos()}`;
function ficha(r,abierta){const d=[['Tipo',r.concepto],['Área',[r.area,r.subarea].filter(Boolean).join(' / ')],['Registro',f2(r.fecha)],['Monto',fmt(r.monto,r.moneda)],['Cobrado',fmt(r.cobrado,r.moneda)],['Saldo',fmt(r.saldo,r.moneda)],['Estado',r.estado],['Forma de cobro',r.forma],['Responsable',r.resp],['F0',r.f0],['NC / Factura',r.factura],['Gestión',r.gestionFin==='SI'?'Finalizada':''],['Vence',r.venc?f2(r.venc):''],['Descripción',r.detalle]].filter(x=>x[1]);
  return`<details${abierta?' open':''}><summary><b>${esc(r.prov)}</b><span class="n">${esc(fmt(r.saldo>0?r.saldo:r.monto,r.moneda))}</span><small>${esc(f2(r.fecha))} · ${r.saldo>0?'saldo':'monto'} · ${esc(r.estado)}${r.detalle?' · '+esc(r.detalle):''}</small></summary><dl>${d.map(([a,b])=>`<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>${typeof openDlg==='function'&&r.enCobro&&ok('cobros')?`<button type="button" class="ab" data-ab="${esc(r.id)}">Abrir en Cobros</button>`:''}</details>`}
const pago=h=>`<details><summary><b>${esc(h.r.prov)}</b><span class="n">${esc(fmt(h.cob,h.r.moneda))}</span><small>${esc(f2(h.f))}${h.p.doc?' · '+esc(h.p.doc):''}${h.r.detalle?' · '+esc(h.r.detalle):''}</small></summary>${ficha(h.r,1).replace(/^<details open><summary>.*?<\/summary>/,'').replace(/<\/details>$/,'')}</details>`;
/* listas largas: de 10 en 10 */
function lista(l,f){if(!l.length)return'';const id=acc.push({mas:l,f,i:10})-1;return`<div>${l.slice(0,10).map(x=>f(x)).join('')}</div>${l.length>10?`<div class="su"><button type="button" data-ch="${id}">Ver más (${l.length-10})</button></div>`:''}`}
function tabla(t,R){const mx=Math.max(...t.filas.map(x=>x.v),0),pc=R.med==='pct',g=R.tit.split(' por ').pop();
  return`<table>${t.m?`<caption>${esc(moneda(t.m))}</caption>`:''}<thead><tr><th scope="col">${esc(g[0].toUpperCase()+g.slice(1))}</th><th scope="col" class="n">${R.med==='n'?'Registros':esc(R.tit.replace(/ por [^ ]+( de cobro)?$/,''))}</th></tr></thead><tbody>${t.filas.map(x=>`<tr><td>${esc(x.k)}<span class="ba" style="width:${mx?Math.max(0,x.v/mx*100).toFixed(1):0}%"></span></td><td class="n">${R.med==='n'?x.v:esc(val({v:x.v,m:t.m,k:pc?'pct':''}))}</td></tr>`).join('')}</tbody></table>`}
function pinta(R){
  if(R.tipo==='ayuda')return ayuda();
  if(R.tipo==='gracias')return'<p>De nada.</p>';
  if(R.tipo==='nose')return`<p>No entendí la pregunta${R.palabras.length?`: no encontré ${R.palabras.map(w=>'"'+esc(w)+'"').join(' ni ')} en los registros`:''}. Puedes preguntar por:</p>${botones([...CAMP,...EJ.slice(0,3)].map(t=>({t,q:t})))}`;
  if(R.tipo==='noesta')return`<p>No encontré ${R.palabras.map(w=>'"'+esc(w)+'"').join(' ni ')} en los registros que puedes ver. Puedes preguntar por:</p>${botones([...R.sug,...CAMP.map(t=>({t,q:t}))])}`;
  let h=R.avisos.map(a=>`<div class="av">${esc(a)}</div>`).join('');
  h+=`<div class="tit">${esc(R.tit)}</div>`;
  if(R.nota)h+=`<p>${esc(R.nota)}</p>`;
  if(R.cifras&&R.cifras.length)h+=`<div class="cif">${R.cifras.map(c=>`<b>${esc(val(c))}${c.de!=null?`<small>de ${esc(fmt(c.de,c.m))}</small>`:''}</b>`).join('')}</div>`;
  if(R.sub&&R.sub[0].length)h+=`<p>${R.sub[0].map(c=>esc(val(c))).join(' y ')} ${esc(R.sub[1])}</p>`;
  if(R.tres)h+=R.tres.map(m=>`<table><caption>${esc(moneda(m.m))}</caption><tbody>${[['Monto',m.monto],['Cobrado',m.cobrado],['Saldo por cobrar',m.saldo]].map(([a,b])=>`<tr><td>${a}</td><td class="n">${esc(fmt(b,m.m))}</td></tr>`).join('')}</tbody></table>`).join('');
  if(R.gana)h+=`<p>${R.gana.map(g=>`<b>${esc(g.k)}</b>${g.m||R.med==='n'?`, ${R.med==='n'?g.v+' registros':esc(val({v:g.v,m:g.m,k:R.med==='pct'?'pct':''}))}`:''}`).join('<br>')}</p>`;
  if(R.dif)h+=R.dif.map(d=>`<p>${d.d===0?'Son iguales':`${esc(d.b.k)} tiene ${esc(R.med==='n'?String(Math.abs(d.d)):fmt(Math.abs(d.d),d.m))} ${d.d>0?'más':'menos'} que ${esc(d.a.k)} (${d.d>0?'+':'-'}${Math.abs(d.d/d.a.v*100).toFixed(1)}%)`}.</p>`).join('');
  if(R.tablas)h+=R.tablas.map(t=>tabla(t,R)).join('');
  if(R.lista)h+=lista(R.lista,x=>ficha(x,R.ficha));if(R.pagos)h+=lista(R.pagos,pago);
  if(R.chips.length)h+=`<div class="ent">Entendí: ${R.chips.map(esc).join(' · ')}</div>`;
  const s=[...R.sug];if(R.ver&&R.ver.length)s.unshift({t:`Ver ${R.ver.length===1?'el registro':'los '+R.ver.length+' registros'}`,ver:R.ver});
  return h+botones(s)}
function pon(cl,h){const d=document.createElement('div');d.className=cl;d.innerHTML=h;log.appendChild(d);return d}
function baja(d){log.scrollTop=Math.max(0,d.offsetTop-log.offsetTop-12)}
function responde(txt,R){const y=pon('yo',esc(txt));if(R){ctx=R.ctx;pon('re',pinta(R))}baja(y)}
function limpia(){log.innerHTML='';acc=[];ctx=null;pon('re',ayuda())}
function abrir(si){pan.hidden=!si;btn.hidden=si;btn.setAttribute('aria-expanded',si);if(si){if(!log.children.length)limpia();q.focus()}else btn.focus()}
btn.onclick=()=>abrir(true);$('#ch-x').onclick=()=>abrir(false);$('#ch-new').onclick=()=>{limpia();q.focus()};
pan.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();abrir(false)}});
$('#ch-f').onsubmit=e=>{e.preventDefault();const t=q.value.trim();if(!t)return;q.value='';responde(t,CHAT.responder(t,rows,ctx,today()))};
log.addEventListener('click',e=>{const a=e.target.closest('[data-ab]');if(a)return openDlg(a.dataset.ab);
  const b=e.target.closest('[data-ch]');if(!b)return;const x=acc[+b.dataset.ch];
  if(x.mas){b.closest('.su').previousElementSibling.insertAdjacentHTML('beforeend',x.mas.slice(x.i,x.i+20).map(r=>x.f(r)).join(''));x.i+=20;if(x.i>=x.mas.length)b.closest('.su').remove();else b.textContent=`Ver más (${x.mas.length-x.i})`;return}
  if(x.ver){const y=pon('yo',esc(x.t));pon('re',lista([...x.ver].sort((p,r)=>(r.fecha||'').localeCompare(p.fecha||'')),r=>ficha(r)));return baja(y)}
  responde(x.t,x.ctx?CHAT.seguir(x.ctx,rows,today()):CHAT.responder(x.q,rows,null,today()))});
/* visible solo con sesión iniciada; al salir se borra la conversación, porque puede entrar otra persona */
const lg=$('#login'),sesion=()=>{if(lg&&!lg.hidden){pan.hidden=btn.hidden=true;log.innerHTML='';acc=[];ctx=null}else if(pan.hidden)btn.hidden=false};
if(lg)new MutationObserver(sesion).observe(lg,{attributes:true,attributeFilter:['hidden']});sesion();
})();
