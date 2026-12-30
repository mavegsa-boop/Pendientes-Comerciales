/* Módulo Promociones y grid comercial */
/* ---------- promociones ---------- */
const dayDiff=(a,b)=>Math.round((new Date(a+'T00:00')-new Date(b+'T00:00'))/864e5);
function pstat(p){const h=today();if(p.desde&&p.desde>h)return 'Próxima';if(p.hasta&&p.hasta<h)return 'Vencida';if(p.hasta&&dayDiff(p.hasta,h)<=7)return 'Por vencer';return 'Vigente'}
/* "y/o hasta agotar stock": solo en sell out (columna finStock) */
const esSellOut=t=>/sell\W*out/i.test(t||''),conStock=p=>p.finStock==='SI'?' y/o hasta agotar stock':'';
function syncStock(){$('#p2-stock-l').hidden=!(ST&&ST.catalogos.promoStock&&esSellOut($('#p2-tipo').value))}
$('#p2-tipo').addEventListener('change',syncStock);
const needsRep=p=>p.req==='Sí'&&!p.reporteId&&p.seg!=='Cerrada';
const PST={'Vigente':'p-Cobrado','Por vencer':'p-Parcial','Vencida':'p-Pendiente','Próxima':''};
function openVerPromo(p){const fl=(k,v)=>`<div><small>${esc(k)}</small><b>${esc(v||'—')}</b></div>`;
  $('#vp-title').textContent=p.prov+' · '+p.nom;
  $('#vp-sub').textContent=[p.tipo,fdate(p.desde)+' – '+fdate(p.hasta)+conStock(p),p.req==='Sí'?'Requiere reporte':'Solo seguimiento'].filter(Boolean).join(' · ');
  $('#vp-grid').innerHTML=fl('Forma de cobro',p.cobro)+fl('Activa',p.activa==='SI'?'Activada':'Desactivada')+fl('Seguimiento',p.seg||'Pendiente')+fl(ST.alertasPromo?'Alerta por correo':'Alerta a tesorería',p.alerta?'Enviada '+p.alerta:'Sin correo')+fl('Registrado por',p.por);
  $('#vp-mec').textContent=p.mec||'Sin mecánica registrada.';
  $('#vp-files').innerHTML=(p.archivos||[]).length?p.archivos.map(fileOf).join(''):'<span class="note">Sin archivos de promoción.</span>';
  $('#vp-edit').hidden=!canP('promociones.editar');$('#vp-edit').dataset.id=p.id;
  $('#verprdlg').showModal()}
$('#vp-x').onclick=$('#vp-close').onclick=()=>$('#verprdlg').close();
$('#vp-edit').onclick=()=>{const p=promos.find(x=>x.id===$('#vp-edit').dataset.id);$('#verprdlg').close();if(p)openPromo(p)};
const promoAM=(p,a,m)=>{const d=p.desde||'',h=p.hasta||d;if(a&&m){const ym=a+'-'+m;return d.slice(0,7)<=ym&&h.slice(0,7)>=ym}if(a)return d.slice(0,4)<=a&&h.slice(0,4)>=a;if(m){const y0=+d.slice(0,4)||2026,y1=+h.slice(0,4)||y0;for(let y=y0;y<=y1;y++){const ym=y+'-'+m;if(d.slice(0,7)<=ym&&h.slice(0,7)>=ym)return true}return false}return true};
function renderPromos(){
  $('#pr-new').hidden=!canP('promociones.nueva');
  const l=promos.filter(p=>promoAM(p,S.anio,S.mes)&&(!S.req||(S.req==='Sí'?p.req==='Sí':p.req!=='Sí'))&&(!S.prov||p.prov===S.prov));
  $('#v-promociones').classList.toggle('nocom',!can('com'));
  $('#pr-kpis').innerHTML=`<div class="card kpi" style="display:inline-block;min-width:150px"><div class="lab">Promociones vigentes</div><div class="val">${l.filter(p=>['Vigente','Por vencer'].includes(pstat(p))).length}</div></div>`;
  $('#pr-tabs').innerHTML=[['activas','Vigentes y próximas'],['vencidas','Vencidas'],['todas','Todas']].map(([k,t])=>`<button type="button" class="sm ${prTab===k?'on':''}" data-pt="${k}">${t}</button>`).join('');
  const tl=l.filter(p=>prTab==='todas'||(prTab==='vencidas'?pstat(p)==='Vencida':pstat(p)!=='Vencida')).sort((a,b)=>(a.hasta||'').localeCompare(b.hasta||''));
  $('#t-pr tbody').innerHTML=tl.length?tl.map(p=>{const st=pstat(p);return `<tr class="click${st==='Vencida'?' cerrado':''}" data-k="promo:${esc(p.id)}"><td><b>${esc(p.prov)}</b></td><td class="grow" title="${esc(p.nom)}">${esc(p.nom)}<div class="note">${esc(p.tipo||'')}</div></td><td>${fdate(p.desde)} – ${fdate(p.hasta)}${conStock(p)?`<div class="note">${conStock(p).trim()}</div>`:''}</td><td class="com">${p.req==='Sí'?(p.reporteId?'Generado':'<span class="pill p-Vencido">Alerta · por generar</span>')+`<div class="note">${p.alerta?'Correo enviado '+esc(p.alerta):'Sin correo'}</div>`:'No'}</td><td>${esc(p.seg||'Pendiente')}</td><td><span class="pill ${PST[st]}">${st}</span></td><td><label class="sw" title="${p.activa==='SI'?'Activada':'Desactivada'}"><input type="checkbox" data-pact="${esc(p.id)}"${p.activa==='SI'?' checked':''}${canP('promociones.activar')?'':' disabled'}><i></i></label></td><td class="num">${canP('promociones.ver')?`<button type="button" class="ghost sm" data-pver="${esc(p.id)}">Ver</button> `:''}${canP('promociones.editar')?`<button type="button" class="ghost sm" data-pedit="${esc(p.id)}">Editar</button> `:''}${canP('promociones.eliminar')?`<button type="button" class="danger sm" data-pdel="${esc(p.id)}">Eliminar</button> `:''}${needsRep(p)&&can('reg')&&canP('promociones.generar')?`<button type="button" class="sm" data-genrep="${esc(p.id)}">Generar reporte</button>`:''}</td></tr>`}).join(''):'<tr><td colspan="8"><div class="empty">No hay promociones en esta vista.</div></td></tr>';
}
function openPromo(p){editingPromo=p?.id||null;$('#pr-title').textContent=p?'Editar promoción':'Nueva promoción';
  opts('#p2-prov',provList(),p?.prov||'','Elige proveedor');$('#p2-nom').value=p?.nom||'';opts('#p2-tipo',ST.catalogos.tipos,p?.tipo||'Sell-out');$('#p2-desde').value=p?.desde||today();$('#p2-hasta').value=p?.hasta||'';$('#p2-stock').checked=p?.finStock==='SI';syncStock();
  opts('#p2-cobro',ST.catalogos.formas,p?.cobro||'Nota de crédito');$('#p2-req').checked=p?p.req==='Sí':true;$('#p2-act').checked=p?.activa==='SI';$('#p2-act').disabled=!canP('promociones.activar');syncPrSw();$('#p2-seg').value=p?.seg||'Pendiente';$('#p2-mec').value=p?.mec||'';$('#p2-files').value='';
  $('#p2-cur').innerHTML=(p?.archivos||[]).map(fileOf).join('');$('#p2-del').hidden=!p;openPrModal()}
