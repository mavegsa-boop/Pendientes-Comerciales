/* Módulo Acuerdos comerciales */
function openAcModal(){const f=$('#f-ac');$('#acdlg .dlg').appendChild(f);f.hidden=false;$('#acdlg').showModal()}
function closeAc(){if($('#acdlg').open)$('#acdlg').close()}
$('#acdlg').addEventListener('close',()=>{const f=$('#f-ac');$('#v-acuerdos>.head').after(f);f.hidden=true});
$('#ac-new').onclick=openAcModal;
$('#ac-x').onclick=closeAc;
/* ---------- acuerdos ---------- */
function renderAc(){
  if(!$('#a-mes').value)$('#a-mes').value=today().slice(0,7);
  if(ST&&!$('#a-prov').options.length)opts('#a-prov',provList(),'','Elige proveedor');
  const l=acs.filter(a=>(!S.prov||a.prov===S.prov)&&(!S.mes||(a.mes||'').slice(5,7)===S.mes)&&(!S.anio||(a.mes||'').slice(0,4)===S.anio)).sort((a,b)=>(b.mes||'').localeCompare(a.mes||'')||(b.creado||'').localeCompare(a.creado||''));
  $('#t-ac tbody').innerHTML=l.length?l.map(a=>`<tr data-k="acuerdo:${esc(a.id)}"><td><b>${esc(a.prov)}</b></td><td>${a.mes?esc(mesFolder(a.mes)):''}</td><td>${esc(a.desc||'—')}</td><td><div class="files">${(a.archivos||[]).map(linkOf).join('')}</div></td><td class="note">${esc(a.creado)}<br>${esc(a.por)}</td></tr>`).join(''):'<tr><td colspan="5"><div class="empty">Aún no hay acuerdos subidos.</div></td></tr>';
}
$('#f-ac').addEventListener('submit',async e=>{e.preventDefault();
  const d={prov:$('#a-prov').value,mes:$('#a-mes').value,desc:$('#a-desc').value.trim()};const f=$('#a-files').files;
  if(!d.prov||!d.mes||!f.length)return toast('Elige proveedor, mes y al menos un archivo');
  $('#a-save').disabled=true;setStatus('Subiendo acuerdo a Drive…');const files=await readFiles(f);
  if(await act('guardarAcuerdo',d,files)){toast('Acuerdo subido');closeAc();$('#a-files').value='';$('#a-desc').value=''}$('#a-save').disabled=false});

alDibujar(()=>{$('#ac-new').hidden=!canP('acuerdos.subir');renderAc()});
