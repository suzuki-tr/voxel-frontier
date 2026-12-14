import {chromium} from 'playwright-core'
import {decode} from '@msgpack/msgpack'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
const url=(process.env.BASE_URL||'http://127.0.0.1:5173')+'/?island='+crypto.randomUUID().replaceAll('-','')
try{
 const pages=await Promise.all([0,1].map(()=>browser.newPage({viewport:{width:740,height:375},hasTouch:true})))
 const errors=[]
 const events=[[],[]]
 for(const [i,p] of pages.entries()){
 p.on('pageerror',e=>{console.error(e);errors.push(e)})
 p.on('websocket',ws=>{if(ws.url().includes('/ws/'))ws.on('framereceived',f=>events[i].push(decode(f.payload)))})
 await p.goto(url)
 await p.waitForSelector('footer')
 await p.waitForSelector('aside',{state:'hidden',timeout:15000})
 }
 const [a,b]=pages
 await a.getByText('2/8').waitFor()
 await a.getByText('置く').tap()
 await b.waitForTimeout(1200)
 const first=events[1].find(e=>e.type==='edit')
 assert.equal(first?.edit[1],1)
 await b.reload()
 await b.waitForSelector('footer')
 await b.waitForSelector('aside',{state:'hidden'})
 assert.deepEqual(events[1].filter(e=>e.type==='hello').at(-1).edits,[first.edit])
 await a.getByText('壊す').tap()
 await b.waitForTimeout(1100)
 assert.deepEqual(events[1].filter(e=>e.type==='edit').at(-1).edit,[first.edit[0],0])
 await a.getByText('招待').tap()
 await a.locator('section input').waitFor()
 assert.equal(await a.locator('section input').inputValue(),url)
 assert.deepEqual(errors,[])
 console.log('Two clients joined, placed, reloaded, removed and invited successfully.')
}finally{await browser.close()}
