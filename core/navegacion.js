/* Menú lateral y navegación entre módulos */
/* menú lateral contraíble: contraído por defecto, recuerda la elección */
for(const a of document.querySelectorAll('nav a'))a.title=a.textContent.trim();
try{if(localStorage.getItem('rb-side')==='open')$('#app').classList.remove('rail')}catch(x){}
$('#burger').onclick=()=>{const m=$('#app').classList.toggle('rail');if(m)$('#me').open=false;try{localStorage.setItem('rb-side',m?'rail':'open')}catch(x){}};
$('#me').addEventListener('toggle',()=>{if($('#me').open&&$('#app').classList.contains('rail')&&innerWidth>860)$('#app').classList.remove('rail')});

/* ---------- routing ---------- */
const VIEWS=['overview','cobros','reportes','promociones','acuerdos','reporte','usuarios'];
function ok(x){return x==='reportes'?mods.includes('reportes'):x==='reporte'?mods.includes('reporte'):x==='usuarios'?can('admin'):x==='registrar'?can('reg'):x==='cobros'?can('pay'):x==='acuerdos'?mods.includes('acuerdos'):x==='promociones'?mods.includes('promociones'):can('view')}
function route(){
  let v=VIEWS.includes(location.hash.slice(1))?location.hash.slice(1):'overview';
  if(!ok(v))v=VIEWS.find(ok)||'overview';
  for(const a of document.querySelectorAll('nav a'))a.hidden=!ok(a.dataset.v);
  for(const s of document.querySelectorAll('main section'))s.hidden=s.id!=='v-'+v;
  for(const a of document.querySelectorAll('nav a'))a.classList.toggle('on',a.dataset.v===v);
  $('#slicers').hidden=v==='registrar'||v==='usuarios'||v==='reporte';
  $('#s-mon').closest('label').hidden=v==='promociones'||v==='acuerdos';
  $('#s-area').closest('label').hidden=v==='promociones'||v==='acuerdos';
  $('#s-req-l').hidden=v!=='promociones'||!can('com');
  $('#s-est-l').hidden=v!=='cobros'&&v!=='reportes';
  $('#s-q-l').hidden=v!=='overview';
  /* segmentadores siempre debajo del título del módulo */
  const sec=$('#v-'+v),hd=sec&&sec.querySelector(':scope>.head');if(hd)hd.after($('#slicers'));
  if(v==='registrar'&&!editing&&!fromPromo)resetForm();
  if(v==='registrar'&&document.getElementById('drawer'))drawer(false);
}
addEventListener('hashchange',()=>{if(ST)route()});
/* clic en el menú: navega sin recargar la página */
document.querySelector('nav').addEventListener('click',e=>{const a=e.target.closest('a[data-v]');if(!a)return;e.preventDefault();go(a.dataset.v)});
function go(v){try{history.replaceState(null,'','#'+v)}catch(x){}location.hash=v;route()}
