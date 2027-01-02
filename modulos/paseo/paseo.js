/* Módulo Paseo: recorrido guiado la primera vez que una persona entra. Los textos están en pasos.js.
   Se repite desde el menú del usuario, en "Ver el paseo". */
const PASEO=(function(){
const P=$('#paseo'),G=$('#ps-globo'),L=$('#ps-luz'),F=$('#ps-fl');let l=[],i=0,vista='',reloj=0,foco=null,ult='';
const seVe=e=>!!e&&!e.hidden&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
const busca1=s=>s?[...document.querySelectorAll(s)].find(seVe):null;
const blanco=p=>innerWidth<700&&busca1(p.chico)||busca1(p.en)||busca1(p.otro);
const aqui=()=>VIEWS.find(v=>!$('#v-'+v).hidden)||'overview';
/* recorre los módulos una vez, sin que se note, para dejar solo los pasos que esta persona verá */
function arma(){return PASOS.filter(p=>{if(p.v&&!ok(p.v)||p.si&&!p.si())return false;if(!p.en)return true;if(p.v&&aqui()!==p.v)go(p.v);return!!blanco(p)})}
function inicia(){if(!P.hidden||!ST)return;if(typeof drawer==='function')drawer(false);$('#me').open=false;const x=$('#ch-x');if(!$('#ch-pan').hidden)x.click();
  vista=aqui();foco=document.activeElement;P.hidden=false;P.classList.add('arma');l=arma();i=0;if(!$('#ps-mv').firstChild)$('#ps-mv').innerHTML=mavi();P.classList.remove('arma');paso();reloj=setInterval(()=>pinta(),250)}
function cierra(){clearInterval(reloj);P.hidden=true;visto('paseo',1);go(ok(vista)?vista:aqui());scrollTo(0,0);sinCorrer();if(foco&&foco.isConnected)foco.focus({preventScroll:true})}
const sinCorrer=()=>document.querySelectorAll('main .scroll').forEach(x=>x.scrollLeft=0);
function paso(){const p=l[i];const donde=p.v||vista;if(aqui()!==donde)go(donde);if(!p.v){scrollTo(0,0);sinCorrer()}
  $('#ps-m').textContent=p.m;$('#ps-t').textContent=p.t;$('#ps-d').textContent=p.d;$('#ps-n').textContent=i?`${i} de ${l.length-1}`:'';
  P.querySelector('.ps-av i').style.width=i/(l.length-1)*100+'%';$('#ps-at').hidden=!i;$('#ps-no').hidden=i===l.length-1;$('#ps-sg').textContent=!i?'Empezar':i===l.length-1?'Terminar':'Siguiente';
  const e=blanco(p);if(e){const r=e.getBoundingClientRect();if(!e.closest('aside')&&(r.top<70||r.bottom>innerHeight-70))e.scrollIntoView({block:'center',inline:'nearest'});else if(r.left<0||r.right>innerWidth)e.scrollIntoView({block:'nearest',inline:'center'})}
  /* pantalla baja: si el globo no entra ni arriba ni abajo, sube lo señalado hasta quedar bajo el menú */
  if(e&&!e.closest('aside')&&innerWidth<=860){const r=e.getBoundingClientRect(),h=G.offsetHeight+80;if(r.top<h&&innerHeight-r.bottom<h)scrollBy(0,r.top-76)}
  ult='';pinta(1);$('#ps-sg').focus({preventScroll:true})}
/* coloca el hueco, el globo donde haya más sitio y la flecha entre los dos */
function pinta(nuevo){const p=l[i],e=blanco(p),W=innerWidth,H=innerHeight,g={w:G.offsetWidth,h:G.offsetHeight};
  P.classList.toggle('centro',!e);
  if(!e){const k='c'+W+H+g.h;if(k===ult)return;ult=k;G.style.transform=`translate(${(W-g.w)/2}px,${(H-g.h)/2}px)`;L.style.cssText=`left:${W/2}px;top:${H/2}px;width:0;height:0`;return}
  const r=e.getBoundingClientRect(),m=6,b={x:Math.max(4,r.left-m),y:Math.max(4,r.top-m)};b.w=Math.min(W-4,r.right+m)-b.x;b.h=Math.min(H-4,r.bottom+m)-b.y;
  const k=[b.x,b.y,b.w,b.h,W,H,g.h].map(Math.round).join();if(k===ult)return;ult=k;
  L.style.cssText=`left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px`;
  const cx=b.x+b.w/2,cy=b.y+b.h/2,S=W<700?58:84,en=(v,a,z)=>Math.max(a,Math.min(v,Math.max(a,z))),lados={der:W-b.x-b.w-S-g.w-12,izq:b.x-S-g.w-12,aba:H-b.y-b.h-S-g.h-12,arr:b.y-S-g.h-12};
  const lado=['aba','der','izq','arr'].find(x=>lados[x]>=0&&(x!=='aba'||b.w<W*.9||1)&&!(x==='aba'&&b.x<90&&lados.der>=0))||Object.keys(lados).sort((x,y)=>lados[y]-lados[x])[0];
  let x,y,a,z,c;
  if(lado==='der'||lado==='izq'){x=lado==='der'?b.x+b.w+S:b.x-S-g.w;y=en(cy-g.h/2+46,12,H-g.h-12);x=en(x,12,W-g.w-12);
    a=[lado==='der'?x-6:x+g.w+6,en(cy+46,y+26,y+g.h-26)];z=[lado==='der'?b.x+b.w+9:b.x-9,cy];c=[(a[0]+z[0])/2,a[1]+(a[1]>=z[1]?26:-26)]}
  else{y=lado==='aba'?b.y+b.h+S:b.y-S-g.h;y=en(y,12,H-g.h-12);x=en(cx-g.w/2+(cx<W/2?70:-70),12,W-g.w-12);const tx=en(cx,b.x+12,b.x+b.w-12);
    a=[en(tx+(x+g.w/2>tx?56:-56),x+26,x+g.w-26),lado==='aba'?y-6:y+g.h+6];z=[tx,lado==='aba'?b.y+b.h+9:b.y-9];c=[a[0],(a[1]*.35+z[1]*.65)]}
  G.style.transform=`translate(${x}px,${y}px)`;
  const ln=F.querySelector('.l'),pt=F.querySelector('.p');ln.setAttribute('d',`M${a}Q${c} ${z}`);const n=ln.getTotalLength();ln.style.setProperty('--n',n);
  const an=Math.atan2(z[1]-c[1],z[0]-c[0])*180/Math.PI;pt.setAttribute('transform',`translate(${z}) rotate(${an})`);
  const d=Math.PI/180*an;F.style.setProperty('--dx',-Math.cos(d)*7+'px');F.style.setProperty('--dy',-Math.sin(d)*7+'px');
  if(nuevo){F.classList.remove('va');void F.getBoundingClientRect();F.classList.add('va')}}
const mueve=d=>{if(i+d<0)return;if(i+d>=l.length)return cierra();i+=d;paso()};
$('#ps-sg').onclick=()=>mueve(1);$('#ps-at').onclick=()=>mueve(-1);$('#ps-no').onclick=cierra;
addEventListener('resize',()=>{if(!P.hidden)pinta()});addEventListener('scroll',()=>{if(!P.hidden)pinta()},true);
/* teclado: flechas para avanzar o volver, Esc para salir. Tab se queda dentro del globo */
document.addEventListener('keydown',e=>{if(P.hidden)return;const k=e.key;
  if(k==='Escape'||k==='ArrowRight'||k==='ArrowLeft'){e.preventDefault();e.stopImmediatePropagation();k==='Escape'?cierra():mueve(k==='ArrowRight'?1:-1)}
  else if(k==='Tab'){const b=[...G.querySelectorAll('button')].filter(seVe),n=b.indexOf(document.activeElement);e.preventDefault();b[(n+(e.shiftKey?-1:1)+b.length)%b.length].focus()}
  else if(k==='F6'||(e.ctrlKey||e.metaKey)&&/^[zcv]$/i.test(k)){e.preventDefault();e.stopImmediatePropagation()}},true);
$('#me').addEventListener('click',e=>{if(e.target.id==='ps-ver')inicia()});
/* primera vez: espera a que se cierre el saludo o el aviso de novedades */
function primera(){if(visto('paseo'))return;const d=document.querySelector('dialog[open]');if(d)d.addEventListener('close',()=>setTimeout(primera,250),{once:true});else if($('#login').hidden)inicia()}
alEntrar(()=>setTimeout(primera,300));
/* si la sesión termina durante el paseo, se cierra sin darlo por visto */
new MutationObserver(()=>{if(!$('#login').hidden&&!P.hidden){clearInterval(reloj);P.hidden=true}}).observe($('#login'),{attributes:true,attributeFilter:['hidden']});
return{inicia}})();
