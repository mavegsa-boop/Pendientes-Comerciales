/* Segmentadores globales: Proveedor, Año, Mes, Moneda */
const slice=r=>(!S.prov||r.prov===S.prov)&&(!S.anio||(r.fecha||'').slice(0,4)===S.anio)&&(!S.mes||(r.fecha||'').slice(5,7)===S.mes)&&(!S.mon||r.moneda===S.mon);
function sel(id,key,o){if(S[key]&&!o.some(x=>x[0]===S[key]))S[key]='';$(id).innerHTML=[['','Todos'],...o].map(([v,l])=>`<option value="${esc(v)}">${esc(l)}</option>`).join('');$(id).value=S[key]}
function fillSlicers(){
  const provs=[...new Set([...rows,...acs,...promos].map(r=>r.prov).filter(Boolean))].sort();
  const meses=(ST&&ST.catalogos.meses&&ST.catalogos.meses.length?ST.catalogos.meses:MESL.map((n,i)=>({num:('0'+(i+1)).slice(-2),nombre:n}))).map(m=>[('0'+parseInt(m.num,10)).slice(-2),m.nombre]).filter(m=>/^\d\d$/.test(m[0]));
  const anios=[...new Set([...rows.map(r=>(r.fecha||'').slice(0,4)),...acs.map(x=>(x.mes||'').slice(0,4)),...promos.flatMap(p=>[(p.desde||'').slice(0,4),(p.hasta||'').slice(0,4)]),'2026','2027'].filter(y=>/^\d{4}$/.test(y)))].sort().map(y=>[y,y]);
  const mons=[...new Set([...monList(),...rows.map(r=>r.moneda).filter(Boolean)])];
  sel('#s-prov','prov',provs.map(p=>[p,p]));sel('#s-anio','anio',anios);sel('#s-mes','mes',meses);sel('#s-mon','mon',mons.map(m=>[m,MONN[m]||m]));
  $('#s-clear').hidden=!(S.prov||S.anio||S.mes||S.mon||S.req||($('#c-est')&&$('#c-est').value));
}
$('#slicers').addEventListener('change',e=>{const k={'s-prov':'prov','s-anio':'anio','s-mes':'mes','s-mon':'mon','s-req':'req'}[e.target.id];if(k){S[k]=e.target.value;renderAll()}});
$('#s-clear').onclick=()=>{S.prov=S.anio=S.mes=S.mon=S.req='';$('#s-req').value='';$('#c-est').value='';renderAll()};
