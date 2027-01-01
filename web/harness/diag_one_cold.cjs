// Diagnostic, not ranked: same cold-load settings as bench.cjs, prints each file's timing for One run 7 vs run 8 builds.
const { chromium } = require('playwright')
const { spawn } = require('child_process'); const fs=require('fs')
const W=require('path').join(__dirname,'..')+'/'
const apps=[['one r7','builds/run7/one',4301],['one r8','builds/one',4302],['one-max r7','builds/run7/one-max',4303],['one-max r8','builds/one-max',4304]]
const src=fs.readFileSync(W+'harness/bench.cjs','utf8'); const INIT=src.match(/const INIT = `([\s\S]*?)`\n/)[1].replace(/\\\\/g,'\\')
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const kids=[]
async function one(port){
  const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu','--enable-features=Vulkan']})
  const c=await b.newContext({viewport:{width:393,height:852},deviceScaleFactor:3,isMobile:true,hasTouch:true}); await c.addInitScript(INIT)
  const p=await c.newPage(); const d=await c.newCDPSession(p); await d.send('Emulation.setCPUThrottlingRate',{rate:4}); await d.send('Network.enable')
  await d.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1638.4*1024/8,uploadThroughput:750*1024/8})
  await p.goto(`http://127.0.0.1:${port}/`,{waitUntil:'commit'}); let m; for(let i=0;i<400&&!m?.frame;i++){await sleep(20);m=await p.evaluate(()=>window.__bench.marks.welcome_ready)}
  await sleep(600)
  const res=await p.evaluate(()=>performance.getEntriesByType('resource').map(e=>[e.name.split('/').pop().slice(0,28),e.startTime,e.requestStart,e.responseEnd,e.encodedBodySize].map(v=>typeof v==='number'?Math.round(v):v)))
  await b.close(); return {t:m?.frame,res}}
(async()=>{ try{
  for(const [,d,p] of apps) kids.push(spawn('node',[W+'harness/serve.mjs',W+d,String(p)],{stdio:'ignore'}))
  await sleep(5000); const T={}
  for(let i=0;i<3;i++) for(const [n,,p] of apps){const r=await one(p);(T[n]??=[]).push(r)}
  for(const [n] of apps){console.log('\n##',n,'welcome',T[n].map(r=>Math.round(r.t)).join(' ')); console.log('file, asked, sent, done, bytes'); T[n][1].res.forEach(r=>console.log(' ',r.join(', ')))}
 } finally {kids.forEach(k=>k.kill())} })()