/* Al activar: elegir a qué áreas va la alerta. Devuelve la lista, null si cancela o undefined si el servidor aún no lo admite */
function pideAreas(p,ya){const A=ST.alertasPromo;if(!A)return Promise.resolve(undefined);
  const norm=t=>(t||'').trim().toLowerCase(),sug=A.reglas.filter(r=>norm(r.tipo)===norm(p.tipo)).map(r=>r.area),mark=ya?['Cobranza']:[...sug,...(p.req==='Sí'?['Cobranza']:[])]; /* 2 criterios: el tipo (sell out: Marketing) y ¿requiere reporte? (Cobranza) */
  const [si,no]=ya?['Guardar y enviar','Guardar sin avisar']:['Activar y enviar','Activar sin avisar'];
  $('#alpr-sub').textContent=[p.prov,p.nom,p.tipo,p.req==='Sí'&&'Requiere reporte'].filter(Boolean).join(' · ');
  $('#alpr-l').innerHTML=A.areas.map(a=>{const n=a.usuarios.length;return `<label class="alpr${n?'':' off'}"><input type="checkbox" value="${esc(a.area)}"${n&&mark.includes(a.area)?' checked':''}${n?'':' disabled'}><span><b>${esc(a.area)}</b><small>${n?esc(a.usuarios.join(', ')):'Sin usuarios asignados'}</small></span></label>`}).join('');
  const sel=()=>[...document.querySelectorAll('#alpr-l input:checked')].map(x=>x.value),txt=()=>{$('#alpr-ok').textContent=sel().length?si:no};
  $('#alpr-l').onchange=txt;txt();
  return new Promise(ok=>{const d=$('#alprdlg');let r=null;$('#alpr-f').onsubmit=e=>{e.preventDefault();r=sel();d.close()};$('#alpr-x').onclick=()=>d.close();d.addEventListener('close',()=>ok(r),{once:true});d.showModal()})}
