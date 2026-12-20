/* Utilidades: selector, escape de texto, fechas, monedas, meses, gift cards */
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const sym={PEN:'S/',USD:'$'},MONN={PEN:'Soles',USD:'Dólares'};
/* monedas desde la hoja Dim_Monedas (código, nombre, símbolo) */
const monList=()=>{const l=((ST&&ST.catalogos.monedas)||[]).map(m=>m.codigo).filter(Boolean);return l.length?l:['PEN','USD']};
const fmt=(n,m)=>(sym[m]||'')+' '+Number(n||0).toLocaleString('es-PE',{minimumFractionDigits:2,maximumFractionDigits:2});
const fmtN=n=>Number(n||0).toLocaleString('es-PE',{minimumFractionDigits:2,maximumFractionDigits:2});
const mnTd=m=>`<td class="mn">${esc(sym[m]||m||'')}</td>`;
const fmt0=(n,m)=>(sym[m]||'')+' '+Number(n||0).toLocaleString('es-PE',{maximumFractionDigits:0});
const fdate=s=>{if(!s)return '—';const [y,m,d]=String(s).slice(0,10).split('-');return d?d+'/'+m+'/'+y:s};
const tsFmt=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})(.*)$/.exec(String(s||''));return m?m[3]+'/'+m[2]+'/'+m[1]+m[4]:s};
/* el estado 'Cobrado' se muestra como SOLUCIONADO (lo define el área de cobros) */
const lblE=e=>e;
const r2=n=>Math.round(n*100)/100;
/* gift cards y vales: se cobran en unidades además del monto */
const GIFTS=['Gift card','Vales'];const isGift=f=>/gift|vale/i.test(f||'');const uName=(f,n)=>/gift/i.test(f||'')?(n===1?'gift card':'gift cards'):(n===1?'vale':'vales');
const MES=['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Set','Oct','Nov','Dic'];
const MESL=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Setiembre','Octubre','Noviembre','Diciembre'];
const mesLab=k=>MES[+k.slice(5,7)-1]+' '+k.slice(2,4);
const mesFolder=ym=>MESL[+ym.slice(5,7)-1]+' '+ym.slice(0,4);
function totals(list,m){const l=list.filter(r=>r.moneda===m);return{n:l.length,monto:r2(l.reduce((a,r)=>a+r.monto,0)),cob:r2(l.reduce((a,r)=>a+r.cobrado,0)),sal:r2(l.reduce((a,r)=>a+r.saldo,0))}}
const giftTxt=(r,full)=>r.cantidad&&isGift(r.forma)?`<div><span class="gift">${full?`${r.cantRec} de ${r.cantidad}`:r.cantidad} ${uName(r.forma,r.cantidad)}${full?' recibidos':''}</span></div>`:'';
const pill=r=>`<span class="pill p-${r.estado}">${lblE(r.estado)}</span>${r.vencido?' <span class="pill p-Vencido">Vencido</span>':''}`;
