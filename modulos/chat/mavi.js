/* Mavi, la mascota del chat, dibujada por piezas en SVG para que el CSS mueva cada una:
   cejas, ojos, boca, cabeza y brazos (ver "Mavi" en chat.css).
   Gestos: normal (saluda, parpadea, mira a los lados), .piensa, .habla y .duda (no entendió). */
const mavi=(function(){let n=0;
const ojo=(x,y)=>`<g class="mv-ojo"><ellipse cx="${x}" cy="${y}" rx="19" ry="36" fill="#15181c"/><ellipse cx="${x+2}" cy="${y-15}" rx="7.5" ry="11" fill="#fff"/></g>`;
/* mano: trazos gruesos con borde (primero todos los bordes, luego el blanco) */
const mano=(l,palma)=>{const t=(w,c)=>`<g stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="${c}">${l.map(a=>`<path d="M${a[0]} ${a[1]}L${a[2]} ${a[3]}"/>`).join('')}<ellipse cx="${palma[0]}" cy="${palma[1]}" rx="${palma[2]}" ry="${palma[3]}" stroke-width="${w-28}"/></g>`;return t(42,'#15181c')+t(29,'#fbfbfd')};
return()=>{const k='mv'+(++n),u=x=>`url(#${k}${x})`;
return`<svg class="mavi" viewBox="0 0 880 650" role="img" aria-label="Mavi"><defs>
<linearGradient id="${k}p" x1="0" x2="1"><stop offset="0" stop-color="#c3c6d0"/><stop offset=".22" stop-color="#eceef2"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#f1f2f6"/></linearGradient>
<linearGradient id="${k}c" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="#ffb52e"/><stop offset=".6" stop-color="#f99a0c"/><stop offset="1" stop-color="#dd7a00"/></linearGradient>
<linearGradient id="${k}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bdbec1"/><stop offset="1" stop-color="#8f9195"/></linearGradient></defs>
<g class="mv-todo" stroke-linejoin="round" stroke-linecap="round">
<g class="mv-cab">
 <path d="M322 640L326 300C332 235 400 180 490 165C560 152 625 172 668 205C735 240 803 282 806 330C808 362 785 367 745 365L650 358C657 400 655 440 658 640Z" fill="${u('p')}" stroke="#4f5462" stroke-width="6"/>
 <path d="M344 330C342 420 342 520 350 640L324 640L328 320Z" fill="#aeb2bf" opacity=".5"/><path d="M660 350C700 362 760 362 796 345" fill="none" stroke="#c9ccd6" stroke-width="7"/>
 <path d="M327 352C318 300 330 250 366 222C440 165 560 150 668 206C640 168 560 140 470 160C380 180 300 240 300 330Z" fill="#15181c"/>
 <g class="mv-casco"><path d="M291 268C284 160 325 82 408 54C440 26 500 20 524 52C585 64 626 104 640 152L640 175C520 130 380 170 291 285Z" fill="${u('c')}" stroke="#7a4300" stroke-width="6"/>
  <path d="M408 54C452 62 470 92 474 128L528 122C522 82 508 52 470 32C446 32 424 40 408 54Z" fill="#ffc451" stroke="#b86500" stroke-width="5"/><path d="M524 52C556 76 572 104 576 140L638 152C626 106 588 66 524 52Z" fill="#e78a08"/>
  <path d="M318 214C318 140 348 96 396 78" fill="none" stroke="#ffd98a" stroke-width="13" opacity=".85"/><path d="M400 176L396 146C420 132 448 124 474 122L560 116C566 132 568 146 568 154C510 150 450 158 400 176Z" fill="#ffab22" stroke="#b86500" stroke-width="5"/>
  <path d="M283 268C370 172 520 128 640 142C678 148 690 172 676 200C672 208 664 208 656 203C560 145 420 160 350 238C322 268 322 310 327 352C292 336 268 300 283 268Z" fill="#fba21a" stroke="#7a4300" stroke-width="6"/><path d="M300 278C380 186 520 146 640 160" fill="none" stroke="#ffd07a" stroke-width="7"/></g>
 <g class="mv-ceja mv-ci"><path d="M440 214C448 188 470 182 490 193" fill="none" stroke="#15181c" stroke-width="13"/></g><g class="mv-ceja mv-cd"><path d="M556 187C572 176 594 184 601 205" fill="none" stroke="#15181c" stroke-width="13"/></g>
 <g class="mv-mira">${ojo(472,256)}${ojo(573,250)}</g>
 <g class="mv-boca mv-rie"><path d="M443 326C480 348 528 355 562 350C556 398 532 434 498 434C462 432 446 376 443 326Z" fill="#15181c" stroke="#15181c" stroke-width="8"/><path d="M451 333C484 351 526 357 556 354C551 374 538 384 514 384C482 382 460 362 451 333Z" fill="#fff"/><path d="M468 412C482 404 506 406 518 420C508 430 482 430 468 412Z" fill="#ff6467"/><path d="M430 333C434 320 442 315 452 317M560 351L574 348" fill="none" stroke="#15181c" stroke-width="8"/></g>
 <g class="mv-boca mv-mmm"><path d="M462 384C482 366 504 392 524 376C532 370 540 368 548 372" fill="none" stroke="#15181c" stroke-width="12"/></g>
 <g class="mv-boca mv-oh"><ellipse cx="506" cy="388" rx="24" ry="29" fill="#15181c"/><path d="M490 402C498 394 514 394 522 402C516 414 496 414 490 402Z" fill="#ff6467"/></g>
</g>
<g stroke="#15181c" stroke-width="7">
 <path d="M258 546L322 490L487 612L660 490L712 542C742 580 752 620 756 700L214 700C218 620 230 580 258 546Z" fill="${u('g')}"/>
 <path d="M318 548C334 604 334 650 318 700M664 546C650 604 650 650 666 700" fill="none" stroke-width="25"/><path d="M318 548C334 604 334 650 318 700M664 546C650 604 650 650 666 700" fill="none" stroke="#0f6cc4" stroke-width="13"/>
 <path d="M394 572C400 628 436 636 478 654L478 700M582 572C572 628 552 636 512 654L512 700" fill="none" stroke-width="28"/><path d="M394 572C400 628 436 636 478 654L478 700M582 572C572 628 552 636 512 654L512 700" fill="none" stroke="#0f6cc4" stroke-width="15"/>
 <path d="M495 612L495 700" stroke-width="12"/><path d="M322 486C304 480 292 496 284 510L256 548L372 536L346 574L484 606C440 580 372 526 322 486Z" fill="#50545e"/><path d="M660 486C676 480 684 496 692 510L714 542L616 544L622 588L506 600C552 574 612 526 660 486Z" fill="#50545e"/>
</g>
<g class="mv-brd" transform="translate(690 588)"><g class="mv-hd"><path d="M-46 -34C0 -52 44 -20 52 30L74 230L-66 230L-56 60Z" fill="${u('g')}" stroke="#15181c" stroke-width="7"/></g></g>
<g transform="translate(280 588)"><g class="mv-hi"><g transform="scale(.87)">
 <g class="mv-ante"><path d="M-33 190L-28 372L30 372L35 190Z" fill="#f4f5f9" stroke="#15181c" stroke-width="7"/>${mano([[-24,400,-62,486],[-8,410,-22,520],[10,410,20,520],[24,400,58,490],[26,372,76,408]],[0,398,34,34])}</g>
 <path d="M46 -34C0 -52 -44 -20 -52 30L-72 226C-30 244 40 244 72 226L56 60Z" fill="${u('g')}" stroke="#15181c" stroke-width="7"/><path d="M-70 208C-28 226 40 226 70 208" fill="none" stroke="#15181c" stroke-width="7"/><path d="M-20 60C-28 110 -28 140 -34 170M24 80C22 120 26 140 30 165" fill="none" stroke="#6d7076" stroke-width="6"/></g></g></g>
<g class="mv-menton"><path d="M596 520L640 720L720 720L664 500Z" fill="#f4f5f9" stroke="#15181c" stroke-width="7"/>${mano([[600,500,512,470],[606,522,536,508],[616,540,560,540],[618,482,592,420]],[624,506,36,36])}</g>
</g></svg>`}})();
