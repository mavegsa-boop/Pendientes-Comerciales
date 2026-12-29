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
  doc:{n:'NC / Factura',k:(r,p)=>(p?p.doc:r.docCobro)||'(Sin dato)'}
};
/* Valores: cada reporte cuenta una sola vez por celda aunque tenga varios pagos */
const suma=(fs,c,f)=>{const v=new Set;let s=0;for(const x of fs)if(x.r.moneda===c&&!v.has(x.r)){v.add(x.r);s+=x.r[f]}return r2(s)};
const cobr=(fs,c)=>r2(fs.reduce((s,x)=>s+(x.p&&x.r.moneda===c?+x.p.monto||0:0),0));
const VAL={
  monto:{n:'Monto',m:1,f:(fs,c)=>suma(fs,c,'monto')},cob:{n:'Cobrado',m:1,f:cobr},sal:{n:'Saldo',m:1,f:(fs,c)=>suma(fs,c,'saldo')},
  pct:{n:'% cobrado',m:1,pc:1,f:(fs,c)=>{const t=suma(fs,c,'monto');return t?cobr(fs,c)/t:0}},cant:{n:'N° de reportes',f:fs=>new Set(fs.map(x=>x.r)).size}
};
/* Estado del pivot. filas/cols = campos por nivel; af/ac = grupos abiertos ('' es el Total) */
let P={vals:['sal'],filas:['prov'],cols:['area'],af:[''],ac:[''],ord:null};
const EJE={f:['filas','af'],c:['cols','ac']},SEP='\u0001';
const txt=(d,k)=>DIM[d].t?DIM[d].t(k):k,nivel=id=>id.split(SEP).length-1;
const hechos=()=>rows.filter(r=>r.enCobro&&slice(r)&&busca(r)&&pasaEstado(r,$('#c-est').value)).flatMap(r=>r.pagos.length?r.pagos.map(p=>({r,p})):[{r,p:null}]);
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
  pon(C,0);if(C.h.length){const c={nd:null,c:hojas.length,rs:D};c.n=de(C,true);cab[0].push(c)}
  const vals=xs=>hojas.map(h=>{const y=xs.filter(x=>h.s.has(x)&&(!h.m||x.r.moneda===h.m));return y.length?VAL[h.v].f(y,h.m):null});
  const oi=P.ord?hojas.findIndex(h=>h.id===P.ord.id):-1,sg=P.ord&&P.ord.asc?1:-1;
  const llena=nd=>{nd.vals=vals(nd.fs);nd.h.forEach(llena);if(oi>=0)nd.h.sort((a,b)=>(a.vals[oi]===null)-(b.vals[oi]===null)||sg*(a.vals[oi]-b.vals[oi]))};llena(F);
  return{fs,hojas,cab,F}}
const titV=h=>VAL[h.v].n+(h.m?' '+(sym[h.m]||h.m):'');
const fmtV=(h,v)=>v===null?'':v===0?'–':VAL[h.v].pc?(v*100).toLocaleString('es-PE',{maximumFractionDigits:1})+'%':VAL[h.v].m?fmtN(v):v.toLocaleString('es-PE');
const libres=()=>Object.keys(DIM).filter(d=>!P.filas.includes(d)&&!P.cols.includes(d));
const bot=(e,nd)=>`<button type="button" class="tg${nd.on?' on':''}" data-e="${e}" data-id="${esc(nd.id)}" aria-expanded="${nd.on}" title="${esc(nd.t)}"><i></i><span>${esc(nd.t)}</span></button>`;
let T;
function tabla(){
  T=calcula();const nod=[],{hojas,cab,F}=T;
  if(!P.vals.length||!T.fs.length){$('#pv').innerHTML=`<div class="empty">${P.vals.length?'No hay reportes con estos filtros.':'Elige al menos una medida en el botón Medidas.'}</div>`;return}
  const fila=nd=>{const i=nod.push(nd)-1;return`<tr class="${nd.n?'l'+(nd.n-1):'tot'}"><td class="name" style="padding-left:${8+nd.n*20}px">${bot('f',nd)}</td>${nd.vals.map((v,j)=>`<td class="num${hojas[j].tot?' tc':''}" data-c="${i},${j}">${fmtV(hojas[j],v)}</td>`).join('')}</tr>`+nd.h.map(fila).join('')};
  $('#pv').innerHTML=`<table><thead>${cab.map((l,i)=>`<tr>${i?'':`<th class="name" rowspan="${cab.length+1}"></th>`}${l.map(c=>`<th colspan="${c.n}" rowspan="${c.rs}">${c.nd?bot('c',c.nd):''}</th>`).join('')}</tr>`).join('')}<tr>${hojas.map((h,j)=>`<th class="num m"><button type="button" data-s="${j}" title="Ordenar">${titV(h)}${P.ord&&P.ord.id===h.id?(P.ord.asc?' ▲':' ▼'):''}</button></th>`).join('')}</tr></thead><tbody>${fila(F)}</tbody></table>`;
  T.nod=nod}
