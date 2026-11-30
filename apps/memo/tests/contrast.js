// Contrast audit for Pookie Memo (WCAG AA: 4.5:1 text, 3:1 large text) on every screen in Paper, Ink and Pookie.
// Run: node scripts/assemble-preview.mjs && (cd preview && python3 -m http.server 4182) & node apps/memo/tests/contrast.js
// Exits 1 if any text fails. Screenshots land in the working directory as au-<theme>-<screen>.png.
const {chromium}=require('playwright');const BASE=process.env.BASE||'http://localhost:4182';const fs=require('fs');
const AUDIT=()=>{const parse=c=>{const m=c.match(/[\d.]+/g);if(!m)return null;return m.map(Number).concat(m.length===3?[1]:[]).slice(0,4)};
 const lum=([r,g,b])=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
 const over=(top,bot)=>{const a=top[3];return [0,1,2].map(i=>top[i]*a+bot[i]*(1-a)).concat([1])};
 const out=[];
 for(const el of document.querySelectorAll('body *')){
  if(!el.offsetParent&&getComputedStyle(el).position!=='fixed')continue;
  const txt=[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join(' ').trim();
  if(!txt||/^[\s·•×+–—-]*$/.test(txt))continue;
  const cs=getComputedStyle(el);if(cs.visibility==='hidden'||+cs.opacity===0)continue;
  const r=el.getBoundingClientRect();if(r.width<2||r.height<2||r.bottom<0||r.top>innerHeight)continue;
  let layers=[],img=false,e=el,op=1;
  while(e){const s=getComputedStyle(e);op*=+s.opacity;if(s.backgroundImage!=='none'&&!/gradient/.test(s.backgroundImage))img=true;
   const b=parse(s.backgroundColor);if(b&&b[3]>0){layers.push(b);if(b[3]>=1)break}
   if(s.backdropFilter&&s.backdropFilter!=='none')img=true; e=e.parentElement}
  let bg=[255,255,255,1];for(let i=layers.length-1;i>=0;i--)bg=over(layers[i],bg);
  let fg=parse(cs.color);fg=over([fg[0],fg[1],fg[2],fg[3]*op],bg);
  const L1=lum(fg),L2=lum(bg),ratio=(Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05);
  const size=parseFloat(cs.fontSize),bold=+cs.fontWeight>=700,large=size>=24||(size>=18.66&&bold);
  const need=large?3:4.5;
  if(ratio<need)out.push({t:txt.slice(0,40),sel:el.tagName.toLowerCase()+(el.className&&typeof el.className==='string'?'.'+el.className.trim().split(/\s+/).join('.'):''),ratio:+ratio.toFixed(2),need,fg:cs.color,bg:'rgb('+bg.slice(0,3).map(Math.round)+')',img});
 }return out};
(async()=>{const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});const report={};
for(const theme of ['paper','ink','pookie']){
 const ctx=await b.newContext({viewport:{width:1440,height:900},permissions:['camera']});const p=await ctx.newPage();
 await p.addInitScript(t=>{if(!sessionStorage.getItem('x')){localStorage.clear();sessionStorage.setItem('x',1)}if(t==='pookie')localStorage.setItem('d52.memo.theme','pookie');else localStorage.setItem('d52.theme',t)},theme);
 await p.goto(BASE+'/memo/newtab.html');await p.waitForTimeout(2500);
 const shot=async(name)=>{await p.waitForTimeout(900);const r=await p.evaluate(AUDIT);report[theme+' · '+name]=r;await p.screenshot({path:`au-${theme}-${name}.png`})};
 const esc=async()=>{const x=p.locator('.jmodal .jmodal-x').last();if(await x.count())await x.click();else await p.evaluate(()=>document.querySelectorAll('.jmodal').forEach(m=>m.remove()));await p.waitForTimeout(400)};
 await shot('wall');
 await p.click('button[data-view=week]');await shot('weekly');await p.click('button[data-view=collection]');await p.waitForTimeout(500);
 await p.click('#dataBtn');await shot('data');await esc();
 await p.click('#addBtn');await shot('add');
 await p.getByText('Punch a stamp').click();await p.waitForTimeout(2500);await shot('punch');
 await p.goto(BASE+'/memo/newtab.html');await p.waitForTimeout(2000);
 await p.locator('.book').first().click();await shot('collection');
 await p.locator('#screen-collection .stamp').nth(1).click().catch(()=>{});await shot('detail');
 await ctx.close()}
for(const theme of ['paper','ink','pookie']){
 const ctx=await b.newContext({viewport:{width:1440,height:900},permissions:['camera']});const p=await ctx.newPage();
 await p.addInitScript(t=>{if(!sessionStorage.getItem('x')){localStorage.clear();sessionStorage.setItem('x',1)}if(t==='pookie')localStorage.setItem('d52.memo.theme','pookie');else localStorage.setItem('d52.theme',t)},theme);
 await p.goto(BASE+'/memo/newtab.html');await p.waitForTimeout(2500);
 const shot=async(name)=>{await p.waitForTimeout(900);const r=await p.evaluate(AUDIT);report[theme+' · '+name]=r;await p.screenshot({path:`au-${theme}-${name}.png`})};
 await p.click('#addBtn');await p.waitForTimeout(500);await p.getByText('Punch a stamp').click();await p.waitForTimeout(2500);
 const hot=await p.locator('.cap-punch-hot').boundingBox();await p.mouse.move(hot.x+hot.width/2,hot.y+hot.height/2);await p.mouse.down();await p.waitForTimeout(1500);await p.mouse.up();await p.waitForTimeout(2500);
 await shot('review');
 await p.goto(BASE+'/memo/newtab.html');await p.waitForTimeout(2000);
 await p.click('#addBtn');await p.waitForTimeout(500);
 const fc=p.waitForEvent('filechooser',{timeout:4000}).catch(()=>null);await p.getByText('Add multiple photos').click();const ch=await fc;
 if(ch)await ch.setFiles(['IMG_0107.jpeg','IMG_0166.jpeg'].map(f=>require('path').join(__dirname,'../assets/samples',f)));
 await p.waitForTimeout(2500);await shot('batch');
 await p.goto(BASE+'/memo/newtab.html');await p.waitForTimeout(2000);await p.click('#globeBtn');await p.waitForTimeout(2500);await shot('globe');
 await ctx.close()}
fs.writeFileSync('contrast-report.json',JSON.stringify(report,null,1));
for(const [k,v] of Object.entries(report)){console.log(`${k}: ${v.length} fail`);v.slice(0,6).forEach(x=>console.log('   ',x.ratio,'/',x.need,x.img?'(over image)':'',x.sel.slice(0,40),'|',x.t,'|',x.fg,'on',x.bg))}
const n=Object.values(report).flat().length;console.log(n?n+' contrast failures':'All screens pass');await b.close();process.exit(n?1:0)})();
