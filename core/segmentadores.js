/* Segmentadores globales: Proveedor, Área, Año, Mes, Moneda */
const areaDe=r=>r.area||'Comercial';
const slice=r=>(!S.prov||r.prov===S.prov)&&(!S.area||areaDe(r)===S.area)&&(!S.anio||(r.fecha||'').slice(0,4)===S.anio)&&(!S.mes||(r.fecha||'').slice(5,7)===S.mes)&&(!S.mon||r.moneda===S.mon);
/* registros elegidos desde el chat (Resumen, Cobros y Reportes) */
const delChat=r=>!S.ids||S.ids.has(r.id);
/* buscador por descripción: sin tildes ni mayúsculas; varias palabras = deben estar todas */
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const busca=r=>{const d=norm(r.detalle);return norm(S.q).split(/\s+/).every(w=>d.includes(w))};
/* texto escapado con las coincidencias resaltadas */
function resalta(t){const ws=norm(S.q).split(/\s+/).filter(Boolean);if(!ws.length)return esc(t);
  let n='';const ix=[],on=new Set(),cs=[...String(t)];cs.forEach((c,i)=>{const x=norm(c);n+=x;for(let k=0;k<x.length;k++)ix.push(i)});
  for(const w of ws)for(let i=n.indexOf(w);i>=0;i=n.indexOf(w,i+1))for(let k=0;k<w.length;k++)on.add(ix[i+k]);
  return cs.map((c,i)=>on.has(i)?'<mark>'+esc(c)+'</mark>':esc(c)).join('').replace(/<\/mark><mark>/g,'')}
function sel(id,key,o){if(S[key]&&!o.some(x=>x[0]===S[key]))S[key]='';$(id).innerHTML=[['','Todos'],...o].map(([v,l])=>`<option value="${esc(v)}">${esc(l)}</option>`).join('');$(id).value=S[key]}
function fillSlicers(){
  const provs=[...new Set([...rows,...acs,...promos].map(r=>r.prov).filter(Boolean))].sort();
  const meses=(ST&&ST.catalogos.meses&&ST.catalogos.meses.length?ST.catalogos.meses:MESL.map((n,i)=>({num:('0'+(i+1)).slice(-2),nombre:n}))).map(m=>[('0'+parseInt(m.num,10)).slice(-2),m.nombre]).filter(m=>/^\d\d$/.test(m[0]));
  const anios=[...new Set([...rows.map(r=>(r.fecha||'').slice(0,4)),...acs.map(x=>(x.mes||'').slice(0,4)),...promos.flatMap(p=>[(p.desde||'').slice(0,4),(p.hasta||'').slice(0,4)]),'2026','2027'].filter(y=>/^\d{4}$/.test(y)))].sort().map(y=>[y,y]);
  const mons=[...new Set([...monList(),...rows.map(r=>r.moneda).filter(Boolean)])];
  sel('#s-prov','prov',provs.map(p=>[p,p]));const areas=[...new Set([...((ST&&ST.catalogos.areas)||[]).map(a=>a.nombre),...rows.map(areaDe)].filter(Boolean))].sort();
  sel('#s-area','area',areas.map(a=>[a,a]));sel('#s-anio','anio',anios);sel('#s-mes','mes',meses);sel('#s-mon','mon',mons.map(m=>[m,MONN[m]||m]));
  $('#s-chat').hidden=!S.ids;$('#s-chat span').textContent=S.idsT;
  $('#s-clear').hidden=!(S.ids||S.prov||S.area||S.anio||S.mes||S.mon||S.req||(S.q&&!$('#s-q-l').hidden)||($('#c-est')&&$('#c-est').value));
}
$('#slicers').addEventListener('change',e=>{const k={'s-prov':'prov','s-area':'area','s-anio':'anio','s-mes':'mes','s-mon':'mon','s-req':'req'}[e.target.id];if(k){S[k]=e.target.value;renderAll()}});
let qT;$('#s-q').addEventListener('input',e=>{S.q=e.target.value;clearTimeout(qT);qT=setTimeout(renderAll,120)});
$('#s-chat').onclick=()=>{S.ids=null;S.idsT='';renderAll()};
$('#s-clear').onclick=()=>{S.ids=null;S.idsT='';S.prov=S.area=S.anio=S.mes=S.mon=S.req=S.q='';$('#s-q').value='';$('#s-req').value='';$('#c-est').value='';renderAll()};
