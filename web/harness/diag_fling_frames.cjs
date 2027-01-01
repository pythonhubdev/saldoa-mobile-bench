// Diagnostic, not ranked: smoothness of flings. Per build: 6 flings (3,000 / 8,000 / 15,000 px/s, down then up), and from
// Chrome's trace the frames that reached the screen: distinct times, longest gaps while the list moves, frame states.
// Usage: node diag_fling_frames.cjs builds/tanstack-max,builds/one-max
const {chromium}=require('playwright'),{spawn}=require('child_process'),path=require('path'),R=path.join(__dirname,'..'),names=process.argv[2].split(','),sleep=ms=>new Promise(r=>setTimeout(r,ms)),W=393,HH=852,COL=353/2.4,kids=[]
;(async()=>{try{names.forEach((n,i)=>kids.push(spawn('node',[__dirname+'/serve.mjs',path.join(R,n),String(4350+i)],{stdio:'ignore'})));await sleep(4000)
for(let i=0;i<names.length;i++){const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu','--enable-features=Vulkan']}),c=await b.newContext({viewport:{width:W,height:HH},deviceScaleFactor:3,isMobile:true,hasTouch:true}),p=await c.newPage(),d=await c.newCDPSession(p)
 await d.send('Emulation.setCPUThrottlingRate',{rate:4});const tap=async(x,y)=>{await d.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await d.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
 await p.goto(`http://127.0.0.1:${4350+i}/`);await sleep(2000);await tap(16+COL*1.4+8+COL/2,HH-60);await sleep(1200);await tap((W-8)/5*1.5+4,HH-30);await sleep(1500)
 await b.startTracing(p,{categories:['benchmark','cc','disabled-by-default-devtools.timeline.frame','blink.user_timing']})
 for(const speed of[3000,8000,15000])for(let k=0;k<2;k++){await p.evaluate(()=>performance.mark('fling'));await d.send('Input.synthesizeScrollGesture',{x:W/2,y:600,yDistance:k?1200:-1200,speed,gestureSourceType:'touch',preventFling:false,repeatCount:1});await sleep(1300)}
 const ev=JSON.parse((await b.stopTracing()).toString()).traceEvents;await b.close()
 const marks=ev.filter(e=>e.name==='fling').map(e=>({ts:e.ts,pid:e.pid})),pid=marks[0].pid,beg=new Map(),fr=[]
 for(const e of ev){if(e.name!=='PipelineReporter'||e.pid!==pid)continue;const k=e.id2?.local??e.id;if(e.ph==='b')beg.set(k,e);else if(e.ph==='e'&&beg.has(k)){const q=beg.get(k).args?.frame_reporter??{};beg.delete(k);fr.push({t:e.ts/1000,s:q.state,sc:q.scroll_state,a:q.affects_smoothness})}}
 const st={};fr.forEach(f=>{const k=`${f.s}`.replace('STATE_','');st[k]=(st[k]||0)+1})
 const out=marks.map(m=>{const t=[...new Set(fr.filter(f=>/PRESENTED/.test(f.s)&&f.t>m.ts/1000+60&&f.t<m.ts/1000+1060).map(f=>Math.round(f.t)))].sort((a,b)=>a-b),g=t.slice(1).map((x,j)=>x-t[j]);return `${t.length} frames, longest gap ${Math.max(...g)} ms, gaps over 25 ms: ${g.filter(x=>x>25).length}`})
 console.log('##',names[i],JSON.stringify(st));out.forEach((o,j)=>console.log('  ',[3000,8000,15000][j>>1],j%2?'up  ':'down',o))}
}finally{kids.forEach(k=>k.kill())}})()
