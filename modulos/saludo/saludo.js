/* Módulo Saludo: pop up con Mavi que sale una sola vez por persona, solo en el día indicado.
   Para otro saludo cambia la fecha y los textos. Se recuerda en el navegador de cada persona. */
const SALUDO={dia:'2027-01-04',titulo:'¡Feliz Año 2027!',texto:'Empecemos registrando pendientes y generando cobros, equipo Mavegsa.',boton:'¡Empecemos!'};
/* recuerda por persona, en este navegador, qué ya vio. Lo usan el saludo y el paseo */
const visto=(k,pon)=>{const c='rb-'+k+'-'+((ST&&ST.me&&ST.me.email)||'');try{if(pon)localStorage.setItem(c,'1');return!!localStorage.getItem(c)}catch(x){if(pon)visto.m[c]=1;return!!visto.m[c]}};visto.m={};
function verSaludo(){
  const d=$('#saldlg');if(d.open)return;
  $('#sal-t').textContent=SALUDO.titulo;$('#sal-p').textContent=SALUDO.texto;$('#sal-ok').textContent=SALUDO.boton;
  d.querySelector('.sal-mavi').innerHTML=mavi();
  /* fuegos artificiales: 4 estallidos de 14 chispas con los colores de la marca */
  const col=['#f9a11b','#0daddf','#ffffff','#ffd07a'];
  d.querySelector('.sal-cielo').innerHTML=[[16,30,0],[82,24,.7],[33,14,1.4],[68,46,2.1]].map(([x,y,t],i)=>`<span style="left:${x}%;top:${y}%;--t:${t}s">${Array.from({length:14},(_,k)=>`<i style="--a:${k*360/14}deg;--c:${col[(i+k%2)%4]}"></i>`).join('')}</span>`).join('');
  d.showModal()}
$('#sal-ok').onclick=()=>$('#saldlg').close();
alEntrar(()=>{if(today()!==SALUDO.dia||visto('saludo-'+SALUDO.dia))return;visto('saludo-'+SALUDO.dia,1);verSaludo()});
