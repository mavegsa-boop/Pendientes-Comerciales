/* Palabras del chat (hojas Dim_Chat y Chat_Pendientes): tarjeta en Usuarios y configuración.
   Solo aparece si el servidor ya tiene esas hojas. */
(function(){
const sec=$('#v-usuarios');if(!sec)return;
sec.insertAdjacentHTML('beforeend',`<div class="card" id="cha" hidden><h2>Palabras del chat</h2>
  <p class="note" style="margin:4px 0 12px">Lo que escribe la gente y cómo debe entenderlo Mavi. Escribe "ignorar" para que no tome en cuenta la palabra.</p>
  <form id="cha-f" autocomplete="off"><div class="form"><label>Palabra o frase<input id="cha-p" maxlength="80" required></label><label>Significa<input id="cha-s" maxlength="120" required></label></div>
  <p class="note" id="cha-de" hidden></p><div class="actions"><button type="submit">Guardar palabra</button><button type="button" class="ghost" id="cha-x">Limpiar</button></div></form>
  <h3>Preguntas que no entendió</h3><div class="scroll"><table class="stack"><thead><tr><th>Pregunta</th><th class="num">Veces</th><th>Última vez</th><th>Usuario</th><th></th></tr></thead><tbody id="cha-n"></tbody></table></div>
  <h3>Palabras guardadas</h3><div class="scroll"><table class="stack"><thead><tr><th>Palabra</th><th>Significa</th><th></th></tr></thead><tbody id="cha-l"></tbody></table></div></div>`);
let pend=[],de='';const hay=()=>ST&&can('admin')&&Array.isArray(ST.catalogos.chat);
const limpia=()=>{de='';$('#cha-f').reset();$('#cha-de').hidden=true};
function pintaP(){$('#cha-n').innerHTML=pend.map((x,i)=>`<tr><td>${esc(x.pregunta)}</td><td class="num">${esc(x.veces)}</td><td>${esc(tsFmt(x.ultima))}</td><td>${esc(x.usuario)}</td><td class="num"><button type="button" class="ghost sm" data-en="${i}">Enseñar</button> <button type="button" class="ghost sm" data-no="${i}">Descartar</button></td></tr>`).join('')||'<tr><td colspan="5" class="note">Ninguna por ahora.</td></tr>'}
function pinta(){$('#cha').hidden=!hay();if(!hay())return;$('#cha-l').innerHTML=ST.catalogos.chat.map((x,i)=>`<tr><td>${esc(x.palabra)}</td><td>${esc(x.significa)}</td><td class="num"><button type="button" class="ghost sm" data-ed="${i}">Editar</button> <button type="button" class="ghost sm" data-qu="${i}">Quitar</button></td></tr>`).join('')||'<tr><td colspan="3" class="note">Todavía no hay palabras.</td></tr>'}
async function trae(){if(!hay()||sec.hidden)return;try{pend=await rpc('chatPendientes',[token]);pintaP()}catch(e){if(/Sesión vencida/.test(e.message))salir(true);else $('#cha-n').innerHTML='<tr><td colspan="5" class="note">No se pudo cargar la lista.</td></tr>'}}
$('#cha-x').onclick=limpia;
$('#cha-f').onsubmit=async e=>{e.preventDefault();if(await act('guardarPalabraChat',{palabra:$('#cha-p').value,significa:$('#cha-s').value,pregunta:de})){toast('Palabra guardada');limpia();trae()}};
$('#cha').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.en){de=pend[d.en].pregunta;$('#cha-p').value=de;$('#cha-s').value='';$('#cha-de').textContent='Pregunta: '+de+'. Deja solo la palabra que no entendió.';$('#cha-de').hidden=false;$('#cha-p').focus()}
  if(d.ed){const x=ST.catalogos.chat[d.ed];limpia();$('#cha-p').value=x.palabra;$('#cha-s').value=x.significa;$('#cha-s').focus()}
  if(d.no)try{pend=await call('chatDescartar',token,pend[d.no].pregunta);pintaP()}catch(x){toast(x.message)}
  if(d.qu&&await act('quitarPalabraChat',ST.catalogos.chat[d.qu].palabra))toast('Palabra quitada')});
new MutationObserver(trae).observe(sec,{attributes:true,attributeFilter:['hidden']});
alDibujar(pinta);
})();
