/* Módulo Reportes: vista Gráfica (barras, líneas, circular), estilo Odoo.
   Dibuja el mismo armado de la tabla dinámica (REP.P): filas = grupos, columnas = series, con los mismos valores.
   Cambiar algo aquí cambia la tabla, y al revés. Nunca suma monedas distintas: hay un gráfico por moneda. */
(function(){
const {DIM,VAL}=REP;
const CE={Pendiente:'#d9660f',Parcial:'#1f9ed1',Cobrado:'#1c7f55'},CAT=['#0a6f97','#e08a00','#7a4fc0','#17a077','#a8325e','#5b7fe0','#8a6a00','#d957a8'],GRIS='#8b969c',UNO='#0a6f97';
/* propio de la gráfica: si está abierta, el tipo y cuál de las medidas de la tabla se dibuja */
const G={on:0,t:'bar',m:''};
try{const x=JSON.parse(localStorage.getItem('rb-rep-graf')||'{}');if(['bar','line','pie'].includes(x.t))G.t=x.t;if(VAL[x.m])G.m=x.m;G.on=x.on?1:0}catch(_){}
const guarda=()=>{try{localStorage.setItem('rb-rep-graf',JSON.stringify(G))}catch(_){}};
const op=(id,o,v)=>{$(id).innerHTML=o.map(([k,t])=>`<option value="${esc(k)}">${esc(t)}</option>`).join('');$(id).value=v};
const min=s=>/^(F0|NC)/.test(s)?s:s.toLowerCase(),esMes=d=>d==='mreg'||d==='mpag';
/* grupos que se ven en la tabla: los cerrados y los del último nivel abierto, con su ruta "Proveedor / Tipo" */
const hojasDe=(nd,ruta=[])=>nd.h.length?nd.h.flatMap(h=>hojasDe(h,[...ruta,h.t])):[{k:nd.id.split(REP.SEP).pop(),n:ruta.join(' / ')||'Total',fs:nd.fs}];
const hondo=nd=>nd.h.length?1+Math.max(...nd.h.map(hondo)):0;
const nomEje=(ds,nd)=>ds.slice(0,hondo(nd)).map(d=>DIM[d].n).join(' / ');
/* arma los datos de una moneda: [{k,n,v,s:{serie:valor}}] y las series */
function datos(T,m){
  const P=REP.P,de=fs=>m?fs.filter(x=>x.r.moneda===m):fs,val=fs=>VAL[G.m].f(fs,m),nf=hondo(T.F),nc=G.m==='pct'?0:hondo(T.C),d=nf===1?P.filas[0]:'';
  let a=hojasDe(T.F).map(h=>({k:h.k,n:h.n,fs:de(h.fs)})).filter(h=>h.fs.length).map(h=>({...h,v:val(h.fs),s:{}})),ss=[{k:'',n:VAL[G.m].n,c:UNO}];
  if(nc){const hs=hojasDe(T.C);let l=hs.map((h,i)=>({k:String(i),n:h.n,x:new Set(h.fs),c:hs.length<=CAT.length&&!(nc===1&&P.cols[0]==='est')?CAT[i]:''})); /* pocas series: mismo color en todas las monedas */
    for(const s of l)for(const g of a)s.v=(s.v||0)+(g.s[s.k]=val(g.fs.filter(x=>s.x.has(x)))||0);
    l=l.filter(s=>s.v);const est=nc===1&&P.cols[0]==='est';
    /* más de 8 series: las menores van juntas en Otros */
    if(!est&&l.length>CAT.length+1){const ch=[...l].sort((x,y)=>y.v-x.v).slice(CAT.length),q=new Set(ch);l=l.filter(s=>!q.has(s));for(const g of a)g.s.otros=r2(ch.reduce((t,s)=>t+g.s[s.k],0));l.push({k:'otros',n:`Otros (${ch.length})`,c:GRIS})}
    ss=l.map((s,i)=>({k:s.k,n:s.n,c:s.c||(est?CE[s.n]:CAT[i]||GRIS)}))}
  a=a.filter(g=>g.v||Object.values(g.s).some(Boolean));
  /* orden: el de la tabla si se ordenó o si hay niveles; meses y estados en su orden; lo demás de mayor a menor */
  if(!P.ord){
    if(esMes(d)){const con=a.filter(g=>/^\d/.test(g.k)),sin=a.filter(g=>!/^\d/.test(g.k)),M=new Map(con.map(g=>[g.k,g])),r=[];if(con.length)for(let k=con[0].k;k<=con[con.length-1].k&&r.length<60;k=sigue(k))r.push(M.get(k)||{k,n:DIM[d].t(k),v:0,s:{}});a=r.concat(sin)}
    else if(d&&!DIM[d].cr&&d!=='est')a.sort((x,y)=>y.v-x.v)}
  return{a,ss,ser:nc>0,tot:val(de(T.fs)),est:d==='est',mes:esMes(d)&&!P.ord}}
const corto=n=>n>=1e6?(n/1e6).toLocaleString('es-PE',{maximumFractionDigits:1})+' M':n>=1e4?Math.round(n/1e3)+' mil':n.toLocaleString('es-PE',{maximumFractionDigits:n<10?1:0});
const val=(v,m)=>G.m==='pct'?(v*100).toLocaleString('es-PE',{maximumFractionDigits:1})+'%':m?fmt(v,m):v.toLocaleString('es-PE');
const ejeT=v=>G.m==='pct'?Math.round(v*100)+'%':corto(v);
const techo=m=>{const p=10**Math.floor(Math.log10(m||1));return [1,2,2.5,5,10].map(k=>k*p).find(k=>k>=m)||m};
const sigue=k=>{const[y,m]=k.split('-').map(Number);return m===12?(y+1)+'-01':y+'-'+String(m+1).padStart(2,'0')};
const tip=t=>`data-tip="${esc(t)}" tabindex="0" role="img" aria-label="${esc(t)}"`;
const txt=(g,m,s)=>g.n+(s?' · '+s.n:'')+'\n'+val(s?g.s[s.k]:g.v,m);
function barrasH({a,ss,ser,est},m){const mx=Math.max(...a.map(g=>g.v),1e-9);
  return `<div class="gf-h">${a.map(g=>`<div class="gf-f"><span class="gf-n" title="${esc(g.n)}">${esc(g.n)}</span><span class="gf-p"><span class="gf-b" style="width:${Math.min(100,Math.max(g.v/mx*100,.4))}%">${(ser?ss.filter(s=>g.s[s.k]):ss).map(s=>`<i style="flex:${ser?g.s[s.k]:1};background:${!ser&&est?CE[g.n]:s.c}" ${tip(txt(g,m,ser?s:null))}></i>`).join('')}</span><b>${esc(val(g.v,m))}</b></span></div>`).join('')}</div>`}
/* barras verticales por mes, o líneas de cualquier grupo */
function ejeV({a,ss,ser,mes},m,an0){const H=270,L=62,R=16,T=22,B=30,li=G.t==='line',w=mes?an0:Math.max(an0,L+R+a.length*(li?64:52)),mx=techo(Math.max(...a.map(g=>li&&ser?Math.max(0,...ss.map(s=>g.s[s.k]||0)):g.v),G.m==='pct'?.01:1)),pw=w-L-R,ph=H-T-B,y=v=>T+ph-v/mx*ph,bw=pw/a.length,x=i=>L+bw*(i+.5);
  let h='';for(const k of[0,.25,.5,.75,1])h+=`<line x1="${L}" x2="${w-R}" y1="${y(mx*k)}" y2="${y(mx*k)}" stroke="${k?'#e6ebee':'#9aa7ae'}"/><text x="${L-8}" y="${y(mx*k)+4}" text-anchor="end">${esc(ejeT(mx*k))}</text>`;
  const cada=mes?Math.ceil(a.length/Math.max(1,Math.floor(pw/52))):1,cabe=Math.max(6,Math.floor(bw/6.4)),cor=t=>t.length>cabe?t.slice(0,cabe-1)+'…':t;a.forEach((g,i)=>{if((a.length-1-i)%cada===0)h+=`<text x="${x(i)}" y="${H-9}" text-anchor="middle">${esc(mes?g.n:cor(g.n))}</text>`});
  const top=a.reduce((p,g,i)=>g.v>a[p].v?i:p,0);
  if(!li){const an=Math.min(24,bw*.7);a.forEach((g,i)=>{let ac=0;const vs=ser?ss.filter(s=>g.s[s.k]):g.v?ss:[];vs.forEach((s,j)=>{const v=ser?g.s[s.k]:g.v,y0=y(ac),y1=y(ac+=v),ult=j===vs.length-1,hh=Math.max(y0-y1-(ult?0:2),1),rr=ult?Math.min(4,hh,an/2):0,X=x(i)-an/2,Y=y0-hh;
      h+=`<path d="M${X} ${y0}V${Y+rr}q0 ${-rr} ${rr} ${-rr}H${X+an-rr}q${rr} 0 ${rr} ${rr}V${y0}z" fill="${s.c}" ${tip(txt(g,m,ser?s:null))}/>`})});
    h+=`<text class="v" x="${x(top)}" y="${y(a[top].v)-7}" text-anchor="middle">${esc(ejeT(a[top].v))}</text>`}
  else for(const s of ss){const v=a.map(g=>ser?g.s[s.k]||0:g.v);
    h+=`<polyline fill="none" stroke="${s.c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${v.map((q,i)=>x(i)+','+y(q)).join(' ')}"/>`+v.map((q,i)=>`<g ${tip(a[i].n+(ser?' · '+s.n:'')+'\n'+val(q,m))}><circle cx="${x(i)}" cy="${y(q)}" r="13" fill="transparent"/><circle cx="${x(i)}" cy="${y(q)}" r="4.5" fill="${s.c}" stroke="#fff" stroke-width="2"/></g>`).join('')}
  return `<div class="gf-x"><svg class="gf-svg" viewBox="0 0 ${w} ${H}" width="${w}" height="${H}">${h}</svg></div>`}
function circular({a,est},m){a=a.filter(g=>g.v>0);const t=r2(a.reduce((x,g)=>x+g.v,0));
  let l=a.slice().sort((x,y)=>y.v-x.v);if(!l.length)return'<div class="empty">Nada por aquí con estos filtros.</div>';if(!est&&l.length>5){const o=l.slice(4);l=l.slice(0,4).concat({k:null,v:r2(o.reduce((x,g)=>x+g.v,0)),n:`Otros (${o.length})`})}
  const C=2*Math.PI*70,col=(g,i)=>g.k===null?GRIS:est?CE[g.n]:CAT[i],nom=g=>g.n,pc=v=>{const p=v/t*100;return p<1?'<1%':Math.round(p)+'%'};let ac=0;
  return `<div class="gf-c"><svg viewBox="0 0 200 200" width="200" height="200">${l.map((g,i)=>{const d=g.v/t*C,gap=l.length>1&&d>4?2:0,h=`<circle cx="100" cy="100" r="70" fill="none" stroke="${col(g,i)}" stroke-width="34" stroke-dasharray="${d-gap} ${C-d+gap}" stroke-dashoffset="${-ac}" transform="rotate(-90 100 100)" ${tip(nom(g)+'\n'+val(g.v,m)+' · '+pc(g.v))}/>`;ac+=d;return h}).join('')}</svg>
    <ul>${l.map((g,i)=>`<li><i style="background:${col(g,i)}"></i><span title="${esc(nom(g))}">${esc(nom(g))}</span><b>${esc(val(g.v,m))}</b><em>${pc(g.v)}</em></li>`).join('')}</ul></div>`}
function pinta(){
  $('#v-reportes').classList.toggle('graf',!!G.on);$('#rp-graf').hidden=!G.on;$('#rv-tabla').setAttribute('aria-pressed',!G.on);$('#rv-graf').setAttribute('aria-pressed',!!G.on);
  if(!G.on||$('#v-reportes').hidden)return;
  for(const b of document.querySelectorAll('[data-gt]'))b.setAttribute('aria-pressed',b.dataset.gt===G.t);
  const P=REP.P,T=REP.calcula(),out=$('#gf-out'),nf=hondo(T.F),nc=hondo(T.C),vac=t=>{out.innerHTML=`<div class="empty">${t}</div>`;$('#gf-nota').textContent=''};
  if(!P.vals.includes(G.m))G.m=P.vals[0]||'sal';
  const campos=Object.keys(DIM).map(d=>[d,DIM[d].n]),lista=(id,ds,nd,n,nada)=>op(id,[...(n>1?[['*',nomEje(ds,nd)]]:[]),['',nada],...campos],n>1?'*':n?ds[0]:'');
  op('#gf-med',Object.keys(VAL).map(v=>[v,VAL[v].n]),G.m);lista('#gf-dim',P.filas,T.F,nf,'Nada (total)');lista('#gf-sep',P.cols,T.C,nc,'Nada');
  if(!P.vals.length)return vac('Elige una medida.');if(!T.fs.length)return vac('Nada por aquí con estos filtros.');
  const pie=G.t==='pie'&&G.m!=='pct',w=Math.max(300,Math.floor(out.clientWidth)),mons=VAL[G.m].m?REP.ord().filter(m=>T.fs.some(x=>x.r.moneda===m)):[''],por=nf?' por '+nomEje(P.filas,T.F).split(' / ').map(min).join(' / '):'';
  $('#gf-sep-l').hidden=pie||G.m==='pct';
  out.innerHTML=mons.map(m=>{const D=datos(T,m);if(!D.a.length)return'';const usa=D.ser?D.ss.filter(s=>D.a.some(g=>g.s[s.k])):D.ss;D.ss=usa;
    return `<section class="gf-m"><h3>${esc(VAL[G.m].n)}${m?' en '+esc(((MONN[m]||(ST.catalogos.monedas||[]).find(x=>x.codigo===m)?.nombre||m)+'').toLowerCase()):''}${esc(por)} <b>${esc(val(D.tot,m))}</b></h3>`+
      (!pie&&D.ser?`<div class="gf-l">${usa.map(s=>`<span><i style="background:${s.c}"></i>${esc(s.n)}</span>`).join('')}</div>`:'')+
      (pie?circular(D,m):G.t==='line'||D.mes?ejeV(D,m,w):barrasH(D,m))+'</section>'}).join('')||'<div class="empty">Nada por aquí con estos filtros.</div>';
  $('#gf-nota').textContent=G.t==='pie'&&!pie?'El % cobrado se ve en barras: no se reparte en una circular.':pie&&nc?'La circular muestra solo las filas de la tabla. Las columnas se ven en barras o líneas.':''}
const pon=o=>{Object.assign(G,o);guarda();pinta()};
$('#rv-tabla').onclick=()=>{pon({on:0});REP.tabla()};$('#rv-graf').onclick=()=>pon({on:1});
for(const b of document.querySelectorAll('[data-gt]'))b.onclick=()=>pon({t:b.dataset.gt});
/* los selectores cambian el armado de la tabla; REP vuelve a dibujar las dos vistas */
$('#gf-med').onchange=e=>{const v=e.target.value,de=G.m;G.m=v;guarda();REP.P.vals.includes(v)?pinta():REP.medida(de,v)};
$('#gf-dim').onchange=e=>{if(e.target.value!=='*')REP.campo('f',e.target.value)};$('#gf-sep').onchange=e=>{if(e.target.value!=='*')REP.campo('c',e.target.value)};
$('#c-est').addEventListener('change',pinta);REP.alCambiar=pinta;
/* detalle al pasar el mouse, tocar o enfocar */
const tt=document.createElement('div');tt.className='gf-tip';tt.hidden=true;document.body.appendChild(tt);
const ver=(el,x,y)=>{const[a,b]=el.dataset.tip.split('\n');tt.innerHTML=`<b>${esc(b)}</b><span>${esc(a)}</span>`;tt.hidden=false;const r=tt.getBoundingClientRect();tt.style.left=Math.max(8,Math.min(x+14,innerWidth-r.width-8))+'px';tt.style.top=Math.max(8,y-r.height-12)+'px'};
$('#gf-out').addEventListener('pointermove',e=>{const el=e.target.closest('[data-tip]');el?ver(el,e.clientX,e.clientY):tt.hidden=true});
$('#gf-out').addEventListener('pointerleave',()=>tt.hidden=true);
$('#gf-out').addEventListener('focusin',e=>{const el=e.target.closest('[data-tip]');if(el){const r=el.getBoundingClientRect();ver(el,r.left+r.width/2,r.top)}});
$('#gf-out').addEventListener('focusout',()=>tt.hidden=true);
let an=0;new ResizeObserver(()=>{const w=$('#gf-out').clientWidth;if(w&&w!==an){an=w;pinta()}}).observe($('#gf-out'));
alDibujar(pinta);
})();
