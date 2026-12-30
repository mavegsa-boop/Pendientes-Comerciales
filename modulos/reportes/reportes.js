/* Módulo Reportes: tabla dinámica de Cobros (estilo Odoo) y descarga en XLSX.
   Para agregar un campo nuevo: una línea en DIM (filas y columnas) o en VAL (medidas). */
(function(){
/* Dimensión: k(reporte,pago) = clave que agrupa y ordena; t(clave) = texto que se muestra */
const mesT=k=>/^\d/.test(k)?MES[+k.slice(5,7)-1]+' '+k.slice(0,4):k;
const tx=f=>({k:r=>String(r[f]||'(Sin dato)')});
const dias=r=>Math.floor((Date.parse(today())-Date.parse(r.fecha))/864e5);
/* monedas: siempre en columnas separadas, nunca se suman entre sí */
const ord=()=>[...new Set([...monList(),...rows.map(r=>r.moneda)])];
const DIM={
  prov:{n:'Proveedor',...tx('prov')},tipo:{n:'Tipo de pendiente',...tx('concepto')},est:{n:'Estado',k:r=>({Pendiente:1,Parcial:2,Cobrado:3})[r.estado]+r.estado,t:k=>k.slice(1)},
  mreg:{n:'Mes de registro',k:r=>(r.fecha||'').slice(0,7)||'(Sin dato)',t:mesT,cr:1},mpag:{n:'Mes de pago',k:(r,p)=>p?(p.fecha||'').slice(0,7)||'(Sin dato)':'Sin pago',t:mesT,cr:1},
  ant:{n:'Antigüedad',k:r=>r.estado==='Cobrado'?'4Ya cobrado':dias(r)<=30?'10 a 30 días':dias(r)<=60?'231 a 60 días':'361 días o más',t:k=>k.slice(1),cr:1},
  area:{n:'Área',...tx('area')},sub:{n:'Subárea',...tx('subarea')},forma:{n:'Forma de cobro',...tx('forma')},resp:{n:'Responsable',...tx('resp')},
  clase:{n:'Clase',...tx('clase')},gf:{n:'Gestión finalizada',k:r=>r.gestionFin==='SI'?'Sí':'No'},det:{n:'Descripción',...tx('detalle')},f0:{n:'F0',...tx('f0')},
  doc:{n:'NC / Factura',k:(r,p)=>(p&&p.doc)||r.factura||'(Sin dato)'}
};
/* Valores: cada reporte cuenta una sola vez por celda aunque tenga varios pagos */
const suma=(fs,c,f)=>{const v=new Set;let s=0;for(const x of fs)if(x.r.moneda===c&&!v.has(x.r)){v.add(x.r);s+=x.r[f]}return r2(s)};
const cobr=(fs,c)=>r2(fs.reduce((s,x)=>s+(x.p&&x.r.moneda===c?+x.p.monto||0:0),0));
const VAL={
  monto:{n:'Monto',m:1,f:(fs,c)=>suma(fs,c,'monto')},cob:{n:'Cobrado',m:1,f:cobr},sal:{n:'Saldo',m:1,f:(fs,c)=>suma(fs,c,'saldo')},
  pct:{n:'% cobrado',m:1,pc:1,f:(fs,c)=>{const t=suma(fs,c,'monto');return t?cobr(fs,c)/t:0}},cant:{n:'N° de reportes',f:fs=>new Set(fs.map(x=>x.r)).size}
};
/* Estado del pivot. filas/cols = campos por nivel; af/ac = grupos abiertos ('' es el Total) */
let P={vals:['sal'],filas:['prov'],cols:['area'],af:[''],ac:[''],ord:null,ex:{},w:{}};
const EJE={f:['filas','af'],c:['cols','ac']},SEP='\u0001';
const txt=(d,k)=>DIM[d].t?DIM[d].t(k):k,nivel=id=>id.split(SEP).length-1;
const todos=()=>rows.filter(r=>r.enCobro&&slice(r)&&delChat(r)&&pasaEstado(r,$('#c-est').value)).flatMap(r=>r.pagos.length?r.pagos.map(p=>({r,p})):[{r,p:null}]);
/* P.ex = valores quitados por campo: {est:['3Cobrado']}. No entran en totales ni en el Excel */
const quitado=x=>Object.keys(P.ex).some(d=>P.ex[d].includes(DIM[d].k(x.r,x.p)));
const hechos=()=>todos().filter(x=>!quitado(x));
const cmp=(a,b)=>a.localeCompare(b,'es',{numeric:true});
function agrupa(fs,d){const m=new Map;for(const x of fs){const k=DIM[d].k(x.r,x.p);m.has(k)?m.get(k).push(x):m.set(k,[x])}return m}
/* árbol de grupos de un eje; todos=true recorre también los cerrados */
function arbol(e,fs,todos){const ds=P[EJE[e][0]],ab=new Set(P[EJE[e][1]]);
  const nodo=(id,t,xs,n)=>{const x={id,t,n,fs:xs,on:n<ds.length&&(todos||ab.has(id)),h:[]};
    if(x.on)x.h=[...agrupa(xs,ds[n])].sort((a,b)=>cmp(a[0],b[0])).map(([k,ys])=>nodo(id+SEP+k,txt(ds[n],k),ys,n+1));return x};
  return nodo('','Total',fs,0)}
/* calcula la tabla completa; la usan la pantalla y el XLSX */
function calcula(){
  const fs=hechos(),C=arbol('c',fs),F=arbol('f',fs),hojas=[],cab=[];
  const de=(nd,tot)=>{const a=hojas.length,s=new Set(nd.fs),cu=ord().filter(m=>nd.fs.some(x=>x.r.moneda===m));
    for(const v of P.vals)for(const m of VAL[v].m?cu:[''])hojas.push({v,m,tot,nd,s,id:nd.id+SEP+v+m});return hojas.length-a};
  const prof=nd=>nd.on?1+Math.max(...nd.h.map(prof)):0,D=C.h.length?prof(C)+1:1;for(let i=0;i<D;i++)cab.push([]);
  const pon=(nd,f)=>{const c={nd,c:hojas.length,rs:nd.h.length?1:D-f};cab[f].push(c);c.n=nd.h.length?nd.h.reduce((s,h)=>s+pon(h,f+1),0):de(nd,!f);return c.n};
  const sinC=P.tc===0&&C.h.length,sinF=P.tf===0&&F.h.length;if(sinC)C.t='Columnas';if(sinF)F.t='Filas';
  const colT=()=>{if(C.h.length&&!sinC){const c={nd:null,c:hojas.length,rs:D};cab[0].push(c);c.n=de(C,true)}};
  if(P.pc)colT();pon(C,0);if(!P.pc)colT();
  const vals=xs=>hojas.map(h=>{const y=xs.filter(x=>h.s.has(x)&&(!h.m||x.r.moneda===h.m));return y.length?VAL[h.v].f(y,h.m):null});
  const oi=P.ord?hojas.findIndex(h=>h.id===P.ord.id):-1,sg=P.ord&&P.ord.asc?1:-1;
  const llena=nd=>{nd.vals=vals(nd.fs);nd.h.forEach(llena);if(oi>=0)nd.h.sort((a,b)=>(a.vals[oi]===null)-(b.vals[oi]===null)||sg*(a.vals[oi]-b.vals[oi]))};llena(F);
  return{fs,hojas,cab,F,C,sinF,abajo:!!P.pf&&F.h.length>0}}
const titV=h=>VAL[h.v].n+(h.m?' '+(sym[h.m]||h.m):'');
const fmtV=(h,v)=>v===null?'':v===0?'–':VAL[h.v].pc?(v*100).toLocaleString('es-PE',{maximumFractionDigits:1})+'%':VAL[h.v].m?fmtN(v):v.toLocaleString('es-PE');
const libres=()=>Object.keys(DIM).filter(d=>!P.filas.includes(d)&&!P.cols.includes(d));
const bot=(e,nd)=>{const k=nd.n?nd.id.split(SEP).pop():'';return`<span class="gh"><button type="button" class="tg${nd.on?' on':''}" data-e="${e}" data-id="${esc(nd.id)}" aria-expanded="${nd.on}" title="${esc(nd.t)}"><i></i><span>${esc(nd.t)}</span></button>${nd.n?`<button type="button" class="qx" data-qd="${P[EJE[e][0]][nd.n-1]}" data-qk="${esc(k)}" title="Quitar ${esc(nd.t)}" aria-label="Quitar ${esc(nd.t)}">×</button>`:e==='f'&&nd.h.length&&P.tf!==0?mueveT('f')+equisT('f'):''}</span>`};
/* Totales: P.tf = fila Total, P.tc = columna Total (0 = quitada) */
const TOT={f:['tf','Fila Total'],c:['tc','Columna Total']},equisT=e=>`<button type="button" class="qx" data-qt="${e}" title="Quitar la ${TOT[e][1].toLowerCase()}" aria-label="Quitar la ${TOT[e][1].toLowerCase()}">×</button>`;
/* posición: P.pf = 1 fila Total abajo; P.pc = 1 columna Total a la izquierda */
const POS={f:['pf','Mover abajo','Mover arriba','↓','↑'],c:['pc','Mover a la izquierda','Mover a la derecha','←','→']};
const mueveT=e=>{const p=POS[e],i=P[p[0]]?1:0;return`<button type="button" class="qx mv" data-mt="${e}" title="${p[1+i]}" aria-label="${p[1+i]} el total">${p[3+i]}</button>`};
function mueve(e){P[POS[e][0]]=P[POS[e][0]]?0:1;rep()}
function ponTotal(e,on){P[TOT[e][0]]=on?1:0;rep()}
let T;
const M=$('#rp-menu'),cierraMenu=()=>{M.hidden=true;M.de=null};
function tabla(){
  T=calcula();etiquetas();const nod=[],{hojas,cab,F}=T;
  if(!P.vals.length||!T.fs.length){$('#pv').innerHTML=`<div class="empty">${P.vals.length?'No queda nada por mostrar con estos filtros.':'Elige al menos una medida en el botón Medidas.'}</div>`;return}
  const sf=T.sinF?1:0,fila=nd=>{const i=nod.push(nd)-1;const hijos=()=>nd.h.map(fila).join('');if(sf&&!nd.n)return hijos();const yo=`<tr class="${nd.n?'l'+(nd.n-1):T.abajo?'tot ab':'tot'}"><td class="name" style="padding-left:${8+(nd.n-sf)*20}px">${bot('f',nd)}</td>${nd.vals.map((v,j)=>`<td class="num${hojas[j].tot?' tc':''}" data-c="${i},${j}">${fmtV(hojas[j],v)}</td>`).join('')}</tr>`;return!nd.n&&T.abajo?hijos()+yo:yo+hijos()};
  $('#pv').innerHTML=`<table><thead>${cab.map((l,i)=>`<tr>${i?'':`<th class="name" rowspan="${cab.length+1}">${sf?bot('f',F):''}${asa(-1)}</th>`}${l.map(c=>`<th${c.nd?'':' class="gt"'} colspan="${c.n}" rowspan="${c.rs}">${c.nd?bot('c',c.nd):'<span class="gh">Total'+mueveT('c')+equisT('c')+'</span>'}</th>`).join('')}</tr>`).join('')}<tr>${hojas.map((h,j)=>`<th class="num m"><button type="button" data-s="${j}" title="Ordenar">${titV(h)}${P.ord&&P.ord.id===h.id?(P.ord.asc?' ▲':' ▼'):''}</button>${asa(j)}</th>`).join('')}</tr></thead><tbody>${fila(F)}</tbody></table>`;
  T.nod=nod;anchos()}

/* ---- ancho de columnas: arrastrar el borde; doble clic vuelve al automático. P.w = {id de columna: px} ---- */
const asa=j=>`<span class="rpz" data-r="${j}" role="separator" aria-orientation="vertical" tabindex="0" aria-label="Cambiar el ancho de la columna" title="Arrastra para cambiar el ancho. Doble clic: ancho automático"></span>`;
const idCol=j=>j<0?'nombre':T.hojas[j].id,MINW=56;
function anchos(){const t=$('#pv table');if(!t||!t.offsetWidth)return;
  const l=[$('#pv th.name'),...t.querySelectorAll('thead tr:last-child th.m')].map((c,i)=>P.w[idCol(i-1)]||Math.ceil(c.getBoundingClientRect().width)+1);
  t.insertAdjacentHTML('afterbegin','<colgroup>'+l.map(w=>`<col style="width:${w}px">`).join('')+'</colgroup>');t.style.width=l.reduce((a,b)=>a+b,0)+'px';t.classList.add('fx')}
function ponAncho(j,w){const t=$('#pv table'),c=t.querySelectorAll('col')[j+1],a=parseFloat(c.style.width);w=Math.round(Math.max(MINW,Math.min(w,900)));c.style.width=w+'px';t.style.width=parseFloat(t.style.width)+w-a+'px';P.w[idCol(j)]=w}
const anchoDe=j=>parseFloat($('#pv table').querySelectorAll('col')[j+1].style.width);
$('#pv').addEventListener('pointerdown',e=>{const h=e.target.closest('.rpz');if(!h||e.button)return;e.preventDefault();cierraMenu();
  const j=+h.dataset.r,x0=e.clientX,w0=anchoDe(j);h.setPointerCapture(e.pointerId);h.classList.add('on');document.body.classList.add('arr');
  const mv=v=>{if(v.clientX!==x0)ponAncho(j,w0+v.clientX-x0)},fin=()=>{h.removeEventListener('pointermove',mv);h.classList.remove('on');document.body.classList.remove('arr');guarda()};
  h.addEventListener('pointermove',mv);h.addEventListener('lostpointercapture',fin,{once:true})});
$('#pv').addEventListener('dblclick',e=>{const h=e.target.closest('.rpz');if(h){delete P.w[idCol(+h.dataset.r)];rep()}});
$('#pv').addEventListener('keydown',e=>{const h=e.target.closest('.rpz');if(!h||!/^Arrow(Left|Right)$/.test(e.key))return;e.preventDefault();const j=+h.dataset.r;ponAncho(j,anchoDe(j)+(e.key==='ArrowRight'?16:-16));guarda()});
/* si la tabla se dibujó con la sección oculta, o antes de cargar la letra, mide al mostrarse */
new ResizeObserver(()=>{const t=$('#pv table');if(t&&t.offsetWidth&&!t.classList.contains('fx'))anchos()}).observe($('#v-reportes'));
document.fonts&&document.fonts.ready.then(()=>{if(ST&&!$('#v-reportes').hidden)tabla()});
const guarda=()=>{try{localStorage.setItem('rb-pivot',JSON.stringify(P))}catch(x){}};
/* la vista Gráfica usa los mismos registros y filtros que la tabla */
/* la gráfica dibuja este mismo armado (P): lo que se cambia en una vista se ve en la otra */
const REP=window.REP={hechos,DIM,VAL,SEP,ord,calcula,tabla,alCambiar:null,get P(){return P},
  campo(e,d){const[ds,ab]=EJE[e],[od,oa]=EJE[e==='f'?'c':'f'];P[ds]=d?[d]:[];P[ab]=d?['']:[];if(d&&P[od].includes(d)){P[od]=[];P[oa]=[]}P.ord=null;rep()},
  medida(de,a){P.vals=Object.keys(VAL).filter(v=>v===a||v!==de&&P.vals.includes(v));P.ord=null;rep()}};
function rep(){tabla();guarda();if(REP.alCambiar)REP.alCambiar()}

/* ---- quitar valores: equis en cada grupo, lista con casillas y etiquetas para devolverlos ---- */
const valores=d=>[...new Set([...agrupa(todos(),d).keys(),...(P.ex[d]||[])])].sort(cmp);
function fijaEx(d,l){if(l.length)P.ex[d]=l;else delete P.ex[d];rep()}
function resumen(d){const x=P.ex[d],v=valores(d),q=v.filter(k=>!x.includes(k)),t=l=>l.map(k=>txt(d,k)).join(', ');
  return DIM[d].n+': '+(!q.length?'ninguno':x.length<=2&&x.length<=q.length?'sin '+t(x):q.length<=2?'solo '+t(q):q.length+' de '+v.length)}
function etiquetas(){const l=Object.keys(P.ex);$('#rp-fx').hidden=!l.length;$('#rp-fil').classList.toggle('on',!!l.length);
  const ts=Object.keys(TOT).filter(e=>P[TOT[e][0]]===0);$('#rp-fx').hidden=!l.length&&!ts.length;
  $('#rp-fx').innerHTML=ts.map(e=>`<span class="chip"><button type="button" data-ft="${e}">Sin ${TOT[e][1].toLowerCase()}</button><button type="button" data-ft="${e}" title="Devolver" aria-label="Devolver la ${TOT[e][1].toLowerCase()}">×</button></span>`).join('')+l.map(d=>`<span class="chip"><button type="button" data-fd="${d}" title="Cambiar">${esc(resumen(d))}</button><button type="button" data-fx="${d}" title="Mostrar todo" aria-label="Quitar el filtro de ${esc(DIM[d].n)}">×</button></span>`).join('')}
function listaCampos(b){const us=[...P.cols,...P.filas],o=[...us,...Object.keys(DIM).filter(d=>!us.includes(d))];
  menu(b,'<p>¿Qué quieres filtrar?</p>'+o.map(d=>`<button type="button" data-fd="${d}">${esc(DIM[d].n)}${P.ex[d]?`<small>${P.ex[d].length} fuera</small>`:''}</button>`).join(''),'fil')}
function listaValores(b,d){M.hidden=true;const x=P.ex[d]||[];
  menu(b,`<div class="top"><div class="acc"><b>${esc(DIM[d].n)}</b><button type="button" data-fa="1">Todos</button><button type="button" data-fa="0">Ninguno</button></div>${valores(d).length>8?'<input type="search" id="rp-fq" placeholder="Buscar" aria-label="Buscar valor">':''}</div>`+
    valores(d).map(k=>`<div class="op"><label title="${esc(txt(d,k))}"><input type="checkbox" data-fk="${esc(k)}"${x.includes(k)?'':' checked'}><span>${esc(txt(d,k))}</span></label><button type="button" data-fs="${esc(k)}">Solo este</button></div>`).join(''),'fv'+d,1);M.fd=d}
const marca=()=>{const x=P.ex[M.fd]||[];M.querySelectorAll('[data-fk]').forEach(c=>c.checked=!x.includes(c.dataset.fk))};
$('#rp-fil').onclick=e=>listaCampos(e.currentTarget);
$('#rp-fx').addEventListener('click',e=>{const tt=e.target.closest('[data-ft]');if(tt){cierraMenu();return ponTotal(tt.dataset.ft,1)}const x=e.target.closest('[data-fx]');if(x){cierraMenu();return fijaEx(x.dataset.fx,[])}const f=e.target.closest('[data-fd]');if(f)listaValores(f,f.dataset.fd)});


/* ---- más y menos: abrir pide el campo, cerrar lo quita ---- */
function menu(b,html,tag,w){if(!M.hidden&&M.de===tag)return cierraMenu();const r=b.getBoundingClientRect();M.innerHTML=html;M.classList.toggle('w',!!w);M.hidden=false;M.scrollTop=0;M.de=tag;
  M.style.left=Math.max(8,Math.min(r.left,innerWidth-M.offsetWidth-8))+'px';M.style.top=Math.max(8,Math.min(r.bottom+4,innerHeight-M.offsetHeight-8))+'px';M.querySelector('button,input')?.focus({preventScroll:true})}
function eligeCampo(b,t,tag,fn){const l=libres();if(!l.length)return toast('Ya usaste todos los campos');menu(b,`<p>${esc(t)}</p>`+l.map(d=>`<button type="button" data-d="${d}">${esc(DIM[d].n)}</button>`).join(''),tag);M.fn=fn}
function alterna(b){const e=b.dataset.e,id=b.dataset.id,[ds,ab]=EJE[e];
  if(P[ab].includes(id)&&P[ds].length>nivel(id)){ /* menos: cierra el grupo y quita los campos que ya nadie usa */
    P[ab]=P[ab].filter(x=>x!==id&&!x.startsWith(id+SEP));P[ds]=P[ds].slice(0,Math.max(0,...P[ab].map(x=>nivel(x)+1)));cierraMenu();return rep()}
  if(P[ds].length>nivel(id)){P[ab].push(id);cierraMenu();return rep()}
  eligeCampo(b,(e==='f'?'Agregar en filas':'Agregar en columnas')+(id?' dentro de '+b.textContent:''),e+id,d=>{P[ds].push(d);P[ab].push(id);rep()})}
function abreTodo(e){const[ds,ab]=EJE[e],s=[];const v=nd=>{if(nd.n<P[ds].length){s.push(nd.id);nd.h.forEach(v)}};v(arbol(e,hechos(),true));const cambia=s.some(x=>!P[ab].includes(x));P[ab]=s;return cambia}
$('#rp-exp').onclick=e=>{const a=abreTodo('f'),b=abreTodo('c');if(a||b){cierraMenu();return rep()}
  eligeCampo(e.currentTarget,'Expandir todas las filas por','exp',d=>{P.filas.push(d);abreTodo('f');rep()})};
$('#rp-flip').onclick=()=>{[P.filas,P.cols,P.af,P.ac,P.tf,P.tc]=[P.cols,P.filas,P.ac,P.af,P.tc,P.tf];P.ord=null;cierraMenu();rep()};
$('#rp-med').onclick=e=>menu(e.currentTarget,Object.keys(VAL).map(v=>`<label><input type="checkbox" data-v="${v}"${P.vals.includes(v)?' checked':''}>${VAL[v].n}</label>`).join('')+'<p style="border-top:1px solid var(--line);margin-top:6px;padding-top:8px">Totales</p>'+Object.keys(TOT).map(e=>`<div class="op"><label><input type="checkbox" data-to="${e}"${P[TOT[e][0]]!==0?' checked':''}><span>${TOT[e][1]}</span></label><button type="button" data-mm="${e}">${POS[e][P[POS[e][0]]?2:1]}</button></div>`).join(''),'med',1);
M.addEventListener('click',e=>{const t=e.target,f=t.closest('[data-fd]'),s=t.closest('[data-fs]'),a=t.closest('[data-fa]');
  const mm=t.closest('[data-mm]');if(mm){const e=mm.dataset.mm;mueve(e);mm.textContent=POS[e][P[POS[e][0]]?2:1];return}
  if(f)return listaValores($('#rp-fil'),f.dataset.fd);
  if(s){fijaEx(M.fd,valores(M.fd).filter(k=>k!==s.dataset.fs));return marca()}
  if(a){fijaEx(M.fd,a.dataset.fa==='1'?[]:valores(M.fd));return marca()}
  const b=e.target.closest('[data-d]');if(b){const f=M.fn;cierraMenu();f(b.dataset.d)}});
M.addEventListener('input',e=>{if(e.target.id!=='rp-fq')return;const q=norm(e.target.value);M.querySelectorAll('.op').forEach(o=>o.hidden=!norm(o.textContent).includes(q))});
M.addEventListener('change',e=>{const to=e.target.dataset.to;if(to)return ponTotal(to,e.target.checked);const k=e.target.dataset.fk;if(k!==undefined){const x=(P.ex[M.fd]||[]).filter(y=>y!==k);if(!e.target.checked)x.push(k);return fijaEx(M.fd,x)}const v=e.target.dataset.v;if(!v)return;P.vals=Object.keys(VAL).filter(k=>k===v?e.target.checked:P.vals.includes(k));P.ord=null;rep()});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#rp-menu,.tg,.rp-bar,#rp-fx'))cierraMenu()});
addEventListener('keydown',e=>{if(e.key==='Escape')cierraMenu()});$('#pv').addEventListener('scroll',cierraMenu);

$('#pv').addEventListener('click',e=>{
  const q=e.target.closest('.qx');if(q&&q.dataset.mt){cierraMenu();return mueve(q.dataset.mt)}if(q&&q.dataset.qt){cierraMenu();ponTotal(q.dataset.qt,0);return toast('Quitada. Puedes devolverla arriba de la tabla o en Medidas')}if(q){const d=q.dataset.qd;cierraMenu();fijaEx(d,[...(P.ex[d]||[]),q.dataset.qk]);return toast('Quitado: '+txt(d,q.dataset.qk)+'. Puedes devolverlo arriba de la tabla')}
  const g=e.target.closest('.tg');if(g)return alterna(g);
  const s=e.target.closest('[data-s]');if(s){const id=T.hojas[s.dataset.s].id;P.ord=P.ord&&P.ord.id===id?(P.ord.asc?null:{id,asc:1}):{id};return rep()}
  const c=e.target.closest('[data-c]');if(c&&c.textContent){const[i,j]=c.dataset.c.split(',');detalle(T.nod[i],T.hojas[j])}});
const ruta0=(id,ds)=>id.split(SEP).slice(1).map((k,i)=>txt(ds[i],k)).join(' / ');
function detalle(x,h){
  const fs=x.fs.filter(y=>h.s.has(y)&&(!h.m||y.r.moneda===h.m)),l=[...new Set(fs.map(y=>y.r))];
  $('#rp-det-t').textContent=[ruta0(x.id,P.filas)||'Total',ruta0(h.nd.id,P.cols),titV(h)+': '+fmtV(h,VAL[h.v].f(fs,h.m)).replace('–','0')].filter(Boolean).join(' · ');
  $('#rp-det-b').innerHTML=`<table><thead><tr><th>Proveedor</th><th>Fecha</th><th>Tipo</th><th>Descripción</th><th>MN</th><th class="num">Monto</th><th class="num">Cobrado</th><th class="num">Saldo</th><th>Estado</th></tr></thead><tbody>${l.map(r=>`<tr data-k="reporte:${esc(r.id)}"><td class="rp-cut">${esc(r.prov)}</td><td>${fdate(r.fecha)}</td><td class="rp-cut">${esc(r.concepto)}</td><td class="grow" title="${esc(r.detalle)}">${esc(r.detalle)}</td><td>${esc(sym[r.moneda]||r.moneda)}</td><td class="num">${fmtN(r.monto)}</td><td class="num">${fmtN(cobr(fs.filter(y=>y.r===r),r.moneda))}</td><td class="num">${fmtN(r.saldo)}</td><td><span class="pill p-${r.estado}">${r.estado}</span></td></tr>`).join('')}</tbody></table>`;
  $('#rp-det').showModal()}
$('#rp-det-x').onclick=()=>$('#rp-det').close();

/* ---- exportar XLSX: hoja Reporte (lo que se ve) + hoja Detalle ---- */
const LIB='vendor/exceljs-4.4.0.min.js'; /* se descarga solo al exportar */
const lib=()=>window.ExcelJS?Promise.resolve():new Promise((ok,ko)=>{const s=document.createElement('script');s.src=LIB;s.onload=ok;s.onerror=()=>ko(new Error('lib'));document.head.append(s)});
const filtrosTxt=()=>[S.prov&&'Proveedor: '+S.prov,S.anio&&'Año: '+S.anio,S.mes&&'Mes: '+MESL[S.mes-1],S.mon&&'Moneda: '+(MONN[S.mon]||S.mon),$('#c-est').value&&'Estado: '+$('#c-est').selectedOptions[0].textContent,...Object.keys(P.ex).map(resumen)].filter(Boolean).join(' | ')||'Sin filtros';
async function libro(){
  await lib();const T=calcula(),wb=new ExcelJS.Workbook(),n=T.hojas.length+1,cab=T.cab,h0=4,hn=h0+cab.length;
  const ws=wb.addWorksheet('Reporte',{views:[{state:'frozen',xSplit:1,ySplit:hn,showGridLines:false}]});ws.properties.outlineProperties={summaryBelow:false,summaryRight:false};
  const gris={type:'pattern',pattern:'solid',fgColor:{argb:'FFF0F0F0'}},b={style:'thin',color:{argb:'FFD9D9D9'}};
  ws.getCell(1,1).value='Reporte de cobros';ws.getCell(1,1).font={bold:true,size:14};
  ws.getCell(2,1).value='Generado el '+fdate(today())+' | '+filtrosTxt();ws.getCell(2,1).font={color:{argb:'FF666666'}};
  cab.forEach((l,i)=>{for(const x of l){const a=ws.getCell(h0+i,x.c+2);a.value=x.nd&&(i||x.nd.h.length)?x.nd.t:'Total';if(x.n>1||x.rs>1)ws.mergeCells(h0+i,x.c+2,h0+i+x.rs-1,x.c+1+x.n);a.alignment={horizontal:'center',vertical:'middle'}}});
  ws.getCell(hn,1).value=P.filas.map(d=>DIM[d].n).join(' / ')||'Total';T.hojas.forEach((h,j)=>{ws.getCell(hn,j+2).value=titV(h);ws.getCell(hn,j+2).alignment={horizontal:'right'}});
  for(let i=h0;i<=hn;i++)for(let c=1;c<=n;c++){const x=ws.getCell(i,c);x.font={bold:true};x.fill=gris;x.border={bottom:b,right:b}}
  let f=hn;const pon=(x,lv)=>{const w=ws.getRow(++f);w.getCell(1).value=x.t;w.getCell(1).alignment={indent:lv<0?0:lv};
    x.vals.forEach((v,j)=>{const c=w.getCell(j+2),q=VAL[T.hojas[j].v];if(v!==null)c.value=v;c.numFmt=q.pc?'0.0%':q.m?'#,##0.00':'#,##0'});
    if(lv<1)w.font={bold:true};for(let c=1;c<=n;c++){w.getCell(c).border={bottom:b};if(lv<0)w.getCell(c).fill=gris}
    if(lv>0){w.outlineLevel=Math.min(lv,7)}
    for(const y of x.h)pon(y,lv+1)};
  T.sinF?T.F.h.forEach(y=>pon(y,0)):T.abajo?(T.F.h.forEach(y=>pon(y,0)),pon({...T.F,h:[]},-1)):pon(T.F,-1);
  const px=(id,d)=>P.w[id]?Math.max(8,Math.round(P.w[id]/7)):d;ws.getColumn(1).width=px('nombre',48);for(let c=2;c<=n;c++)ws.getColumn(c).width=Math.max(12,px(T.hojas[c-2].id,16));
  const w2=wb.addWorksheet('Detalle',{views:[{state:'frozen',ySplit:1}]}),fe=s=>s?new Date(String(s).slice(0,10)+'T00:00:00Z'):null;
  const C=[['Proveedor',34,r=>r.prov],['Fecha de registro',16,r=>fe(r.fecha)],['Tipo de pendiente',24,r=>r.concepto],['Descripción',60,r=>r.detalle],['Área',14,r=>r.area],['Subárea',14,r=>r.subarea],['Forma de cobro',16,r=>r.forma],['Responsable',18,r=>r.resp],['F0',12,r=>r.f0],['NC / Factura',26,r=>docsDe(r).join(', ')],['Último pago',14,r=>fe(r.pagos.map(p=>p.fecha).sort().pop())],['Moneda',10,r=>r.moneda],['Monto',14,r=>r.monto],['Cobrado',14,r=>r.cobrado],['Saldo',14,r=>r.saldo],['Estado',12,r=>r.estado]];
  w2.columns=C.map(c=>({header:c[0],width:c[1]}));for(const r of new Set(T.fs.map(x=>x.r)))w2.addRow(C.map(c=>{const v=c[2](r);return v===''||v===undefined?null:v}));
  w2.getRow(1).font={bold:true};w2.getRow(1).eachCell(c=>{c.fill=gris});for(const c of[2,11])w2.getColumn(c).numFmt='dd/mm/yyyy';for(const c of[13,14,15])w2.getColumn(c).numFmt='#,##0.00';
  w2.autoFilter={from:{row:1,column:1},to:{row:1,column:C.length}};
  return wb.xlsx.writeBuffer()}
$('#rp-xls').onclick=async e=>{const b=e.currentTarget;if(!P.vals.length)return toast('Elige al menos una medida');b.disabled=true;toast('Generando el Excel…');
  try{const u=URL.createObjectURL(new Blob([await libro()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})),a=document.createElement('a');
    a.href=u;a.download='Reporte de cobros '+today()+'.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(u),5000);toast('Reporte descargado')}
  catch(x){console.error(x);toast('No se pudo generar el Excel. Inténtalo otra vez.')}
  finally{b.disabled=false}};
/* recuerda el último armado de cada persona en su navegador */
try{const g=JSON.parse(localStorage.getItem('rb-pivot')||'null');
  if(g&&[...g.filas,...g.cols].every(d=>DIM[d])&&g.vals.every(v=>VAL[v])&&Array.isArray(g.af)&&Array.isArray(g.ac)){P={ex:{},w:{},...g};for(const d in P.ex)if(!DIM[d])delete P.ex[d]}}catch(x){}
$('#c-est').addEventListener('change',tabla);
alDibujar(()=>{if(ok('reportes'))tabla()});
})();
