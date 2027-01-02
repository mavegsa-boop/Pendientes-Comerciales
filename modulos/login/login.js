/* Módulo Login: ingreso, salida, menú del usuario y cambio de contraseña */
/* ---------- login ---------- */
$('#f-login').addEventListener('submit',async e=>{e.preventDefault();$('#lg-btn').disabled=true;busy($('#lg-btn'),true);$('#lg-msg').textContent='Verificando…';
  rpc('login',[$('#lg-mail').value,$('#lg-pass').value]).then(r=>{token=r.token;try{sessionStorage.setItem('rb-t',token)}catch(x){}$('#login').hidden=true;$('#lg-btn').disabled=false;busy($('#lg-btn'),false);$('#lg-pass').value='';load(r.estado);entro(true)})
    .catch(err=>{$('#lg-btn').disabled=false;busy($('#lg-btn'),false);$('#lg-msg').textContent=String(err.message||err)})});
function salir(vencida){if(token&&!vencida)rpc('logout',[token]).catch(()=>{});token=null;try{sessionStorage.removeItem('rb-t')}catch(x){}$('#login').hidden=false;$('#lg-msg').textContent=vencida?'Tu sesión venció. Ingresa de nuevo.':'Ingresa con tu correo y contraseña.'}
function renderMe(){const ini=(ST.me.nombre||ST.me.email||'?').trim().charAt(0).toUpperCase();$('#me').innerHTML=`<summary title="${esc(ST.me.nombre)}"><span class="av">${esc(ini)}</span><span class="me-t"><b>${esc(ST.me.nombre)}</b></span></summary><div class="me-body">${esc(ST.me.email)}<button type="button" class="ghost" id="pw-open">Cambiar contraseña</button><button type="button" class="ghost" id="ps-ver">Ver el paseo</button><button type="button" class="ghost" id="lg-out">Salir</button></div>`}
$('#me').addEventListener('click',e=>{if(e.target.id==='lg-out')salir();if(e.target.id==='pw-open'){$('#f-pw').reset();$('#pwdlg').showModal()}});
$('#pw-cancel').onclick=()=>$('#pwdlg').close();
$('#f-pw').addEventListener('submit',async e=>{e.preventDefault();if($('#pw-new').value!==$('#pw-new2').value)return toast('Las contraseñas no coinciden');
  try{await call('cambiarPassword',token,$('#pw-old').value,$('#pw-new').value);$('#pwdlg').close();toast('Contraseña actualizada')}catch(err){toast(err.message)}});
