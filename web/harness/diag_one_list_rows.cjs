const H='~/Documents/framework-benchmarks/web/harness/',E='~/Documents/framework-benchmarks/'
const {chromium}=require(H+'node_modules/playwright'),{spawn}=require('child_process');const names=process.argv[2].split(','),sleep=ms=>new Promise(r=>setTimeout(r,ms)),W=393,HH=852,COL=(W-40)/2.4,kids=[]
;(async()=>{try{names.forEach((n,i)=>kids.push(spawn('node',[H+'serve.mjs',n.startsWith('builds/')?E+'web/'+n:E+'scratch/one-exp/'+n+'/dist/static',String(4310+i)],{stdio:'ignore'})));await sleep(4000)
for(let i=0;i<names.length;i++){const b=await chromium.launch({channel:'chrome'});const c=await b.newContext({viewport:{width:W,height:HH},deviceScaleFactor:3,isMobile:true,hasTouch:true}),p=await c.newPage(),d=await c.newCDPSession(p)
 await d.send('Emulation.setCPUThrottlingRate',{rate:4});const tap=async(x,y)=>{await d.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await d.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
 await p.goto(`http://127.0.0.1:${4310+i}/`);await sleep(2000);await tap(16+COL*1.4+8+COL/2,HH-60);await sleep(1200);await tap((W-8)/5*1.5+4,HH-30);await sleep(1500)
 await p.evaluate(()=>{const sel='[data-one-list-key]';const row=document.querySelector(sel);let sc=row;while(sc&&!(sc.scrollHeight>sc.clientHeight+500&&getComputedStyle(sc).overflowY!=='visible'))sc=sc.parentElement;window.__sc=sc;window.__log=[];
  window.__m=()=>{const v=sc.getBoundingClientRect();const r=[...document.querySelectorAll(sel)].map(e=>e.getBoundingClientRect());return [Math.round(performance.now()),Math.round(sc.scrollTop),r.length,Math.round(v.top-Math.min(...r.map(x=>x.top))),Math.round(Math.max(...r.map(x=>x.bottom))-v.bottom)]}})
 console.log('##',names[i],'at rest [t, scrollTop, rows, px ready above, px ready below]',JSON.stringify(await p.evaluate(()=>__m())))
 await p.evaluate(()=>{const f=()=>{__log.push(__m());window.__r=requestAnimationFrame(f)};f()})
 await d.send('Input.synthesizeScrollGesture',{x:W/2,y:600,yDistance:-1200,speed:3000,gestureSourceType:'touch',preventFling:false,repeatCount:1});await sleep(1500)
 const l=await p.evaluate(()=>{cancelAnimationFrame(__r);return __log});const mv=l.filter((x,j)=>j&&x[1]!==l[j-1][1]);console.log('  moving:',mv.filter((_,j)=>j%5==0).slice(0,22).map(x=>x.slice(1).join('/')).join('  '));console.log('  settled:',JSON.stringify(l.at(-1)));await b.close()}
}finally{kids.forEach(k=>k.kill())}})()
