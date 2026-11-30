// Smoke test: type two tasks, print, cross one off. Run against `pnpm --filter @d52/working-order preview` (:4175) or pass a URL.
// Exits 1 on any page error.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1103,height:932}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.status()>=400&&!/fonts\//.test(r.url()))errs.push(r.status()+' '+r.url())});
await p.goto((process.argv[2]||'http://localhost:4175/'));await p.waitForTimeout(1200);
const f=p.getByTestId('task-input-field');for(const t of ['design review deck','reply to recruiter']){await f.fill(t);await f.press('Enter')}
await f.press('Enter');await p.waitForTimeout(2200);
const bb=await p.getByTestId('receipt-item-line').first().boundingBox();
await p.mouse.move(bb.x+30,bb.y+bb.height/2);await p.mouse.down();await p.mouse.move(bb.x+bb.width-5,bb.y+bb.height/2,{steps:10});await p.mouse.up();await p.waitForTimeout(700);
await p.screenshot({path:'smoke.png'});
console.log('done:',await p.getByTestId('receipt-done').innerText(),'errors:',errs);await b.close();process.exit(errs.length?1:0)})();
