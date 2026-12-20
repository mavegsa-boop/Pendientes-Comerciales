/* Tablas: vista apilada en celular, orden por columnas (Ctrl+clic = varios criterios), columnas redimensionables */
new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document,{childList:true,subtree:true});
/* orden por columna: clic en el encabezado (1.º ascendente, 2.º descendente); se mantiene al refrescar */
const SORT={},SOBS=new Map();
function sortVal(td){const t=(td&&td.textContent||'').trim();if(!t||t==='—')return null;
  let m=/^(\d{2})\/(\d{2})\/(\d{4})/.exec(t);if(m)return m[3]+m[2]+m[1];
  m=/^([^\d\s-]{1,4})?\s*(-?[\d,]+(\.\d+)?)\s*%?$/.exec(t.split('\n')[0].trim());if(m){const n=parseFloat(m[2].replace(/,/g,''));if(!isNaN(n))return n}
  return t.toLowerCase()}
function cmpSort(x,y,dir){if(x===null&&y===null)return 0;if(x===null)return 1;if(y===null)return -1;
  return (typeof x==='number'&&typeof y==='number'?x-y:String(x).localeCompare(String(y),'es',{numeric:true}))*dir}
function applySort(tb){const tbl=tb.closest('table'),ks=SORT[tbl.id]||[];
  const trs=[...tb.children].filter(r=>r.cells&&r.cells.length>1);
  if(ks.length&&trs.length>1){trs.sort((a,b)=>{for(const k of ks){const c=cmpSort(sortVal(a.cells[k.i]),sortVal(b.cells[k.i]),k.dir);if(c)return c}return 0});
    trs.forEach(r=>tb.appendChild(r))}
  const h=tbl.tHead&&tbl.tHead.rows[0];if(h&&h.cells[0]&&h.cells[0].textContent.trim()==='#')trs.forEach((r,i)=>{r.cells[0].textContent=i+1});
  const o=SOBS.get(tb);if(o)o.takeRecords()}
document.querySelectorAll('main table[id]').forEach(tbl=>{const tb=tbl.tBodies[0];if(!tb)return;
  [...(tbl.tHead?tbl.tHead.rows[0].cells:[])].forEach(th=>{const t=th.textContent.trim();if(t&&t!=='#')th.classList.add('sortable')});
  const o=new MutationObserver(()=>applySort(tb));o.observe(tb,{childList:true});SOBS.set(tb,o)});
document.addEventListener('click',e=>{if(e.target.closest('.rz'))return;const th=e.target.closest('main table[id] thead th.sortable');if(!th)return;const tbl=th.closest('table'),i=th.cellIndex,s=SORT[tbl.id];
  /* clic = ordena por esa columna; Ctrl+clic = agrega la columna como segundo, tercer… criterio */
  let ks=(s||[]).slice();const j=ks.findIndex(k=>k.i===i);
  if(e.ctrlKey||e.metaKey){if(j>=0)ks[j]={i,dir:-ks[j].dir};else ks.push({i,dir:-1})}
  else ks=j>=0&&ks.length===1?[{i,dir:-ks[0].dir}]:[{i,dir:-1}];
  SORT[tbl.id]=ks;
  for(const x of tbl.tHead.rows[0].cells){delete x.dataset.sort;x.querySelector('.sn')?.remove()}
  ks.forEach((k,n)=>{const h=tbl.tHead.rows[0].cells[k.i];h.dataset.sort=k.dir>0?'asc':'desc';if(ks.length>1){const b=document.createElement('span');b.className='sn';b.textContent=n+1;h.insertBefore(b,h.querySelector('.rz'))}});
  applySort(tbl.tBodies[0])});
/* columnas redimensionables: arrastra el borde derecho del encabezado; doble clic lo restablece. Se recuerda en este navegador */
function colFix(tbl,ws){const ths=[...tbl.tHead.rows[0].cells];ws=ws||ths.map(t=>t.getBoundingClientRect().width);
  ths.forEach((t,i)=>{t.style.width=ws[i]+'px'});tbl.style.tableLayout='fixed';tbl.style.width=ws.reduce((a,b)=>a+b,0)+'px';tbl.dataset.fixed='1'}
try{Object.keys(localStorage).filter(k=>k.startsWith('colw_')).forEach(k=>localStorage.removeItem(k))}catch(_){}
function colKey(tbl){return 'colw2_'+tbl.id+'_'+[...tbl.tHead.rows[0].cells].map(t=>t.textContent.replace(/[▲▼\d]/g,'').trim()).join('|')}
function colReset(tbl){for(const t of tbl.tHead.rows[0].cells)t.style.width='';tbl.style.tableLayout='';tbl.style.width='';delete tbl.dataset.fixed;try{localStorage.removeItem(colKey(tbl))}catch(_){}}
document.querySelectorAll('main table[id]').forEach(tbl=>{if(!tbl.tHead)return;const ths=[...tbl.tHead.rows[0].cells];
  ths.forEach(th=>{const z=document.createElement('span');z.className='rz';th.appendChild(z)});
  try{const w=JSON.parse(localStorage.getItem(colKey(tbl))||'null');if(Array.isArray(w)&&w.length===ths.length)colFix(tbl,w)}catch(_){}});
document.addEventListener('mousedown',e=>{const z=e.target.closest('main table[id] .rz');if(!z)return;e.preventDefault();e.stopPropagation();
  const th=z.parentElement,tbl=th.closest('table');if(!tbl.dataset.fixed)colFix(tbl);const x0=e.clientX,w0=th.getBoundingClientRect().width;z.classList.add('on');
  const mv=ev=>{th.style.width=Math.max(36,w0+ev.clientX-x0)+'px';tbl.style.width=[...tbl.tHead.rows[0].cells].reduce((a,t)=>a+parseFloat(t.style.width||t.getBoundingClientRect().width),0)+'px'};
  const up=()=>{removeEventListener('mousemove',mv);removeEventListener('mouseup',up);z.classList.remove('on');
    try{localStorage.setItem(colKey(tbl),JSON.stringify([...tbl.tHead.rows[0].cells].map(t=>parseFloat(t.style.width))))}catch(_){}};
  addEventListener('mousemove',mv);addEventListener('mouseup',up)});
document.addEventListener('dblclick',e=>{const z=e.target.closest('main table[id] .rz');if(z)colReset(z.closest('table'))});
