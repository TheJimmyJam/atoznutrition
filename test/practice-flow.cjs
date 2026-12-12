// Browser test for the practice site. Route every request locally, including real-mode submits.
// Run with Node and Playwright using a local Chromium install.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {chromium} = require('playwright')
const root = path.join(__dirname, '..', 'practice')
const profile = fs.readFileSync(path.join(root,'profile.js'),'utf8')
const data = JSON.parse(profile.slice(profile.indexOf('{')))
async function run(browser) {
  const page = await browser.newPage({viewport:{width:390,height:844}, serviceWorkers:'block'})
  page.setDefaultTimeout(6000)
  let calls = [], failures=[], origin
  const liveHome = 'https://atoznutrition.netlify.app/practice/'
  const preview = 'https://myatoz.cannoncodeconnect.com/'
  const server = 'https://clients.cannoncodeconnect.com/api/social-lead/'
  const response = {ok:true, fit:true, next:{kind:'booking',url:'https://practicebetter.io/'}}
  await page.route('**/*', async route=>{
    const req=route.request()
    if (req.method()==='GET' && req.url().startsWith(origin)) {
      const file = req.url().slice(origin.length) || 'index.html'
      if (file.includes('..') || file.startsWith('/')) return route.abort()
      return route.fulfill({path:path.join(root,file)})
    }
    calls.push([req.url(),req.method(),req.postDataJSON()])
    if(req.url()===server+'page' || req.url()===server+'submit') return route.fulfill({status:req.url().endsWith('page')?200:201,json:req.url().endsWith('page')?data:response, headers:{'Access-Control-Allow-Origin':new URL(origin).origin}})
    return route.abort()
  })
  page.on('pageerror',e=>failures.push(e))
  async function load(url) {
    origin = url.split('#')[0]
    await page.goto('about:blank')
    await page.goto(url)
    if (url!==liveHome+'#inquire') await page.locator('.hero .button').click()
  }
  const press = name=>page.getByRole('button',{name,exact:true}).click()
  const slot = name=>page.getByRole('radio',{name,exact:true}).check()
  const field = name=>page.locator('input[name="'+name+'"]')
  const visible = text=>page.getByText(text,{exact:true}).waitFor()
  async function choose(value) {
    await page.locator('input[type=radio][value='+value+']').check()
    await press('Next')
  }
  async function quiz(first='both',when='soon') {
    for(const x of [first,when,'mid','online','friend']) await choose(x)
  }
  await load(preview+'#inquire')
  await visible('Preview · Nothing will be sent')
  await press('Try an example')
  await press('Edit answers')
  await choose('fitness')
  await press('Back')
  assert(await page.locator('input[value=fitness]').isChecked())
  await press('Start over')
  await quiz()
  await press('Review')
  await visible('Enter your name using at least two characters.')
  await press('Fill example details')
  await field('phone').fill('bad')
  await press('Review')
  await visible('Start with a number or +, or leave the phone blank.')
  await field('phone').fill('')
  await press('Review')
  await page.keyboard.press('Escape')
  await page.locator('#intake').waitFor({state:'hidden'})
  await page.waitForFunction(()=>!document.getElementById('flow').children.length)
  await page.locator('.hero .button').click()
  assert.equal(await field('name').inputValue(),'')
  assert.equal(await field('email').inputValue(),'')
  await press('Fill example details')
  await press('Review')
  await press('See my next step')
  await slot('Tuesday at 9 AM')
  await press('Preview booking')
  await visible('Tuesday at 9 AM Pacific time')
  await press('Start over')
  await quiz('habits','browsing')
  await press('Fill example details')
  await press('Review')
  await press('See my next step')
  await press('Get the free guide')
  assert(await page.locator('#guide').isVisible())
  await load(liveHome)
  await press('Try an example')
  await press('See my next step')
  assert.deepEqual(calls,[])
  assert.deepEqual(failures,[])
  console.log('Preview passes. No forms, pixels or other requests left browser.')
  await load(liveHome+'#inquire')
  await quiz()
  await field('name').fill('Sam Example')
  await field('email').fill('sam@example.com')
  await press('Review')
  await press('Send inquiry')
  await visible('Your inquiry reached A to Z Nutrition.')
  assert.equal(await page.locator('#intake a').count(),0)
  assert.deepEqual(calls.map(x=>x[0]),[server+'page',server+'submit'])
  assert.deepEqual(calls[1][2],{slug:'atoz',goal:'both',timeline:'soon',budget:'mid',location:'online',source:'friend',name:'Sam Example',email:'sam@example.com',phone:null,tips:false,website:''})
  assert.deepEqual(failures,[])
  console.log('Designated host only, intercepted lead test passed. Body exact, generic link suppressed.')
}
;(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--mute-audio','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});try{await run(browser)}finally{await browser.close()}})().catch(e=>{console.error(e); process.exitCode=1})
