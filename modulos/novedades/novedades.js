/* Módulo Novedades: avisa los cambios de la app cada vez que alguien inicia sesión.
   Para cambiar el aviso edita NOVEDADES. Con la lista vacía no se muestra nada.
   si: condición opcional (por ejemplo, tener acceso a un módulo). */
const NOVEDADES=[
  {t:'Reportes',d:'Hemos integrado el módulo Reportes para que armes tus tablas dinámicas y las descargues en Excel.',si:()=>ok('reportes')},
  {t:'Cobros parciales',d:'Ahora puedes hacer cobros parciales, pero no puedes excederte del saldo. Si hay un excedente, colócalo en Nota.',si:()=>ok('cobros')}
];
/* alEntrar=true: ingresó con su contraseña. false: la sesión seguía abierta, se muestra una vez por versión */
function verNovedades(alEntrar){
  let v='';try{v=sessionStorage.getItem('rb-nov')||''}catch(x){}
  if(!alEntrar&&v===APP_CONFIG.VERSION)return;
  const l=NOVEDADES.filter(n=>!n.si||n.si());if(!l.length)return;
  $('#nov-list').innerHTML=l.map(n=>`<div style="padding:10px 0;border-top:1px solid var(--line)"><b>${esc(n.t)}</b><div style="font-size:14px;color:var(--mut)">${esc(n.d)}</div></div>`).join('');
  if(!$('#novdlg').open)$('#novdlg').showModal();
  try{sessionStorage.setItem('rb-nov',APP_CONFIG.VERSION)}catch(x){}
}
$('#nov-ok').onclick=()=>$('#novdlg').close();
