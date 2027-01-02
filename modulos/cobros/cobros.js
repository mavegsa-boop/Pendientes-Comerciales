/* Módulo Cobros: tabla, cards y pop up de gestión de pagos */
/* ---------- cobros ---------- */
/* filtro Estado, compartido con Reportes */
const pasaEstado=(r,fe)=>!fe||(fe==='abiertos'?r.estado!=='Cobrado':fe==='Vencido'?r.vencido:fe==='finalizar'?tieneF0(r)&&r.f0&&r.estado==='Cobrado'&&r.gestionFin!=='SI':r.estado===fe);
/* factura del registro (columna factura) y documentos de los pagos, sin repetir */
const docsDe=r=>[...new Set([r.factura,...(r.pagos||[]).map(p=>p.doc)].map(x=>String(x||'').trim()).filter(Boolean))];
const docs=r=>docsDe(r).join(', ')||'—';
function renderCobros(){
  const fe=$('#c-est').value;$('#c-fin').hidden=!canP('gestion.finalizar');const base=rows.filter(r=>r.enCobro&&slice(r)&&delChat(r)),list=base.filter(r=>pasaEstado(r,fe));
  list.sort((a,b)=>((a.estado==='Cobrado')-(b.estado==='Cobrado'))||(b.fecha||'').localeCompare(a.fecha||''));
  const ab=base.filter(r=>r.estado!=='Cobrado');const cobMes={};
  /* Cobrado en el periodo: pagos cuya FECHA DE PAGO cae en el mes/año elegido (sin filtro: el mes actual) */
  /* Cobrado: pagos cuya FECHA DE PAGO cae en el periodo elegido (sin filtro: mes actual), con comparación vs el periodo anterior */
  const hoy=today();let pa=S.anio||'',pm=S.mes||'';if(!pa&&!pm){pa=hoy.slice(0,4);pm=hoy.slice(5,7)}else if(!pa)pa=hoy.slice(0,4);
  const prev=pm?(+pm===1?[String(+pa-1),'12']:[pa,('0'+(+pm-1)).slice(-2)]):[String(+pa-1),''];
  const cobEn=(y,m)=>{const o={};for(const r of rows)if(r.enCobro&&(!S.prov||r.prov===S.prov)&&(!S.area||areaDe(r)===S.area)&&(!S.mon||r.moneda===S.mon))for(const p of r.pagos){const f=p.fecha||'';if(f.slice(0,4)===y&&(!m||f.slice(5,7)===m))o[r.moneda]=(o[r.moneda]||0)+(+p.monto||0)}return o};
  Object.assign(cobMes,cobEn(pa,pm));const cobAnt=cobEn(prev[0],prev[1]);
  const perTxt=(y,m)=>m?MESL[+m-1]+(S.anio||y!==hoy.slice(0,4)?' '+y:''):y;
  const lblPer=(!S.anio&&!S.mes)?'Cobrado este mes':'Cobrado en '+perTxt(pa,pm);
  const monsC=[...new Set([...Object.keys(cobMes),...Object.keys(cobAnt)])];if(!monsC.length)monsC.push(S.mon||'PEN');
  const lineC=m=>{const v=cobMes[m]||0,a=cobAnt[m]||0;const d=a?Math.round((v-a)/a*1000)/10:null;
    return `<div class="cob-l"><b>${fmt0(v,m)}</b><span class="${d===null?'':d>=0?'up':'dn'}">${d===null?(v?'nuevo':'—'):(d>=0?'+':'')+d.toLocaleString('es-PE')+'%'} <em>vs ${esc(perTxt(prev[0],prev[1]))}</em></span></div>`};
  $('#c-kpis').innerHTML=`<div class="card kpi"><div class="lab">Reportes por cobrar</div><div class="val">${ab.length}</div><div class="sub">${base.filter(r=>r.vencido).length} vencidos</div></div>`+
    monList().map(m=>[m,totals(ab,m)]).filter(([m,t])=>t.n).map(([m,t])=>`<div class="card kpi"><div class="lab">Saldo por cobrar ${esc(sym[m]||m)}</div><div class="val">${fmt0(t.sal,m)}</div><div class="sub">De ${fmt0(t.monto,m)} emitidos</div></div>`).join('')+
    `<div class="card kpi cob"><div class="lab"><span class="cob-ic" aria-hidden="true">✓</span>${esc(lblPer)}</div><div class="cob-row">${monsC.map(lineC).join('')}</div></div>`;
  $('#t-co tbody').innerHTML=list.length?list.map((r,i)=>`<tr${r.gestionFin==='SI'?' class="okrow"':''} data-k="reporte:${esc(r.id)}"><td class="num">${i+1}</td><td><b>${esc(r.prov)}</b></td><td>${fdate(r.fecha)}</td><td>${esc(r.concepto)}${giftTxt(r,1)}</td><td class="desc grow" title="${esc(r.detalle||'')}">${esc(r.detalle||'—')}</td><td>${r.gestionFin==='SI'&&r.f0?`<s title="Anulada en K+">${esc(r.f0)}</s>`:esc(r.f0||'—')}</td><td class="desc" title="${esc(docs(r))}">${esc(docs(r))}</td>${mnTd(r.moneda)}<td class="num">${fmtN(r.monto)}</td><td class="num">${fmtN(r.cobrado)}</td><td class="num"><b>${fmtN(r.saldo)}</b></td><td><div class="note">${r.monto?Math.round(r.cobrado/r.monto*100):0}%</div><div class="mini"><span style="width:${r.monto?r.cobrado/r.monto*100:0}%"></span></div></td><td>${pill(r)}${r.gestionFin==='SI'?' <span class="pill p-Cobrado">Gestión finalizada</span>':''}</td><td class="num">${tieneF0(r)&&r.estado==='Cobrado'&&r.f0&&r.gestionFin!=='SI'&&canP('gestion.finalizar')?`<button type="button" class="sm" data-fin="${esc(r.id)}">Finalizar gestión</button> `:''}<button type="button" class="sm" data-open="${esc(r.id)}">${r.estado==='Cobrado'||!can('pay')||!canP('cobros.pagar')?'Ver':'Gestionar'}</button>${can('reg')&&canP('resumen.eliminar')?` <button type="button" class="danger sm" data-delco="${esc(r.id)}">Eliminar</button>`:''}</td></tr>`).join(''):`<tr><td colspan="15"><div class="empty">${rows.some(r=>r.enCobro)?'Nada por aquí con estos filtros.':'Ningún reporte enviado a cobro. Usa el botón Cobrar en el Resumen.'}</div></td></tr>`;
}
$('#c-est').onchange=renderCobros;
$('#t-co').addEventListener('click',async e=>{const dl=e.target.closest('[data-delco]');if(dl)return confirmaBorrar(dl,dl.dataset.delco);const f=e.target.closest('[data-fin]');if(f){const id=f.dataset.fin;setLocal(id,{gestionFin:'SI'});toast('Gestión finalizada');actBg('finalizarGestion',id);return}const b=e.target.closest('[data-open]');if(b)openDlg(b.dataset.open)});

