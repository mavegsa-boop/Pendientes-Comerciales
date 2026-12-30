/* Módulo Usuarios y configuración */
/* ---------- usuarios ---------- */
function renderUsers(){
  if(!can('admin'))return;const us=ST.usuarios;const MN={};ST.catalogos.modulos.forEach(m=>MN[m.clave]=m.nombre);
  $('#t-us tbody').innerHTML=us.map(u=>`<tr${u.activo?'':' class="cerrado"'} data-k="usuario:${esc(u.email)}"><td><b>${esc(u.nombre)}</b></td><td>${esc(u.email)}${u.correosAlerta?`<div class="note">Alertas también a ${esc(u.correosAlerta.split(',').join(', '))}</div>`:''}</td><td>${esc(u.modulos.map(m=>MN[m]||m).join(', '))}</td><td>${esc((u.areas||[]).join(', ')||'—')}</td><td>${u.activo?'<span class="pill p-Cobrado">Activo</span>':'<span class="pill">Inactivo</span>'}</td><td class="num">${canP('usuarios.guardar')?`<button type="button" class="ghost sm" data-ue="${esc(u.email)}">Editar</button> `:''}${canP('usuarios.clave')?`<button type="button" class="ghost sm" data-up="${esc(u.email)}">Contraseña</button> `:''}${canP('usuarios.activar')?`<button type="button" class="ghost sm" data-ut="${esc(u.email)}">${u.activo?'Desactivar':'Activar'}</button>`:''}</td></tr>`).join('');
  $('#u-extra-l').hidden=!us.some(u=>u.correosAlerta!==undefined);
  $('#f-us').hidden=!canP('usuarios.guardar');$('#f-cfg').hidden=!canP('usuarios.config');
  const c=ST.config;const furl=id=>id?'https://drive.google.com/drive/folders/'+id:'';
  $('#cfg-root').value=furl(c.DRIVE_REPORTES);$('#cfg-ac').value=furl(c.DRIVE_ACUERDOS);$('#cfg-mails').value=c.CORREOS_TESORERIA||'';$('#cfg-mails-l').hidden=!!ST.alertasPromo; /* con alertas por área ya no se usa */ $('#cfg-rev-mails').value=c.CORREOS_REVISION||'';$('#cfg-rev-h').value=c.REVISION_HORAS||'24';$('#cfg-bi').value=c.BI_URL||'';
}
function resetUser(){editingUser=null;$('#f-us').reset();document.querySelectorAll('.u-mod').forEach(x=>x.checked=x.value==='resumen');document.querySelectorAll('.u-perm').forEach(x=>x.checked=true);document.querySelectorAll('.u-area').forEach(x=>x.checked=false);$('#us-title').textContent='Nuevo usuario';$('#u-save').textContent='Agregar usuario';$('#u-pass-l').hidden=false}
$('#u-cancel').onclick=resetUser;
$('#f-us').addEventListener('submit',async e=>{e.preventDefault();
  const d={original:editingUser||'',email:$('#u-mail').value.trim(),nombre:$('#u-nom').value.trim(),password:$('#u-pass').value,modulos:[...document.querySelectorAll('.u-mod:checked')].map(x=>x.value),permisos:[...document.querySelectorAll('.u-perm:checked')].map(x=>x.value),areas:[...document.querySelectorAll('.u-area:checked')].map(x=>x.value)};
  if(!$('#u-extra-l').hidden)d.correosAlerta=$('#u-extra').value.trim();
  if(await act('guardarUsuario',d)){toast('Usuario guardado');resetUser()}});
$('#t-us').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.ue){const u=ST.usuarios.find(x=>x.email===b.dataset.ue);editingUser=u.email;$('#u-nom').value=u.nombre;$('#u-mail').value=u.email;$('#u-extra').value=(u.correosAlerta||'').split(',').join(', ');document.querySelectorAll('.u-mod').forEach(x=>x.checked=u.modulos.includes(x.value));document.querySelectorAll('.u-perm').forEach(x=>x.checked=!u.permisos||u.permisos.split(',').includes(x.value));document.querySelectorAll('.u-area').forEach(x=>x.checked=(u.areas||[]).includes(x.value));$('#u-pass-l').hidden=true;$('#us-title').textContent='Editar usuario';$('#u-save').textContent='Guardar cambios'}
  if(b.dataset.ut){const u=ST.usuarios.find(x=>x.email===b.dataset.ut);if(await act('activarUsuario',u.email,!u.activo))toast('Usuario actualizado')}
  if(b.dataset.up){$('#rp-mail').textContent=b.dataset.up;$('#f-rp').reset();$('#rpdlg').showModal()}});
$('#rp-cancel').onclick=()=>$('#rpdlg').close();
$('#f-rp').addEventListener('submit',async e=>{e.preventDefault();if(await act('resetearPassword',$('#rp-mail').textContent,$('#rp-new').value)){$('#rpdlg').close();toast('Contraseña restablecida')}});
$('#f-cfg').addEventListener('submit',async e=>{e.preventDefault();
  if(await act('guardarConfig',{DRIVE_REPORTES:$('#cfg-root').value.trim(),DRIVE_ACUERDOS:$('#cfg-ac').value.trim(),CORREOS_TESORERIA:$('#cfg-mails').value.trim(),CORREOS_REVISION:$('#cfg-rev-mails').value.trim(),REVISION_HORAS:$('#cfg-rev-h').value.trim()||'24',BI_URL:$('#cfg-bi').value.trim()}))toast('Configuración guardada')});

/* casillas de permisos, áreas y módulos del formulario de usuario */
alCargarCatalogos(c=>{
  $('#u-perms').innerHTML=(c.permisos||[]).map(m=>`<details class="perm-box"><summary>${esc(m.nombre)}</summary><div class="perm-list">${m.acciones.map(a=>`<label><input type="checkbox" value="${esc(a.clave)}" class="u-perm" style="min-height:auto" checked> ${esc(a.nombre)}</label>`).join('')}</div></details>`).join('');
  $('#u-areas').innerHTML=(c.areas||[]).map(a=>`<label style="flex-direction:row;align-items:center;gap:8px;color:var(--ink)"><input type="checkbox" value="${esc(a.nombre)}" class="u-area" style="min-height:auto"> ${esc(a.nombre)}</label>`).join('')||'<span class="note">No hay áreas en Dim_Areas.</span>';
  $('#u-mods').innerHTML=c.modulos.map(m=>`<label style="flex-direction:row;align-items:center;gap:8px;color:var(--ink)"><input type="checkbox" value="${esc(m.clave)}" class="u-mod" style="min-height:auto"${m.clave==='resumen'?' checked':''}> ${esc(m.nombre)}</label>`).join('');});
alDibujar(renderUsers);
