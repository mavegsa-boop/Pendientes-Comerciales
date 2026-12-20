/* Historial lateral (F6), estilo chatter de Odoo */
let selKey=null;
function recOf(k){if(!k||!ST)return null;const i=k.indexOf(':'),t=k.slice(0,i),id=k.slice(i+1);
  if(t==='reporte'){const r=rows.find(x=>x.id===id);return r&&{title:r.prov+' · '+(r.detalle||r.periodo),sub:'Reporte · '+r.concepto+' · '+fmt(r.monto,r.moneda),log:r.log}}
  if(t==='promo'){const p=promos.find(x=>x.id===id);return p&&{title:p.prov+' · '+p.nom,sub:'Promoción · '+fdate(p.desde)+' – '+fdate(p.hasta),log:p.log||[]}}
  if(t==='acuerdo'){const a=acs.find(x=>x.id===id);return a&&{title:a.prov+' · '+(a.mes?mesFolder(a.mes):''),sub:'Acuerdo comercial'+(a.desc?' · '+a.desc:''),log:a.log||[]}}
  if(t==='usuario'){const u=(ST.usuarios||[]).find(x=>x.email===id);return u&&{title:u.nombre,sub:'Usuario · '+u.email,log:u.log||[]}}
  return null}
function markSel(){for(const t of document.querySelectorAll('tr.sel'))t.classList.remove('sel');if(selKey)for(const t of document.querySelectorAll('tr[data-k]'))if(t.dataset.k===selKey)t.classList.add('sel')}
const accHtml=s=>{const m=/^(.*?)\s*\[file:([\w-]+)\]\s*$/.exec(String(s||''));if(!m)return esc(s);const id=m[2];if(!IMG_RE.test(m[1]))return esc(m[1])+` <a href="https://drive.google.com/file/d/${id}/view" target="_blank" rel="noopener">Abrir archivo</a>`;return esc(m[1])+`<a class="thumb" href="#" data-view="${id}"><img data-drv="${id}" alt="" loading="lazy"></a>`};
function renderDrawer(){const r=recOf(selKey);
  if(!r){$('#dr-title').textContent='Sin selección';$('#dr-sub').textContent='Haz clic en una fila de cualquier tabla.';$('#dr-list').innerHTML='';return}
  $('#dr-title').textContent=r.title;$('#dr-sub').textContent=r.sub;
  $('#dr-list').innerHTML=r.log.length?r.log.slice().reverse().map(x=>{const n=(ST.usuarios||[]).find(u=>u.email===x.usuario)?.nombre||(x.usuario===ST.me.email?ST.me.nombre:x.usuario);return `<li><span class="av">${esc(String(n||'?').charAt(0).toUpperCase())}</span><div><div class="who"><b>${esc(n)}</b><span>${esc(tsFmt(x.fecha))}</span></div><div class="what">${accHtml(x.accion)}</div></div></li>`}).join(''):'<li style="display:block" class="note">Sin cambios registrados todavía.</li>'}
function drawer(on){$('#drawer').classList.toggle('open',on);$('#app').classList.toggle('dr',on);if(on)renderDrawer()}
$('#dr-close').onclick=()=>drawer(false);
document.querySelector('main').addEventListener('click',e=>{const tr=e.target.closest('tr[data-k]');if(!tr)return;selKey=tr.dataset.k;markSel();if($('#drawer').classList.contains('open'))renderDrawer()});
addEventListener('keydown',e=>{
  if(e.key==='Escape'&&$('#drawer').classList.contains('open')&&!document.querySelector('dialog[open]')){drawer(false);return}
  if(e.key!=='F6')return;e.preventDefault();
  if($('#dlg').open&&current){selKey='reporte:'+current;$('#dlg').close();current=null;markSel();drawer(true);return}
  if(document.querySelector('dialog[open]'))return;
  if(!selKey&&!$('#drawer').classList.contains('open'))return toast('Haz clic en una fila y presiona F6');
  drawer(!$('#drawer').classList.contains('open'))});