const guarda=()=>{try{localStorage.setItem('rb-pivot',JSON.stringify(P))}catch(x){}};
function rep(){tabla();guarda()}

/* ---- más y menos: abrir pide el campo, cerrar lo quita ---- */
const M=$('#rp-menu'),cierraMenu=()=>{M.hidden=true;M.de=null};
function menu(b,html,tag){if(!M.hidden&&M.de===tag)return cierraMenu();const r=b.getBoundingClientRect();M.innerHTML=html;M.hidden=false;M.scrollTop=0;M.de=tag;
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
$('#rp-flip').onclick=()=>{[P.filas,P.cols,P.af,P.ac]=[P.cols,P.filas,P.ac,P.af];P.ord=null;cierraMenu();rep()};
$('#rp-med').onclick=e=>menu(e.currentTarget,Object.keys(VAL).map(v=>`<label><input type="checkbox" data-v="${v}"${P.vals.includes(v)?' checked':''}>${VAL[v].n}</label>`).join(''),'med');
M.addEventListener('click',e=>{const b=e.target.closest('[data-d]');if(b){const f=M.fn;cierraMenu();f(b.dataset.d)}});
M.addEventListener('change',e=>{const v=e.target.dataset.v;if(!v)return;P.vals=Object.keys(VAL).filter(k=>k===v?e.target.checked:P.vals.includes(k));P.ord=null;rep()});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#rp-menu,.tg,.rp-bar'))cierraMenu()});
addEventListener('keydown',e=>{if(e.key==='Escape')cierraMenu()});$('#pv').addEventListener('scroll',cierraMenu);

$('#pv').addEventListener('click',e=>{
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
const filtrosTxt=()=>[S.prov&&'Proveedor: '+S.prov,S.anio&&'Año: '+S.anio,S.mes&&'Mes: '+MESL[S.mes-1],S.mon&&'Moneda: '+(MONN[S.mon]||S.mon),$('#c-est').value&&'Estado: '+$('#c-est').selectedOptions[0].textContent,S.q&&'Descripción contiene: '+S.q].filter(Boolean).join(' | ')||'Sin filtros';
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
  pon(T.F,-1);
  ws.getColumn(1).width=48;for(let c=2;c<=n;c++)ws.getColumn(c).width=16;
  const w2=wb.addWorksheet('Detalle',{views:[{state:'frozen',ySplit:1}]}),fe=s=>s?new Date(String(s).slice(0,10)+'T00:00:00Z'):null;
  const C=[['Proveedor',34,r=>r.prov],['Fecha de registro',16,r=>fe(r.fecha)],['Tipo de pendiente',24,r=>r.concepto],['Descripción',60,r=>r.detalle],['Área',14,r=>r.area],['Subárea',14,r=>r.subarea],['Forma de cobro',16,r=>r.forma],['Responsable',18,r=>r.resp],['F0',12,r=>r.f0],['NC / Factura',26,r=>r.pagos.map(p=>p.doc).filter(Boolean).join(', ')||r.docCobro],['Último pago',14,r=>fe(r.pagos.map(p=>p.fecha).sort().pop())],['Moneda',10,r=>r.moneda],['Monto',14,r=>r.monto],['Cobrado',14,r=>r.cobrado],['Saldo',14,r=>r.saldo],['Estado',12,r=>r.estado]];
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
  if(g&&[...g.filas,...g.cols].every(d=>DIM[d])&&g.vals.every(v=>VAL[v])&&Array.isArray(g.af)&&Array.isArray(g.ac))P=g}catch(x){}
$('#c-est').addEventListener('change',tabla);
alDibujar(()=>{if(ok('reportes'))tabla()});
})();
