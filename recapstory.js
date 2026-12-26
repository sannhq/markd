(()=>{const P=parent.__story,D=P.D,q=(s,e=document)=>e.querySelector(s),qa=(s,e=document)=>[...e.querySelectorAll(s)],
sl=n=>q(`[data-slide="${n}"]`),x=v=>String(v??'').replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';'),
pl=(n,w)=>n+' '+w+(n===1?'':'s'),k=n=>n>=1000?(n/1000).toFixed(1)+'k':String(n);
const per={month:'month',quarter:'quarter',half:'half-year'}[D.mode],M=P.months,
name=D.mode==='month'?M[D.m0]:D.mode==='quarter'?'Q'+(D.m0/3+1):'Mid-Year',up=name.toUpperCase(),tag=D.mode==='month'?M[D.m0].slice(0,3).toUpperCase()+' '+D.y:D.tag;
// cover asli; kalau buku tak punya cover, tampilkan judulnya
const cov=b=>{const f=`<div style="display:flex;width:100%;height:100%;align-items:center;justify-content:center;padding:4px;text-align:center;font:italic 11px var(--fd);background:var(--c2);color:#fff">${x(b?.title)}</div>`,u=b&&P.cover(b);return u?`<img src="${x(u)}" alt="${x(b.title)}" style="width:100%;height:100%;object-fit:cover;display:block">`:f};
const all=D.tB.map(t=>t.b).concat(D.books).filter((b,i,a)=>a.indexOf(b)===i),at=i=>all[i%all.length];
const G=[[/romantasy|fantasy/i,'magic and longing','Other worlds felt closer than your own.'],[/romance|rom-?com/i,'yearning','Slow tension, found warmth, and a little friction.'],[/thriller|myster|crime/i,'suspicion','Nobody was innocent, least of all your bedtime.'],[/horror|gothic/i,'dread','You left the lights on, and kept going.'],[/sci|dystop/i,'strange futures','Big questions, far from home.'],[/histor/i,'old echoes','You borrowed another century for a while.'],[/non-?fic|memoir|self|biograph/i,'real lives','Notes to self, hiding between the pages.'],[/./,'curiosity','You followed wherever the story went.']],
vibe=g=>G.find(r=>r[0].test(g||''));
const txt=(el,v)=>el&&(el.textContent=v);
// 1 cover
let s=sl(1);q('header p',s).textContent='MARKD. '+({month:'MONTHLY',quarter:'QUARTERLY',half:'MID-YEAR'})[D.mode]+' RECAP';
q('h1',s).innerHTML=D.mode==='half'?`Your<br>${D.y}<br><span class="italic accent-text">halfway.</span>`:`Your<br>${x(name)}<br><span class="italic accent-text">in pages.</span>`;
q('.s1-watermark-text',s).innerHTML=`<span class="block text-[134px]">${x(D.mode==='month'?up.slice(0,3):D.mode==='quarter'?up:'MID')}</span><span class="block text-[130px]">${D.y}</span>`;
qa('.s1-book',s).forEach((e,i)=>{const b=all[i];if(!b)return e.remove();e.style.padding=0;e.style.overflow='hidden';e.innerHTML=cov(b)});
// 2 tally: maks 20 punggung buku, selalu di tengah
s=sl(2);q('header p',s).textContent=up+' TALLY';
q('header p.italic',s).textContent=`This ${per}, you wandered through ${pl(D.n,'different world')}.`;
const badge=q('header .anim-pop',s),pv=D.prev;
if(pv?.n){const d=Math.round((D.n-pv.n)/pv.n*100);badge.innerHTML=`<span class="text-[9px] font-bold accent-text">${d<0?'▼':'▲'}</span><span class="text-[9px] font-bold">${d>0?'+':''}${d}% vs ${x(pv.label)}${d>0?' · Climbing':d<0?' · A softer pace':' · Right on pace'}</span>`}else badge.remove();
const list=D.books.slice(0,20),col=q('#spineColumn');col.style.justifyContent='center';
col.innerHTML=list.map((b,i)=>{const u=P.cover(b);return`<div class="spine" style="flex:none;width:${72+(i*37%27)}%;height:${list.length>16?8:11}px;color:#fff;background:var(--c2) ${u?`url('${x(u)}') center/cover`:''};text-shadow:0 1px 3px #000;--s-delay:${120+i*50}ms;--s-rot:${(i%5-2)*.4}deg"><span class="text-[5.5px] font-bold truncate">${x(b.title)}</span></div>`}).join('')+(D.n>20?`<div class="accent-text text-[9px] font-bold">+ ${D.n-20} more books</div>`:'');
const m=D.cm/100;q('#countMeters').parentElement.parentElement.lastElementChild.textContent=m>=2?'≈ taller than a doorframe':m>=1?'≈ up to your hip':m>=.45?'≈ as tall as a chair seat':'≈ a neat bedside pile';
P.count={countBooks:[D.n,0],countMeters:[m,2],countPages:[D.pages/1000,1],countAvg:[D.n/P.elapsed,1]};
// 3 formats
s=sl(3);q('header p',s).textContent=tag+' · FORMATS';
const F=P.formats,slots=qa('.s3-slot',s);
[F.books,F.ao3,F.audio,F.comic].forEach((f,i)=>{const e=slots[i];if(!f.list.length)return e.remove();q('.corner-tag',e).textContent=[`Books · ${k(f.sum)} p`,`AO3 · ${k(f.sum)} w`,`Audio · ${pl(f.list.length,'title')}`,`Comic · ${f.sum}ch`][i];q('.artwork-frame',e).innerHTML=cov(f.list[0])});
const bits=[F.ao3.sum&&`about ${pl(Math.max(1,Math.round(F.ao3.sum/90000)),'novel')} of fanfic`,F.audio.list.length&&`${F.audio.list.length} ${F.audio.list.length===1?'story':'stories'} in your ears`,F.comic.sum&&`about ${Math.max(1,Math.round(F.comic.sum*.127))} hours of panels`].filter(Boolean);
q('footer p',s).textContent=bits.length?'That’s '+bits.join(', ')+'.':`${k(D.pages)} pages, one story at a time.`;
// 4 vibe
s=sl(4);q('header p',s).textContent=up+' MOOD';const g=D.genres.slice(0,3);
q('header p.italic',s).textContent=g.length?`Mostly ${vibe(g[0][0])[1]}${g[1]?', a little '+vibe(g[1][0])[1]:''}${g[2]?', and a dash of '+vibe(g[2][0])[1]:''}.`:'Tag your books with genres to reveal your vibe.';
qa('.swatch-card',s).forEach((e,i)=>{if(!g[i])return e.remove();const[n,c]=g[i];e.style.background=['#F6F1E9','var(--c2)','var(--c3)'][i];txt(q('span',e),pl(c,'book').toUpperCase());txt(q('p',e),n);e.lastElementChild.innerHTML=Math.round(c/D.n*100)+'<span class="italic text-[22px]">%</span>'});
q('footer .anim-up p',s).textContent=vibe(g[0]?.[0])[2];
const tags=qa('footer .anim-pop',s);tags.forEach((e,i)=>D.t5[i]?e.textContent=D.t5[i][0]:e.remove());
// 5 standout
const top=D.tB[0]?.b||D.books[0],r=D.tB[0]?.r||0;s=sl(5);txt(q('div span',s),tag);
q('.standout-cover',s).innerHTML=cov(top);txt(q('.standout-cover + div',s),r?`★ ${r.toFixed(1)} · FAVORITE`:'TOP PICK');
txt(q('.max-w-\\[292px\\] p',s),D.spQ?`“${D.spQ}”`:`${top.title}, by ${top.author||'an unnamed author'}.`);
const info=P.info(top),pills=qa('.max-w-\\[292px\\] span',s);info.days?pills[0].textContent=info.days===1?'Read in a day':`Read in ${info.days} days`:pills[0].remove();r>=4.5?pills[1].textContent='Re-read worthy':pills[1].remove();
// 6 rhythm
s=sl(6);q('header p',s).textContent=up+' CADENCE';const N=D.dna,h=N.n>=5?[8,14,20,2][N.top]:null,when=N.n>=5?['in the morning','in daylight','in the evening','after dark'][N.top]:null;
q('header p.italic',s).textContent=when?`Most chapters happened ${when}${D.fd?`, especially when ${D.fd} rolled around`:''}.`:D.fd?`${D.fd} was your favourite day to finish a story.`:'Log sessions to discover your rhythm.';
if(h===null)q('.clock-arc',s).closest('.col-span-5').style.visibility='hidden';else{q('.clock-arc',s).dataset.dash='125.66 251.33';q('.clock-arc',s).parentElement.setAttribute('transform',`rotate(${((h-3)%12)*30-90} 50 50)`);q('.clock-hand-hour',s).dataset.deg=(h%12)*30;q('.clock-hand-min',s).dataset.deg=0;txt(q('.clock-arc',s).closest('.col-span-5').lastElementChild,P.slot(N.top))}
txt(q('.text-\\[36px\\]',s),D.fd||'—');
let ci=0;qa('div',s).filter(e=>/(^| )w-\[(38|40|42)px\]/.test(e.className)).forEach(e=>{e.innerHTML=cov(at(ci++));e.style.overflow='hidden'});
qa('div',s).filter(e=>/(^| )w-\[(1[0-3]|46|54|62)px\]/.test(e.className)).forEach(e=>{const u=P.cover(at(ci++));u&&(e.style.background=`url("${u}") center/cover`)});
const max=Math.max(N.f.avg,N.nf.avg,1);qa('.pace-bar',s).forEach((e,i)=>{const v=i?N.nf:N.f;e.dataset.width=(v.n?v.avg/max*100:0)+'%';e.parentElement.nextElementSibling.textContent=v.n?Math.max(1,Math.round(v.avg))+' days avg':'—'});
// 7 afterglow
s=sl(7);txt(q('div span',s),tag);const A=D.n>=3&&D.aura&&D.aura.dims.filter(d=>d.known).length>=2?D.aura:null,code=A?String(A.code).replace(/[^A-Z?]/gi,'').toUpperCase():'';
txt(q('.sfcp-tall',s),code);q('header p',s).textContent=A?`Your reading aura turned out to be ${code}: ${A.title}.`:'A few more finishes and your aura will appear.';
qa('.s7-cover',s).forEach((e,i)=>{const b=all[[1,0,2][i]];b?e.innerHTML=cov(b):e.remove()});
const lab=q('.tracking-\\[0\\.26em\\].text-\\[10\\.5px\\]',s);txt(lab,D.arch.toUpperCase());txt(lab.nextElementSibling,A?A.dims.filter(d=>d.known).map(d=>d[d.pick].n).join(' · '):'');
qa('.anim-pop',s).forEach((e,i)=>{const f=D.mood.top[i];f?e.textContent=`${f[0]} ×${f[1]}`:e.remove()});
// 8 DNF atau author spotlight
s=sl(8);txt(q('div span',s),tag);const dnf=P.dnf,is=dnf.length>0,bs=is?dnf:(D.aBooks.length?D.aBooks:all),pct=D.fr.pct;
q('#s8ModeToggle').textContent=is?'DNF':'0 DNF';txt(q('#s8Title'),is?'Letting Go':'Author Spotlight');
txt(q('#s8Sub'),is?'Life is too short for chapters that feel like a chore.':D.author?'One voice you kept returning to.':'Not a single book left behind.');
const fill=is?(pct??0)/10:10,chips=is?D.fr.top.map(t=>t[0]):[D.author||top.author,...D.g5.slice(0,2).map(t=>t[0]),`Zero DNFs this ${per}`];
q('#s8Spread').innerHTML=`<div class="flex items-center justify-between gap-2 flex-1"><div class="relative flex-1 h-[280px]">${bs.slice(0,2).map((b,i)=>`<div class="s8-cover w-[112px] h-[164px] absolute ${i?'bottom-2 right-1 z-20':'top-2 left-0'}" style="--rot:${i?6:-7}deg">${cov(b)}</div>`).join('')}</div><div class="flex flex-col items-center gap-1"><span class="font-serif-ed italic font-bold text-[38px]">${is?(pct==null?dnf.length:pct+'%'):D.aBooks.length||D.n}</span><span class="text-[7.5px] font-bold uppercase accent-text">${is?(pct==null?'set down':'avg. stopped at'):'books finished'}</span>${Array.from({length:10},(_,i)=>`<div class="page-slab" style="--delay:${200+i*50}ms"><div style="width:100%;height:100%;background:${9-i<fill?'#F6F1E9':'transparent'}"></div></div>`).join('')}</div></div><div class="flex flex-wrap justify-center gap-1.5">${chips.filter(Boolean).map(c=>`<span class="anim-pop rounded-xl px-2.5 py-1.5 text-[9.5px] font-bold bg-[#F6F1E9] text-[#241917]">${x(c)}</span>`).join('')}</div>`;
// 9 finale
s=sl(9);txt(q('div span',s),tag);q('#beatIntro h1').textContent=`Before ${D.mode==='month'?name:'this '+per} closes, turn the dial for your final note.`;
const sh=q('#flatRecapSheet');txt(q('span',sh),`${up} ${D.y} RECAP`);
qa('.grid-cols-3 > div',sh).forEach((e,i)=>{const b=all[i];if(!b)return e.remove();e.firstElementChild.innerHTML=cov(b);txt(q('p',e),b.title)});
const au=qa('strong',sh).map(e=>e.parentElement);au.forEach((e,i)=>D.tA[i]?e.lastChild.textContent=D.tA[i][0]:e.remove());
const end=qa('.items-center.justify-between.border-t span',sh);txt(end[1],D.topG||'—');txt(end[3],D.avg?D.avg.toFixed(1)+' / 5.0':'—');
txt(qa('span',sh).find(e=>/DEC 2026/.test(e.textContent)),tag);
q('#saveRecapBtn').addEventListener('click',()=>P.save());
})();
