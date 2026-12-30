/* Módulo Cobros: vista Gráfica (barras, líneas, circular), estilo Odoo. Usa los mismos filtros que la tabla.
   Nunca suma monedas distintas: hay un gráfico por moneda. No se descarga. */
(function(){
const MED={saldo:['Saldo por cobrar',r=>r.saldo],monto:['Monto',r=>r.monto],cobrado:['Cobrado',r=>r.cobrado],n:['Cantidad de registros',()=>1]};
const DIM={prov:['Proveedor',r=>r.prov],mes:['Mes',r=>(r.fecha||'').slice(0,7)],concepto:['Tipo de pendiente',r=>r.concepto],estado:['Estado',r=>r.estado],area:['Área',r=>r.area],resp:['Responsable',r=>r.resp],forma:['Forma de cobro',r=>r.forma]};
const SEP={'':'Nada',estado:'Estado',area:'Área'};
const CE={Pendiente:'#d9660f',Parcial:'#1f9ed1',Cobrado:'#1c7f55'},CAT=['#0a6f97','#e08a00','#7a4fc0','#17a077','#a8325e'],GRIS='#8b969c',UNO='#0a6f97';
const G={on:0,t:'bar',m:'saldo',d:'prov',s:''};
try{const x=JSON.parse(localStorage.getItem('rb-graf')||'{}');if(MED[x.m])G.m=x.m;if(DIM[x.d])G.d=x.d;if(x.s in SEP)G.s=x.s;if(['bar','line','pie'].includes(x.t))G.t=x.t;G.on=x.on?1:0}catch(_){}
const guarda=()=>{try{localStorage.setItem('rb-graf',JSON.stringify(G))}catch(_){}};
const op=(id,o)=>{$(id).innerHTML=Object.entries(o).map(([k,v])=>`<option value="${k}">${esc(Array.isArray(v)?v[0]:v)}</option>`).join('')};
op('#gf-med',MED);op('#gf-dim',DIM);op('#gf-sep',SEP);
const nomD=(d,k)=>k==='—'?'Sin '+DIM[d][0].toLowerCase():d==='mes'?mesLab(k):k;
/* cada dato: moneda, grupo, serie y valor. Cobrado por mes usa la fecha del pago, igual que la card Cobrado */
function datos(){
  const fe=$('#c-est').value,porPago=G.m==='cobrado'&&G.d==='mes',dim=DIM[G.d][1],sep=G.s?DIM[G.s][1]:null,o=[];
  const base=r=>r.enCobro&&pasaEstado(r,fe);
  if(porPago){for(const r of rows)if(base(r)&&(!S.prov||r.prov===S.prov)&&(!S.mon||r.moneda===S.mon))for(const p of r.pagos){const f=p.fecha||'';if((!S.anio||f.slice(0,4)===S.anio)&&(!S.mes||f.slice(5,7)===S.mes)&&+p.monto)o.push({mon:r.moneda,g:f.slice(0,7)||'—',s:sep?sep(r)||'—':'',v:+p.monto})}}
  else for(const r of rows)if(base(r)&&slice(r)){const v=MED[G.m][1](r);if(v)o.push({mon:G.m==='n'?'':r.moneda,g:dim(r)||'—',s:sep?sep(r)||'—':'',v})}
  return o}
const corto=n=>n>=1e6?(n/1e6).toLocaleString('es-PE',{maximumFractionDigits:1})+' M':n>=1e4?Math.round(n/1e3)+' mil':n.toLocaleString('es-PE',{maximumFractionDigits:n<10?1:0});
const val=(v,m)=>G.m==='n'?v.toLocaleString('es-PE'):fmt(v,m);
const techo=m=>{const p=10**Math.floor(Math.log10(m||1));return [1,2,2.5,5,10].map(k=>k*p).find(k=>k>=m)||m};
const sigue=k=>{const[y,m]=k.split('-').map(Number);return m===12?(y+1)+'-01':y+'-'+String(m+1).padStart(2,'0')};
/* grupos ordenados: meses en orden (con los vacíos), estados en orden fijo, lo demás de mayor a menor */
function agrupa(l){const m=new Map();for(const x of l){const g=m.get(x.g)||{k:x.g,v:0,s:{}};g.v=r2(g.v+x.v);g.s[x.s]=r2((g.s[x.s]||0)+x.v);m.set(x.g,g)}
  let a=[...m.values()];
  if(G.d==='mes'){const ks=a.map(x=>x.k).filter(k=>k!=='—').sort();a=a.filter(x=>x.k==='—');const r=[];if(ks.length)for(let k=ks[0];k<=ks[ks.length-1]&&r.length<60;k=sigue(k))r.push(m.get(k)||{k,v:0,s:{}});return r.concat(a)}
  if(G.d==='estado')return Object.keys(CE).filter(k=>m.has(k)).map(k=>m.get(k));
  return a.sort((x,y)=>y.v-x.v)}
/* el color sigue al valor, no a su puesto: el orden de series sale de todos los registros en Cobros */
function series(){if(!G.s)return[{k:'',n:MED[G.m][0],c:UNO}];
  if(G.s==='estado')return Object.keys(CE).map(k=>({k,n:k,c:CE[k]}));
  return [...new Set(rows.filter(r=>r.enCobro).map(r=>DIM[G.s][1](r)||'—'))].sort().map((k,i)=>({k,n:nomD(G.s,k),c:CAT[i]||GRIS}))}
const tip=t=>`data-tip="${esc(t)}" tabindex="0" role="img" aria-label="${esc(t)}"`;
const txt=(g,m,s)=>nomD(G.d,g.k)+(s?' · '+s.n:'')+'\n'+val(s?g.s[s.k]:g.v,m);
function barrasH(a,m,ss){const mx=Math.max(...a.map(g=>g.v));
  return `<div class="gf-h">${a.map(g=>`<div class="gf-f"><span class="gf-n" title="${esc(nomD(G.d,g.k))}">${esc(nomD(G.d,g.k))}</span><span class="gf-p"><span class="gf-b" style="width:${Math.max(g.v/mx*100,.4)}%">${ss.filter(s=>g.s[s.k]).map(s=>`<i style="flex:${g.s[s.k]};background:${G.s===''&&G.d==='estado'?CE[g.k]:s.c}" ${tip(txt(g,m,G.s?s:null))}></i>`).join('')}</span><b>${esc(val(g.v,m))}</b></span></div>`).join('')}</div>`}
function ejeV(a,m,ss,w){const H=270,L=62,R=16,T=22,B=30,mx=techo(Math.max(...a.map(g=>g.v),1)),pw=w-L-R,ph=H-T-B,y=v=>T+ph-v/mx*ph,bw=pw/a.length,x=i=>L+bw*(i+.5);
  let h='';for(const k of[0,.25,.5,.75,1])h+=`<line x1="${L}" x2="${w-R}" y1="${y(mx*k)}" y2="${y(mx*k)}" stroke="${k?'#e6ebee':'#9aa7ae'}"/><text x="${L-8}" y="${y(mx*k)+4}" text-anchor="end">${esc(corto(mx*k))}</text>`;
  const cada=Math.ceil(a.length/Math.floor(pw/52));a.forEach((g,i)=>{if((a.length-1-i)%cada===0)h+=`<text x="${x(i)}" y="${H-9}" text-anchor="middle">${esc(nomD(G.d,g.k))}</text>`});
  const top=a.reduce((p,g,i)=>g.v>a[p].v?i:p,0);
  if(G.t==='bar'){const an=Math.min(24,bw*.7);a.forEach((g,i)=>{let ac=0;const vs=ss.filter(s=>g.s[s.k]);vs.forEach((s,j)=>{const y0=y(ac),y1=y(ac+=g.s[s.k]),ult=j===vs.length-1,hh=Math.max(y0-y1-(ult?0:2),1),rr=ult?Math.min(4,hh,an/2):0,X=x(i)-an/2,Y=y0-hh;
      h+=`<path d="M${X} ${y0}V${Y+rr}q0 ${-rr} ${rr} ${-rr}H${X+an-rr}q${rr} 0 ${rr} ${rr}V${y0}z" fill="${s.c}" ${tip(txt(g,m,G.s?s:null))}/>`})});
    h+=`<text class="v" x="${x(top)}" y="${y(a[top].v)-7}" text-anchor="middle">${esc(G.m==='n'?a[top].v:corto(a[top].v))}</text>`}
  else for(const s of ss){const v=a.map(g=>G.s?g.s[s.k]||0:g.v);if(!v.some(Boolean))continue;
    h+=`<polyline fill="none" stroke="${s.c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${v.map((q,i)=>x(i)+','+y(q)).join(' ')}"/>`+v.map((q,i)=>`<g ${tip(nomD(G.d,a[i].k)+(G.s?' · '+s.n:'')+'\n'+val(q,m))}><circle cx="${x(i)}" cy="${y(q)}" r="13" fill="transparent"/><circle cx="${x(i)}" cy="${y(q)}" r="4.5" fill="${s.c}" stroke="#fff" stroke-width="2"/></g>`).join('')}
  return `<svg class="gf-svg" viewBox="0 0 ${w} ${H}" width="${w}" height="${H}">${h}</svg>`}
function circular(a,m){a=a.filter(g=>g.v>0);const t=r2(a.reduce((x,g)=>x+g.v,0));
  let l=a.slice().sort((x,y)=>y.v-x.v);if(G.d!=='estado'&&l.length>5){const o=l.slice(4);l=l.slice(0,4).concat({k:null,v:r2(o.reduce((x,g)=>x+g.v,0)),n:o.length})}
  const C=2*Math.PI*70,col=(g,i)=>g.k===null?GRIS:G.d==='estado'?CE[g.k]:CAT[i],nom=g=>g.k===null?`Otros (${g.n})`:nomD(G.d,g.k),pc=v=>{const p=v/t*100;return p<1?'<1%':Math.round(p)+'%'};let ac=0;
  return `<div class="gf-c"><svg viewBox="0 0 200 200" width="200" height="200">${l.map((g,i)=>{const d=g.v/t*C,gap=l.length>1&&d>4?2:0,h=`<circle cx="100" cy="100" r="70" fill="none" stroke="${col(g,i)}" stroke-width="34" stroke-dasharray="${d-gap} ${C-d+gap}" stroke-dashoffset="${-ac}" transform="rotate(-90 100 100)" ${tip(nom(g)+'\n'+val(g.v,m)+' · '+pc(g.v))}/>`;ac+=d;return h}).join('')}</svg>
    <ul>${l.map((g,i)=>`<li><i style="background:${col(g,i)}"></i><span title="${esc(nom(g))}">${esc(nom(g))}</span><b>${esc(val(g.v,m))}</b><em>${pc(g.v)}</em></li>`).join('')}</ul></div>`}
function pinta(){
  $('#c-lista').hidden=!!G.on;$('#c-graf').hidden=!G.on;$('#cv-lista').setAttribute('aria-pressed',!G.on);$('#cv-graf').setAttribute('aria-pressed',!!G.on);
  if(!G.on||$('#v-cobros').hidden)return;
  for(const b of document.querySelectorAll('[data-gt]'))b.setAttribute('aria-pressed',b.dataset.gt===G.t);
  $('#gf-med').value=G.m;$('#gf-dim').value=G.d;$('#gf-sep').value=G.s;$('#gf-dim').disabled=G.t==='line';$('#gf-sep-l').hidden=G.t==='pie';
  const l=datos(),ord=monList(),ms=[...new Set(l.map(x=>x.mon))].sort((a,b)=>(ord.indexOf(a)+99)%99-(ord.indexOf(b)+99)%99),ss=series(),w=Math.max(300,Math.floor($('#gf-out').clientWidth));
  $('#gf-out').innerHTML=ms.map(m=>{const lm=l.filter(x=>x.mon===m),a=agrupa(lm),usa=ss.filter(s=>lm.some(x=>x.s===s.k)),tot=r2(lm.reduce((x,y)=>x+y.v,0));
    return `<section class="gf-m"><h3>${esc(MED[G.m][0])}${m?' en '+esc(((MONN[m]||(ST.catalogos.monedas||[]).find(x=>x.codigo===m)?.nombre||m)+'').toLowerCase()):''} por ${esc(DIM[G.d][0].toLowerCase())} <b>${esc(val(tot,m))}</b></h3>`+
      (G.t!=='pie'&&G.s?`<div class="gf-l">${usa.map(s=>`<span><i style="background:${s.c}"></i>${esc(s.n)}</span>`).join('')}</div>`:'')+
      (G.t==='pie'?circular(a,m):G.d==='mes'?ejeV(a,m,usa,w):barrasH(a,m,usa))+'</section>'}).join('')||'<div class="empty">Nada por aquí con estos filtros.</div>';
  $('#gf-nota').textContent=G.m==='cobrado'&&G.d==='mes'?'Por fecha de pago.':G.d==='mes'?'Por fecha de registro.':''}
const pon=o=>{Object.assign(G,o);if(G.t==='line')G.d='mes';if(G.s===G.d)G.s='';guarda();pinta()};
$('#cv-lista').onclick=()=>pon({on:0});$('#cv-graf').onclick=()=>pon({on:1});
for(const b of document.querySelectorAll('[data-gt]'))b.onclick=()=>pon({t:b.dataset.gt});
$('#gf-med').onchange=e=>pon({m:e.target.value});$('#gf-dim').onchange=e=>pon({d:e.target.value});$('#gf-sep').onchange=e=>pon(e.target.value===G.d?{s:'',d:G.d}:{s:e.target.value});
$('#c-est').addEventListener('change',pinta);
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
