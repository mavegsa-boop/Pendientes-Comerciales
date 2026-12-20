/* Módulo Resumen / Overview */
function renderOverview(){
  const list=rows.filter(slice);
  const n=list.length,cob=list.filter(r=>r.estado==='Cobrado').length,pend=n-cob,ven=list.filter(r=>r.vencido).length;
  let html=`<div class="card kpi"><div class="lab">Reportes realizados</div><div class="val">${n}</div><div class="sub">${ven?ven+' vencido'+(ven>1?'s':'')+' sin cobrar':'Ninguno vencido'}</div></div>`;
  for(const m of S.mon?[S.mon]:monList()){const t=totals(list,m);html+=`<div class="card kpi"><div class="lab">Por cobrar en ${(MONN[m]||m).toLowerCase()}</div><div class="val">${fmt0(t.sal,m)}</div><div class="sub">Cobrado ${fmt0(t.cob,m)} de ${fmt0(t.monto,m)}</div></div>`}
  html+=`<div class="card kpi"><div class="lab"><span class="dot" style="background:var(--pen)"></span>Pendientes</div><div class="val">${pend}</div><div class="sub">Con saldo por cobrar</div></div>
  <div class="card kpi"><div class="lab"><span class="dot" style="background:var(--ok)"></span>Solucionados</div><div class="val">${cob}</div><div class="sub">${n?Math.round(cob/n*100):0}% de los reportes</div></div>`;
  $('#kpis').innerHTML=html;
  $('#ov-tabs').innerHTML=[['','Todos',n],['Pendiente','Pendientes',pend],['Cobrado','Solucionados',cob]].map(([k,l,c])=>`<button type="button" class="sm ${ovTab===k?'on':''}" data-t="${k}">${l} (${c})</button>`).join('');
  const st2=r=>r.estado==='Cobrado'?'Cobrado':'Pendiente';
  const tl=list.filter(r=>!ovTab||st2(r)===ovTab).sort((a,b)=>(b.fecha||'').localeCompare(a.fecha||''));
  $('#t-ov tbody').innerHTML=tl.length?tl.map((r,i)=>`<tr class="click${st2(r)==='Cobrado'?' okrow':''}" data-id="${esc(r.id)}" data-k="reporte:${esc(r.id)}"><td class="num">${i+1}</td><td><b>${esc(r.prov)}</b></td><td>${esc(r.area||'Comercial')}${r.subarea?' · '+esc(r.subarea):''}</td><td>${fdate(r.fecha)}</td><td>${esc(r.concepto)}${giftTxt(r)}</td><td class="desc grow" title="${esc(r.detalle||'')}">${esc(r.detalle||'—')}</td>${mnTd(r.moneda)}<td class="num">${fmtN(r.monto)}</td><td><span class="pill p-${st2(r)}">${lblE(st2(r))}</span>${r.vencido?' <span class="pill p-Vencido">Vencido</span>':''}</td><td><label class="sw" title="${r.revisado?'Revisado':'Por revisar'}"><input type="checkbox" data-rev="${esc(r.id)}"${r.revisado?' checked':''}${canP('resumen.revisar')&&!r.enCobro?'':' disabled'}><i></i></label></td><td class="num">${can('reg')&&canP('resumen.editar')?`<button type="button" class="ghost sm" data-edit="${esc(r.id)}">Editar</button> `:''}${can('reg')&&canP('resumen.eliminar')?`<button type="button" class="danger sm" data-del="${esc(r.id)}">Eliminar</button> `:''}${r.enCobro?'<button type="button" class="ghost sm" disabled>En cobros</button>':can('reg')&&canP('resumen.cobrar')?(r.revisado?`<button type="button" class="sm" data-cobrar="${esc(r.id)}">Cobrar</button>`:'<button type="button" class="sm" disabled title="Falta el check Revisado">Cobrar</button>'):''}</td></tr>`).join(''):`<tr><td colspan="11"><div class="empty">${rows.length?'No hay reportes con este filtro.':'Aún no hay reportes registrados.'}</div></td></tr>`;
  $('#ov-sub').textContent=`${n} reporte${n===1?'':'s'}${S.prov?' de '+S.prov:''}${(S.mes||S.anio)?' registrados en '+[S.mes?MESL[+S.mes-1]:'',S.anio].filter(Boolean).join(' '):''}. Montos sin IGV, en la moneda de cada acuerdo.`;
}
$('#ov-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(b){ovTab=b.dataset.t;renderOverview()}});
$('#t-ov').addEventListener('click',async e=>{const b=e.target.closest('[data-cobrar]');
  if(b){const id=b.dataset.cobrar;setLocal(id,{enCobro:true});toast('Enviado a Cobros');actBg('enviarACobro',id);return}
  const dl=e.target.closest('[data-del]');if(dl){
    if(dl.dataset.confirm!=='1'){dl.dataset.confirm='1';dl.textContent='¿Eliminar?';setTimeout(()=>{dl.dataset.confirm='';dl.textContent='Eliminar'},3000);return}
    dl.dataset.confirm='';if(await act('eliminarReporte',dl.dataset.del))toast('Reporte eliminado');return}
  const ed=e.target.closest('[data-edit]');if(ed)editReporte(ed.dataset.edit)});
/* nuevo pendiente: mini formulario Comercial / Compras, y luego el formulario de reporte */
$('#nw-new').onclick=()=>{$('#nw-area').value='Comercial';$('#nw-sub-l').hidden=true;$('#newdlg').showModal()};
$('#nw-area').addEventListener('change',()=>{const s=subsDe($('#nw-area').value);$('#nw-sub-l').hidden=!s.length;opts('#nw-sub',s)});
$('#nw-x').onclick=()=>$('#newdlg').close();
$('#nw-go').onclick=()=>{const area=$('#nw-area').value,sub=$('#nw-sub').value;$('#newdlg').close();resetForm();setVal('#r-area',area);syncArea();setVal('#r-sub',sub);openRegModal('Nuevo pendiente · '+area+(sub?' · '+sub:''))};

/* Ctrl+C sobre la fila seleccionada (Resumen) y Ctrl+V para duplicarla */
let rowClip=null;
addEventListener('keydown',e=>{
  const t=e.target; if(t&&/INPUT|TEXTAREA|SELECT/.test(t.tagName))return;
  if(document.querySelector('dialog[open]'))return;
  const k=(e.ctrlKey||e.metaKey)&&e.key.toLowerCase();
  const sel=document.querySelector('tr.sel[data-k^="reporte:"]');
  if(k==='c'&&sel){rowClip=sel.dataset.k.slice(8);toast('Fila copiada · Ctrl+V para duplicar');return}
  if(k==='v'&&rowClip){e.preventDefault();if(!can('reg')||!canP('resumen.nuevo'))return toast('No tienes permiso para duplicar');duplicarReporte(rowClip)}
});

/* check Revisado en Resumen (habilita Cobrar) */
document.addEventListener('change',e=>{const c=e.target.closest('input[data-rev]');if(!c)return;const id=c.dataset.rev,on=c.checked;
  setLocal(id,{revisado:on});toast(on?'Marcado como Revisado':'Revisado quitado');actBg('marcarRevisado',id,on)});

alCargarCatalogos(c=>opts('#nw-area',c.areas.map(a=>a.nombre)));
alDibujar(()=>{$('#nw-new').hidden=!(can('reg')&&canP('resumen.nuevo'));renderOverview()});
