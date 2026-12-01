// Contrast audit for Working Order (WCAG AA: 4.5:1 text, 3:1 large text): every screen, Paper and Ink.
// Run against the assembled preview (default http://localhost:4182/order/) or pass a URL. Exits 1 on any failure.
// Text inside the receipts (the object) is reported too: it has to stay readable as well.
const {chromium}=require('playwright');const URL=process.argv[2]||'http://localhost:4182/order/';const fs=require('fs');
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
(async()=>{const b=await chromium.launch();const report={};
for(const theme of ['paper','ink']){
 const p=await b.newPage({viewport:{width:1440,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(t=>{if(!sessionStorage.getItem('x')){localStorage.clear();sessionStorage.setItem('x',1)}localStorage.setItem('d52.theme',t)},theme);
 await p.goto(URL);await p.waitForTimeout(1200);
 const shot=async(name)=>{await p.waitForTimeout(700);report[theme+' · '+name]=await p.evaluate(AUDIT);await p.screenshot({path:`wo-${theme}-${name}.png`})};
 const close=async()=>{await p.keyboard.press('Escape');for(const id of ['backlog-close','help-close','settings-done','archive-backdrop','backlog-backdrop']){const l=p.getByTestId(id);if(await l.count()&&await l.first().isVisible())await l.first().click().catch(()=>{})}await p.waitForTimeout(400)};
 await shot('empty');
 const f=p.getByTestId('task-input-field');for(const t of ['design review deck','reply to recruiter','buy oat milk']){await f.fill(t);await f.press('Enter')}
 await f.press('Enter');await p.waitForTimeout(2600);
 const bb=await p.getByTestId('receipt-item-line').first().boundingBox();await p.mouse.move(bb.x+30,bb.y+bb.height/2);await p.mouse.down();await p.mouse.move(bb.x+bb.width-5,bb.y+bb.height/2,{steps:10});await p.mouse.up();await p.waitForTimeout(700);
 await shot('receipt');
 await p.getByTestId('clear-receipt-button').click();await p.waitForTimeout(1500);
 await p.getByTestId('backlog-toggle-button').click();await shot('backlog');await close();
 await p.getByTestId('settings-button').click();await shot('settings');await close();
 await p.getByTestId('help-button').click();await shot('help');await close();
 await p.locator('[data-testid^="archive-box"], button:has-text("archive ·")').first().click().catch(()=>{});await p.waitForTimeout(500);await shot('archive');
 const item=p.locator('[data-testid^="archive-item-"]').first();if(await item.count()){await item.click();await shot('archive-detail')}
 await p.goto(URL);await p.waitForTimeout(1000);
 await p.getByTestId('calendar-wall-toggle-button').click();await shot('calendar');
 const day=p.locator('[data-testid^="wall-day-"]:not([disabled])').first();if(await day.count()){await day.click().catch(()=>{});await shot('calendar-day')}
 if(errs.length)report[theme+' · page errors']=errs.map(e=>({t:e,sel:'pageerror',ratio:0,need:0}));
 await p.close()}
fs.writeFileSync('contrast-report.json',JSON.stringify(report,null,1));
for(const [k,v] of Object.entries(report)){console.log(`${k}: ${v.length} fail`);v.slice(0,8).forEach(x=>console.log('   ',x.ratio,'/',x.need,x.img?'(over image)':'',x.sel.slice(0,40),'|',x.t,'|',x.fg,'on',x.bg))}
const n=Object.values(report).flat().length;console.log(n?n+' contrast failures':'All screens pass');await b.close();process.exit(n?1:0)})();