function openDlg(id){const r=rows.find(x=>x.id===id);if(!r)return;current=id;fillDialog(r);$('#p-fecha').value=today();$('#p-monto').value='';$('#p-cant').value='';PEND=[];renderPend();resetPagoForm();$('#dlg').showModal()}
function fillPago(id){const r=rows.find(x=>x.id===current);const p=r&&r.pagos.find(x=>x.id===id);if(!p)return;$('#p-edit').value=id;$('#p-monto').value=p.monto;$('#p-fecha').value=p.fecha||today();$('#p-doc').value=p.doc||'';$('#p-nota').value=p.nota||'';$('#p-cant').value=p.cantidad||'';$('#p-save').textContent='Guardar cambios del pago';$('#f-pay').hidden=false;$('#f-pay').scrollIntoView({behavior:'smooth'})}
function resetPagoForm(){$('#p-edit').value='';$('#p-save').textContent='Guardar cambios';const r=rows.find(x=>x.id===current);$('#p-doc').value=r?.factura||'';$('#p-nota').value=r?.notaCobro||''}
/* ¿Tiene F0? Sí = la finaliza el gerente; No = se finaliza sola al cobrarse al 100%. Antiguos sin valor: Sí solo si ya tienen F0 */
function tieneF0(r){return r.reqF0==='SI'||(!r.reqF0&&!!r.f0)}
function syncReqF0(){const on=$('#p-reqf0').checked;$('#p-reqf0-t').textContent=on?'Sí':'No';$('#p-f0').disabled=!on||!canP('cobros.f0')}
$('#p-reqf0').addEventListener('change',syncReqF0);
function fillDialog(r){
  $('#d-title').textContent=r.prov+' · '+(r.detalle||r.periodo);
  $('#d-sub').textContent=[r.concepto,r.periodo,r.fecha?'Registro '+fdate(r.fecha):'',(r.forma||'')+(r.forma&&r.cantidad&&isGift(r.forma)?` (${r.cantRec} de ${r.cantidad} ${uName(r.forma,r.cantidad)} recibidos)`:''),r.venc?'Compromiso '+fdate(r.venc):'',r.resp?'Responsable '+r.resp:''].filter(Boolean).join(' · ');
  $('#d-sum').innerHTML=`<div><small>Monto</small><b>${fmt(r.monto,r.moneda)}</b></div><div><small>Cobrado</small><b style="color:var(--ok)">${fmt(r.cobrado,r.moneda)}</b></div><div><small>Saldo</small><b style="color:${r.saldo>0?'var(--pen)':'var(--ok)'}">${fmt(r.saldo,r.moneda)}</b></div>`;
  $('#p-f0').value=r.f0||'';$('#p-reqf0').checked=tieneF0(r);$('#p-reqf0').disabled=!canP('cobros.f0');syncReqF0();
  $('#f-pay').hidden=!can('pay')||!canP('cobros.pagar')||!r.enCobro;
  const g=isGift(r.forma);$('#p-cant-l').hidden=!g;$('#p-cant-t').textContent=`Cantidad de ${uName(r.forma)} recibidos`+(r.cantidad?` (faltan ${Math.max(r.cantidad-r.cantRec,0)})`:'');
  $('#d-hist').innerHTML=r.pagos.length?r.pagos.map(p=>`<li><span>${fdate(p.fecha)}${p.cantidad?' · '+p.cantidad+' '+uName(r.forma,+p.cantidad):''} · ${esc(p.doc||'sin documento')}${p.nota?' · '+esc(p.nota):''}</span><span class="num"><b>${fmt(p.monto,r.moneda)}</b>${can('pay')&&canP('cobros.pagar')?` <button type="button" class="ghost sm" data-editpay="${esc(p.id)}">Editar</button> <button type="button" class="danger sm" data-delpay="${esc(p.id)}" aria-label="Quitar pago">✕</button>`:''}</span></li>`).join(''):'<li class="note">Todavía no hay pagos registrados.</li>';
  $('#d-edit').hidden=!can('reg');$('#d-del').hidden=!can('reg')||!canP('resumen.eliminar');
  $('#d-files').innerHTML=r.archivos.length?r.archivos.map(linkOf).join(''):'<span class="note">Sin archivos.</span>';
  $('#d-pfiles').innerHTML=(r.archivosPago||[]).length?r.archivosPago.map(thumbOf).join(''):'<span class="note">Sin comprobantes.</span>';
  $('#d-upp').hidden=!canP('cobros.pagar');$('#d-upbtnp').hidden=!$('#f-pay').hidden;
  $('#d-up').hidden=!can('com')||!canP('cobros.subir');
}
$('#d-close').onclick=()=>{$('#dlg').close();current=null};
$('#p-all').onclick=()=>{const r=rows.find(x=>x.id===current);if(!r)return;$('#p-monto').value=r.saldo.toFixed(2);if(isGift(r.forma)&&r.cantidad)$('#p-cant').value=Math.max(r.cantidad-r.cantRec,0)||''};
/* con gift cards o vales, la cantidad sugiere el monto (valor unitario = monto / cantidad) */
$('#p-cant').addEventListener('input',()=>{const r=rows.find(x=>x.id===current);const q=+$('#p-cant').value;if(r&&r.cantidad&&q>0)$('#p-monto').value=Math.min(r2(r.monto/r.cantidad*q),r.saldo).toFixed(2)});
$('#f-pay').addEventListener('submit',async e=>{e.preventDefault();const r=rows.find(x=>x.id===current);if(!r)return;
  const m=r2(+$('#p-monto').value);const pe=$('#p-edit').value;
  const req=$('#p-reqf0').checked,doc=$('#p-doc').value.trim(),nota=$('#p-nota').value.trim();
  /* NC / Factura se guarda siempre en la columna factura del registro y se copia al pago.
     Al editar un pago, la factura del registro solo cambia si era la de ese pago. Nota: sin monto queda en el registro; con monto pasa al pago */
  const fac=String(r.factura||''),pago0=pe?r.pagos.find(x=>x.id===pe):null;
  const dat={factura:!pe||(fac&&pago0&&pago0.doc===fac)?doc:fac,docCobro:'',notaCobro:pe?String(r.notaCobro||''):m>0?'':nota,f0:req?$('#p-f0').value.trim():'',reqF0:req?'SI':'NO'};
  const cambio=dat.f0!==String(r.f0||'')||req!==tieneF0(r)||(r.reqF0||'')!==dat.reqF0||dat.factura!==fac||dat.notaCobro!==String(r.notaCobro||'');
  const fl=[...$('#d-filein-p').files,...PEND];
  if(m>0&&!(r.monto>0))return toast('Este pendiente tiene monto 0. Ponle el monto en Resumen, con Editar, y luego registra el pago');
  if(m>0&&!pe&&m>r.saldo+0.004)return toast('El pago no puede pasar el saldo de '+fmt(r.saldo,r.moneda)+'. Anota el excedente en Nota');
  if(pe&&!(m>0))return toast('Ingresa el monto del pago');
  /* gift cards o vales sin monto (el pago ya está registrado): la cantidad se anota en ese pago */
  const q=isGift(r.forma)?Math.round(+$('#p-cant').value||0):0,anota=!(m>0)&&q>0;
  const pq=anota?r.pagos.find(p=>!(+p.cantidad>0))||r.pagos[r.pagos.length-1]:null;
  if(anota&&!pq)return toast('Ingresa también el monto: la cantidad se guarda junto con el pago');
  if(!(m>0)&&!cambio&&!fl.length&&!anota)return toast('No hay cambios para guardar');
  $('#p-save').disabled=true;
  try{
    if(cambio&&m>0&&dat.factura!==fac&&dat.factura.length>60){
      /* varias facturas juntas: si el servidor no acepta un texto tan largo, quedan completas en el pago */
      try{load(await call('guardarDatosCobro',token,r.id,dat))}
      catch(err){if(!/demasiado largo/.test(err.message))return toast(err.message);if(!(await act('guardarDatosCobro',r.id,{...dat,factura:fac})))return}
    }else if(cambio&&!(await act('guardarDatosCobro',r.id,dat)))return;
    if(m>0){
      const pago={monto:m,fecha:$('#p-fecha').value||today(),doc,nota,cantidad:isGift(r.forma)?Math.round(+$('#p-cant').value||0):''};
      if(pe){if(!(await act('editarPago',pe,pago)))return}
      else{if(!(await act('registrarPago',r.id,pago)))return}
      $('#p-monto').value='';$('#p-cant').value='';
    }else if(pq){
      if(!(await act('editarPago',pq.id,{monto:pq.monto,fecha:pq.fecha,doc:pq.doc||'',nota:pq.nota||'',cantidad:(+pq.cantidad||0)+q})))return;
      $('#p-cant').value='';
    }
    if(fl.length){setStatus('Subiendo comprobante a Drive…');const files=await readFiles(fl);if(!(await act('subirArchivosReporte',r.id,files,'pago')))return;$('#d-filein-p').value='';PEND=[];renderPend()}
    resetPagoForm();toast('Cambios guardados');
  }finally{$('#p-save').disabled=false}
});
/* pegar screenshots (Ctrl+V) en Archivos Pago: quedan en espera hasta Guardar cambios */
let PEND=[];
function renderPend(){const el=$('#d-ppend');if(!el)return;el.innerHTML=PEND.map((f,i)=>`<span class="pend"><img src="${URL.createObjectURL(f)}" alt="" style="height:56px;border-radius:6px;border:1px solid var(--line);vertical-align:middle"> ${esc(f.name)} <button type="button" class="ghost sm" data-unpend="${i}" aria-label="Quitar">✕</button></span>`).join('')}
$('#d-ppend').addEventListener('click',e=>{const b=e.target.closest('[data-unpend]');if(!b)return;PEND.splice(+b.dataset.unpend,1);renderPend()});
document.addEventListener('paste',e=>{if(!$('#dlg').open||$('#d-upp').hidden)return;
  const imgs=[...(e.clipboardData?.files||[])].filter(f=>/^image\//.test(f.type));if(!imgs.length)return;e.preventDefault();
  const d=new Date(),st=today()+' '+String(d.getHours()).padStart(2,'0')+'-'+String(d.getMinutes()).padStart(2,'0')+'-'+String(d.getSeconds()).padStart(2,'0');
  imgs.forEach((f,i)=>PEND.push(new File([f],'Screenshot '+st+(imgs.length>1?' ('+(i+1)+')':'')+'.'+((f.type.split('/')[1]||'png').replace('jpeg','jpg')),{type:f.type})));
  renderPend();toast('Screenshot listo. Toca Guardar cambios para subirlo')});
$('#d-hist').addEventListener('click',async e=>{const ep=e.target.closest('[data-editpay]');if(ep){fillPago(ep.dataset.editpay);return}const b=e.target.closest('[data-delpay]');if(!b)return;
  if(b.dataset.confirm!=='1'){b.dataset.confirm='1';b.textContent='¿Quitar?';setTimeout(()=>{b.dataset.confirm='';b.textContent='✕'},3000);return}
  if(await act('quitarPago',b.dataset.delpay))toast('Pago quitado')});
$('#d-del').addEventListener('click',async e=>{const b=e.currentTarget;if(b.dataset.confirm!=='1'){b.dataset.confirm='1';b.textContent='¿Eliminar reporte?';setTimeout(()=>{b.dataset.confirm='';b.textContent='Eliminar'},3000);return}
  b.dataset.confirm='';b.textContent='Eliminar';const id=current;$('#dlg').close();current=null;borrarReporte(id)});
$('#d-edit').onclick=()=>{const id=current;$('#dlg').close();current=null;editReporte(id)};
$('#d-upbtn').onclick=async()=>{const f=$('#d-filein').files;if(!current||!f.length)return toast('Elige uno o más archivos');setStatus('Subiendo a Drive…');const files=await readFiles(f);$('#d-filein').value='';if(await act('subirArchivosReporte',current,files))toast('Archivo(s) guardado(s) en Drive')};
$('#d-upbtnp').onclick=async()=>{const f=$('#d-filein-p').files;if(!current||!f.length)return toast('Elige uno o más archivos');setStatus('Subiendo comprobante a Drive…');const files=await readFiles(f);$('#d-filein-p').value='';if(await act('subirArchivosReporte',current,files,'pago'))toast('Comprobante guardado en Drive')};

alDibujar(()=>{renderCobros();if(current&&$('#dlg').open){const r=rows.find(x=>x.id===current);r?fillDialog(r):$('#dlg').close()}});