const avisoAreas=(l,ya)=>(ya?'Promoción guardada':'Promoción activada')+(l&&l.length?'. Alerta para '+l.join(', '):ya?'':' sin alerta');
/* formularios en pop up: promociones y acuerdos */
function openPrModal(){const f=$('#f-pr');$('#prdlg .dlg').appendChild(f);f.hidden=false;$('#prdlg').showModal()}
function closePr(){if($('#prdlg').open)$('#prdlg').close();else{$('#f-pr').hidden=true;editingPromo=null}}
$('#prdlg').addEventListener('close',()=>{const f=$('#f-pr');$('#pr-kpis').after(f);f.hidden=true;editingPromo=null});
$('#pr-new').onclick=()=>openPromo(null);
$('#p2-cancel').onclick=closePr;
function syncPrSw(){$('#p2-req-t').textContent=$('#p2-req').checked?'Sí':'No';$('#p2-act-t').textContent=$('#p2-act').checked?'Activada':'Desactivada'}
$('#p2-act').onchange=syncPrSw;
$('#p2-req').onchange=()=>{syncPrSw();if(!$('#p2-req').checked&&$('#p2-cobro').value==='Nota de crédito')$('#p2-cobro').value='No se cobra'};
$('#p2-del').addEventListener('click',async e=>{const b=e.currentTarget;if(b.dataset.confirm!=='1'){b.dataset.confirm='1';b.textContent='¿Eliminar promoción?';setTimeout(()=>{b.dataset.confirm='';b.textContent='Eliminar'},3000);return}
  if(await act('eliminarPromo',editingPromo)){closePr();toast('Promoción eliminada')}});
$('#f-pr').addEventListener('submit',async e=>{e.preventDefault();
  const d={id:editingPromo||'',prov:$('#p2-prov').value,nom:$('#p2-nom').value.trim(),tipo:$('#p2-tipo').value,desde:$('#p2-desde').value,hasta:$('#p2-hasta').value,cobro:$('#p2-cobro').value,req:$('#p2-req').checked?'Sí':'No, solo seguimiento',activa:$('#p2-act').checked?'SI':'NO',seg:$('#p2-seg').value,mec:$('#p2-mec').value.trim()};
  if(ST.catalogos.promoStock)d.finStock=$('#p2-stock').checked&&esSellOut(d.tipo)?'SI':'';
  if(!d.prov)return toast('Elige el proveedor');if(d.hasta<d.desde)return toast('La fecha final es anterior a la inicial');
  const antes=editingPromo&&promos.find(x=>x.id===editingPromo),activa=d.activa==='SI'&&antes?.activa!=='SI',ya=!activa&&d.activa==='SI'&&can('com')&&d.req==='Sí'&&antes?.req!=='Sí'&&!!ST.alertasPromo;let areas;
  if(activa||ya){areas=await pideAreas(d,ya);if(areas===null)return;if(areas)d.alertaAreas=areas}
  $('#p2-save').disabled=true;const files=await readFiles($('#p2-files').files);
  if(await act('guardarPromo',d,files)){closePr();toast(activa||ya?(areas?avisoAreas(areas,ya):'Promoción activada. Se envió la alerta'):'Promoción guardada')}
  $('#p2-save').disabled=false});
$('#v-promociones').addEventListener('click',async e=>{
  const t=e.target.closest('[data-pt]');if(t){prTab=t.dataset.pt;renderPromos();return}
  const pv=e.target.closest('[data-pver]');if(pv){const p=promos.find(x=>x.id===pv.dataset.pver);if(p)openVerPromo(p);return}
  const pd=e.target.closest('[data-pdel]');if(pd){
    if(pd.dataset.confirm!=='1'){pd.dataset.confirm='1';pd.textContent='¿Eliminar?';setTimeout(()=>{pd.dataset.confirm='';pd.textContent='Eliminar'},3000);return}
    pd.dataset.confirm='';const id=pd.dataset.pdel;
    if(await act('eliminarPromo',id)){if(editingPromo===id)closePr();toast('Promoción eliminada')}return}
  const g=e.target.closest('[data-genrep]');if(g){const p=promos.find(x=>x.id===g.dataset.genrep);if(!p)return;
    resetForm();fromPromo=p.id;opts('#r-prov',provList(),p.prov,'Elige proveedor');$('#r-prov').dispatchEvent(new Event('change'));
    $('#r-det').value=p.nom+' ('+fdate(p.desde)+' – '+fdate(p.hasta)+conStock(p)+')';setVal('#r-per',MESL[+(p.desde||'2026-01').slice(5,7)-1]);setVal('#r-area','Comercial');$('#r-con').value='Sell-out / promoción';
    $('#r-forma').value=['Nota de crédito','Producto','Descuento en factura','Transferencia'].includes(p.cobro)?p.cobro:'Nota de crédito';$('#r-notas').value=p.mec||'';
    openRegModal('Reporte de promoción · '+p.prov+' · '+p.nom);return}
  const ed=e.target.closest('[data-pedit]');if(ed){openPromo(promos.find(x=>x.id===ed.dataset.pedit));return}});

/* activar / desactivar promoción desde la tabla */
document.addEventListener('change',async e=>{const c=e.target.closest('input[data-pact]');if(!c)return;const id=c.dataset.pact,on=c.checked;
  let areas;const p0=promos.find(x=>x.id===id);
  if(on&&p0){areas=await pideAreas(p0);if(areas===null){c.checked=false;return}}
  const p=promos.find(x=>x.id===id);if(p)p.activa=on?'SI':'NO';c.closest('label').title=on?'Activada':'Desactivada';
  toast(on?(areas?avisoAreas(areas):'Promoción activada'):'Promoción desactivada');
  await actBg('activarPromo',id,on,...(areas?[areas]:[]))});

alCargarCatalogos(c=>{opts('#p2-tipo',c.tipos);opts('#p2-cobro',c.formas)});
alDibujar(renderPromos);
