// Story slides desain BARU, digambar langsung ke canvas 1080x1920 dengan gambar & data yang sama dengan recap
const load=u=>new Promise(r=>{if(!u)return r(null);const i=new Image;i.onload=()=>r(i);i.onerror=()=>r(null);i.src=u});
// ambil SVG asli (roda & astrolabe) dari kode recap, lengkap dengan gayanya, tanpa screenshot
const PROPS=['fill','fill-opacity','stroke','stroke-width','stroke-opacity','stroke-dasharray','stroke-linecap','stroke-linejoin','opacity','transform','transform-origin','transform-box','font-family','font-size','font-weight','letter-spacing','text-anchor','dominant-baseline','stop-color','stop-opacity','display','visibility','filter'];
async function grab(){const f=document.createElement('iframe');f.style.cssText='position:fixed;left:0;top:0;width:390px;height:844px;border:0;opacity:0;pointer-events:none;z-index:-1';
try{await new Promise((ok,no)=>{f.onload=ok;f.src='tarot.html?v=10';document.body.appendChild(f);setTimeout(no,15000)});const W=f.contentWindow,out={};
for(const[k,n,q]of[['wheel',8,'.wheel-svg'],['astro',9,'.astrolabe-svg']]){W.goToPhase(n);await new Promise(r=>setTimeout(r,1500));const el=f.contentDocument.querySelector(q);if(!el)continue;
const c=el.cloneNode(true),A=[el,...el.querySelectorAll('*')],B=[c,...c.querySelectorAll('*')];A.forEach((a,i)=>{const cs=W.getComputedStyle(a);PROPS.forEach(p=>{const v=cs.getPropertyValue(p);v&&B[i].style.setProperty(p,v)});B[i].style.animation='none'});
const vb=el.viewBox.baseVal,w=1000,h=vb&&vb.width?Math.round(1000*vb.height/vb.width):1000;c.setAttribute('xmlns','http://www.w3.org/2000/svg');c.setAttribute('width',w);c.setAttribute('height',h);
out[k]=await load('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(c)))}
return out}catch(e){console.warn('grab svg',e);return{}}finally{f.remove()}}
let SVG;
export default async function(MK){
const G=SVG?.wheel?SVG:(SVG=await grab());
const [F4,F7,SC,MR]=await Promise.all(['F4.webp','F7.webp','TIMB2.webp','MIRROR1.webp'].map(load));
try{await Promise.all(['italic 70px Fraunces','700 50px Fraunces','30px "Space Mono"','italic 50px "Instrument Serif"'].map(f=>document.fonts.load(f)))}catch{}
let P={};try{P=JSON.parse(localStorage.getItem('markd-picks-'+MK.y))||{}}catch{}
const find=t=>MK.all.find(b=>b.title===t),pick=(g,l)=>l.map((b,i)=>{const n=find(P[g]?.[i]);return n&&n.title!==b.title?{stars:'',r:0,...n}:b}),top3=pick('r',MK.top.slice(0,3)),sunT=pick('u',MK.top.slice(0,5)),fmtB=pick('v',MK.fmtBooks.slice(0,12)),ends=pick('w',[MK.first,MK.last]).map((b,i)=>({...b,month:b.month||''})),lov=MK.ab.slice(0,3).map((t,i)=>find(P.l?.[i])?P.l[i]:t),genre=MK.genres[+P.g||0]||MK.genres[0],MN='January February March April May June July August September October November December'.split(' '),mi=P.m===undefined||P.m===''?-1:+P.m,mList=mi<0?[]:(MK.byM?.[mi]||[]).map(b=>String(b.title||'').replace(/</g,'‹').replace(/>/g,'›')),pick10=MK.nowTitles.slice(-10).map((t,i)=>find(P.s?.[i])?P.s[i]:t);
const cov=t=>load(MK.cv[String(t).trim()]?.u),pile=async l=>Promise.all(l.map(cov)),old=await pile(MK.prevTitles.slice(-4)),now=await pile(MK.nowTitles.slice(-8));
const txt=(x,s,px,y,font,color='#f2ebe1',max=800,cx=px)=>{x.font=font;x.fillStyle=color;x.textAlign='center';x.fillText(s,cx,y,max)};
const bg=(x,img,c)=>{x.fillStyle=c;x.fillRect(0,0,1080,1920);img&&x.drawImage(img,0,0,1080,1920)};
const head=(x,k,lines,y)=>{x.letterSpacing='8px';txt(x,k,540,y,'30px "Space Mono",monospace');x.letterSpacing='0px';lines.forEach((l,i)=>txt(x,l,540,y+100+i*82,'italic 76px Fraunces,serif'))};
const books=(x,list,cx,base)=>list.forEach((im,i)=>{if(!im)return;const row=i>>2,n=Math.min(4,list.length-row*4),w=66,h=99;x.save();x.shadowColor='#0007';x.shadowBlur=10;x.drawImage(im,cx-n*w/2+(i%4)*w,base-h-row*55,w,h);x.restore()});
const scale=x=>{bg(x,F4,'#7a8052');head(x,'04 · THE SCALE',['More pages,','deeper hours.'],250);
['A quiet measure of how far','your reading carried you.'].forEach((l,i)=>txt(x,l,540,510+i*46,'30px "Space Mono",monospace'));
const X=110,Y=630,S=860,k=S/720;SC&&x.drawImage(SC,X,Y,S,S);
// buku di atas piringan (urutan gambar: atas dulu supaya menumpuk)
books(x,old,X+163*k,Y+495*k);books(x,now.slice(4).length?now:now,X+553*k,Y+635*k);
[[MK.y-1,MK.pn,MK.pp,215,690],[MK.y,MK.n,MK.pages,865,740]].forEach(([y,n,p,cx,cy])=>{txt(x,y,cx,cy,'700 54px Fraunces,serif');txt(x,n+' books',cx,cy+44,'32px Fraunces,serif');txt(x,p.toLocaleString('en-US')+' pages',cx,cy+86,'32px Fraunces,serif')});
const f=v=>v>=1e6?(v/1e6).toFixed(1)+'M':v>=1e3?(v/1e3).toFixed(1)+'k':v||'—';
[[f(MK.pp)+' → '+f(MK.pages),'PAGES',370],[f(MK.words),'WORDS',760]].forEach(([a,b,cx])=>{txt(x,a,cx,1575,'56px Fraunces,serif','#f2ebe1',420);txt(x,b,cx,1625,'28px Fraunces,serif')});
x.fillStyle='#f2ebe155';x.fillRect(590,1520,2,130)};
const wrap=(x,s,max)=>{const o=[''];for(const w of String(s).split(' ')){const t=(o.at(-1)+' '+w).trim();x.measureText(t).width>max&&o.at(-1)?o.push(w):o[o.length-1]=t}return o.slice(0,3)};
const mirror=(title,list,foot)=>x=>{bg(x,F7,'#521d1d');head(x,'10 · THE MIRROR',['Kept & Released'],240);
const S=1400,X=-160,Y=430;MR&&x.drawImage(MR,X,Y,S,S);
const cy=856,ink='#1d1029';let y=cy-215;txt(x,title,542,y,'italic 52px "Instrument Serif",serif',ink,310);y+=78;
(list.length?list:[['nothing here','']]).slice(0,3).forEach(([t,s])=>{x.font='46px "Instrument Serif",serif';wrap(x,t,370).forEach(l=>{txt(x,l,542,y,'46px "Instrument Serif",serif',ink,390);y+=48});txt(x,s,542,y-6,'26px Fraunces,serif',ink,330);y+=62});
txt(x,foot,540,1850,'italic 32px Fraunces,serif','#f2d9c0')};
const [F1,F2,F3,F5,F6,SUN]=await Promise.all(['F1','F2','F3','F5','F6','SUN1'].map(n=>load(n+'.webp')));
const titles=new Set([...fmtB,...sunT,...top3,...ends,...(genre?.books||[])].map(b=>b.title).concat(lov,mList.slice(0,10),MK.moods.map(m=>m.title))),C=new Map(await Promise.all([...titles].map(async t=>[t,await cov(t)])));
const cv=(x,t,cx,cy,w,a=0)=>{const h=w*1.5,im=C.get(t);x.save();x.translate(cx,cy);x.rotate(a);x.shadowColor='#0008';x.shadowBlur=18;x.fillStyle='#46566b';x.fillRect(-w/2,-h/2,w,h);im?x.drawImage(im,-w/2,-h/2,w,h):txt(x,t||'',0,0,'24px Fraunces,serif','#fff',w-12);x.restore()};
const mono=(x,l,y,size=30,c)=>l.forEach((s,i)=>txt(x,s,540,y+i*size*1.5,size+'px "Space Mono",monospace',c,760));
const big=(x,s,y,size=72,c)=>txt(x,s,540,y,'italic '+size+'px Fraunces,serif',c,760);
const top=(x,img,c,k,title,sub)=>{bg(x,img,c);head(x,k,[title],240);mono(x,sub,430)};
const books1=x=>{bg(x,F7,'#13231d');txt(x,MK.n,540,300,'130px Fraunces,serif');big(x,'worlds entered.',375,52);txt(x,f1(MK.pages)+' PAGES TURNED',540,430,'34px Fraunces,serif','#e8c475');
const L=pick10,h=66,col=['#4f6b60','#a45a3c','#3d4f68','#c29a45','#5c3f63','#d8d0c0','#8a3b34'],y0=1000-L.length*h/2;
L.forEach((t,i)=>{const w=470+(i*67%140),y=y0+i*h;x.fillStyle=col[i%7];x.fillRect(540-w/2,y,w,h-6);txt(x,t,540,y+40,'28px Fraunces,serif',i%7==5?'#222':'#fff',w-30)});
if(MK.n>L.length)big(x,'+ '+(MK.n-L.length)+' more beneath the pile',1580,34);const m=MK.pages*.00011;big(x,'Stacked up, your fate stands',1640,32);txt(x,m.toFixed(2)+' m tall',540,1710,'700 60px Fraunces,serif','#e8c475')};
const f1=v=>v>=1e3?(v/1e3).toFixed(1)+'K':v;
const vessel=x=>{top(x,F2,'#163222','02 · THE VESSEL','How You Read',['Paper, light, and sound','stamped by format.']);fmtB.forEach((b,i)=>{const cx=255+(i%4)*190,cy=720+(i>>2)*250;x.fillStyle='#eee';x.fillRect(cx-78,cy-114,156,228);cv(x,b.title,cx,cy,142)});mono(x,MK.fmtTop.map(([l,p])=>l+' · '+p+'%'),1430,34)};
const vigil=x=>{top(x,F3,'#77516a','03 · THE DEVOTION',MK.best+' Nights Without Breaking',['Seven phases of the moon','watching over your longest streak.']);
for(let i=0;i<7;i++){const cx=270+i*90;x.fillStyle=i==4?'#d9a878':'#f2ebe1';x.beginPath();x.arc(cx,640,24,0,7);x.fill();x.fillStyle='#77516a';x.beginPath();x.arc(cx+(i-4)*14+(i==4?60:0),640,22,0,7);i!=4&&x.fill()}
txt(x,MK.best,540,980,'260px Fraunces,serif');big(x,'consecutive nights',1070,54);mono(x,[MK.days+' reading days this year'],1150,28);MK.year.slice(0,364).forEach((v,i)=>{x.fillStyle=v?'#f2cd78':'#ffffff22';x.fillRect(228+(i/7|0)*12,1240+(i%7)*24,8,18)});mono(x,[MK.fd,'Favorite day'],1500,30)};
const wheel=x=>{top(x,F2,'#163222','05 · THE WHEEL','Seasons & Bookends',['Twelve moons turned, three','milestones to mark the year.']);const cy=880,col=['#4a2c55','#8a4636','#35604a','#2c4a64','#94713c','#2a2229'];
if(G.wheel)x.drawImage(G.wheel,210,550,660,660*G.wheel.height/G.wheel.width);else{'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ').forEach((m,i)=>{const a=i*Math.PI/6-Math.PI*7/12;x.fillStyle=col[i%6];x.beginPath();x.moveTo(540,cy);x.arc(540,cy,300,a,a+Math.PI/6);x.fill();x.strokeStyle='#d5a86a';x.lineWidth=3;x.stroke();const b=a+Math.PI/12;txt(x,m,540+255*Math.cos(b),cy+255*Math.sin(b)+8,'700 26px "Space Mono",monospace')});x.fillStyle='#171015';x.beginPath();x.arc(540,cy,130,0,7);x.fill()}
if(mi>=0){mono(x,[MN[mi].toUpperCase()+' · '+mList.length+' books'],1260,30,'#d5a86a');mList.slice(0,10).forEach((t,i)=>cv(x,t,300+(i%5)*120,1390+(i/5|0)*180,106));mList.length>10&&mono(x,['+ '+(mList.length-10)+' more'],1700,26)}else [[ends[0],'FIRST READ',330],[ends[1],'LAST READ',750]].forEach(([b,l,cx])=>{txt(x,l+' · '+b.month.toUpperCase(),cx,1260,'28px "Space Mono",monospace','#d5a86a');cv(x,b.title,cx,1440,200);x.font='italic 40px Fraunces,serif';const L=wrap(x,b.title,330).slice(0,2);L.forEach((l,i)=>txt(x,l,cx,1650+i*46,'italic 40px Fraunces,serif','#f2ebe1',340));txt(x,b.author,cx,1650+L.length*46,'26px "Space Mono",monospace','#f2ebe1',340)})};
const magician=x=>{top(x,F1,'#2b3f57','06 · THE MAGICIAN','The Worlds You Entered',['Your genres, turned','on the astrolabe.']);if(G.astro)x.drawImage(G.astro,200,515,680,680*G.astro.height/G.astro.width);else{x.strokeStyle='#d5a86a';[290,250,170,70].forEach((r,i)=>{x.lineWidth=i?5:22;x.beginPath();x.arc(540,900,r,0,7);x.stroke()});x.lineWidth=14;x.beginPath();x.moveTo(350,710);x.lineTo(730,1090);x.stroke()}
const g=genre;if(!g)return;mono(x,[g.label.toUpperCase()+' · '+g.pct+'%'],1270,32);big(x,g.n+' of your finished books.',1340,44);g.books.slice(0,3).forEach((b,i)=>cv(x,b.title,330+i*210,1560,190,(i-1)*.1))};
const star=x=>{const g=x.createLinearGradient(0,0,0,1920);g.addColorStop(0,'#080c22');g.addColorStop(1,'#2a1b45');x.fillStyle=g;x.fillRect(0,0,1080,1920);x.fillStyle='#fff8';for(let i=0;i<90;i++)x.fillRect((i*397)%1080,(i*211)%1920,4,4);head(x,'07 · THE STAR',['The Sky You Read Under'],200);mono(x,['Percentages show the share','of your finished books.'],390);
const P=MK.moods.map((m,i)=>[[160,900,250,860,540][i],640+i*245]);x.strokeStyle='#d5a86a';x.lineWidth=5;x.beginPath();P.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.stroke();
MK.moods.forEach((m,i)=>{const[px,py]=P[i],r=px>700,d=r?-1:1;txt(x,'✶',px,py+22,'66px serif');cv(x,m.title,px+d*110,py,100);x.save();const tx=px+d*180;x.textAlign=r?'right':'left';[[m.label,'italic 44px Fraunces,serif','#f2ebe1',-20],[m.pct+'% · '+m.title,'24px "Space Mono",monospace','#d5a86a',22],[m.author,'22px "Space Mono",monospace','#aaa',58]].forEach(([t,f,c,dy])=>{x.font=f;x.fillStyle=c;x.fillText(t,tx,py+dy,px==540?340:540)});x.restore()})};
const lovers=x=>{bg(x,F5,'#521c1a');mono(x,['08 · the lovers'],280,34);['Fate keeps drawing you',"to "+MK.author+'.'].forEach((l,i)=>txt(x,l,540,400+i*75,'700 58px Fraunces,serif','#f2ebe1',760));lov.forEach((t,i)=>cv(x,t,450+i*90,850,290,(i-2)*.17));txt(x,MK.an+' books',540,1270,'700 66px Fraunces,serif');mono(x,[MK.ap.toLocaleString('en-US')+' PAGES'],1330,30);big(x,'★'.repeat(Math.round(+MK.avg))+'☆'.repeat(5-Math.round(+MK.avg)),1420,66,'#f2cd78');big(x,MK.avg+' average rating',1500,40);big(x,'The cards keep landing on the same name.',1600,34)};
const sun=x=>{top(x,F6,'#4b1b28','09 · THE SUN','The Ones That Stayed Bright',['The books you held','up to the light.']);SUN&&x.drawImage(SUN,190,620,700,700);[[260,720,-.2],[820,720,.2],[250,1220,-.2],[830,1220,.2]].forEach(([a,b,r],i)=>sunT[i+1]&&cv(x,sunT[i+1].title,a,b,150,r));const t=sunT[0];if(t){cv(x,t.title,540,970,240);big(x,t.title,1430,50);mono(x,[t.author+' · '+t.stars],1490,28)}mono(x,[MK.avg+' average rating · '+MK.five+' five-star reads'],1620,28,'#f2cd78')};
const recap=x=>{x.fillStyle='#1b1220';x.fillRect(0,0,1080,1920);x.fillStyle='#f1efe9';x.fillRect(150,160,780,1600);const k='#221a1c',m=(s,a,b,sz=30,al='left',c=k,w=480)=>{x.font=sz+'px "Space Mono",monospace';x.fillStyle=c;x.textAlign=al;x.fillText(s,a,b,w)};
m('12 · THE RECAP',540,240,26,'center');txt(x,MK.y+' Reads',540,350,'100px Fraunces,serif',k);const line=y=>{x.fillStyle=k;for(let a=190;a<890;a+=22)x.fillRect(a,y,12,3)};line(400);
top3.forEach((b,i)=>{const y=540+i*220;cv(x,b.title,270,y,130);m(b.title,370,y-55);m('by '+b.author,370,y-10,28);m(b.stars||'★'.repeat(Math.round(b.r||0))||'not rated',370,y+45,34,'left','#b11f2b')});line(1150);m('TOP AUTHORS',540,1210,28,'center');MK.authors.slice(0,3).forEach(([a,n],i)=>{const cx=280+i*260;txt(x,a,cx,1300,'38px Fraunces,serif',k,230);m(n+' books',cx,1350,24,'center')});line(1420);
[['MOST GENRE',MK.topG,360],['AVG RATING',MK.avg+' ★',720]].forEach(([a,b,cx])=>{m(a,cx,1490,26,'center');txt(x,b,cx,1580,'70px Fraunces,serif',k,330)});m('Markd.',540,1700,30,'center')};
const S=(k,l,f)=>({k,l,f});
return[S('books','Books',books1),S('vessel','Vessel',vessel),S('vigil','Vigil',vigil),S('scale','Scale',scale),S('wheel','Wheel',wheel),S('magician','Magician',magician),S('star','Star',star),S('lovers','Lovers',lovers),S('sun','Sun',sun),S('stayed','Kept',mirror('what stayed',MK.stayed,'the books you returned to')),S('gone','Released',mirror('what you let go',MK.gone,'the books you set down')),S('recap','Recap',recap)]}
