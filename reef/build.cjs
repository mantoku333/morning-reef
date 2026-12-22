// Build a self-contained Pages site. Only dist/ is published.
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
const read = p => fs.readFileSync(p,'utf8');
const image = p => 'data:image/png;base64,' + fs.readFileSync(p).toString('base64');
const state = JSON.parse(read('reef/state.json'));
state.catalog = JSON.parse(read('reef/species.json'));
const three = path.dirname(require.resolve('three'));
const script = read('web/lagoon.js').replace('@NOI@',image('noise.png')).replace('@CAU@',image('caustic.png'));
const bundle = '<script>/*' + read(path.join(three,'../LICENSE')) + '*/\n' +
  read(path.join(three,'three.min.js')) + '</script><script>\n' + script + '</script>';
const page = read('web/lagoon.html')
  .replace('@STATE@',()=>JSON.stringify(state).replaceAll('<','\\u003c'))
  .replace('@CODE@',()=>bundle);
fs.mkdirSync('dist',{recursive:true});
fs.writeFileSync('dist/index.html',page);
fs.copyFileSync('reef/state.json','dist/state.json');
fs.mkdirSync('frames',{recursive:true});
async function render(){
  const browser = await chromium.launch({
    executablePath:process.env.CHROME || '/usr/bin/google-chrome',
    headless:true, args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']
  });
  try {
    const tab = await browser.newPage({viewport:{width:800,height:450}});
    const errors=[];
    tab.on('pageerror',e=>errors.push(e.message));
    tab.on('console',m=>{ if(m.type()==='error')errors.push(m.text()) });
    await tab.addInitScript(()=>{window.__REEF_CAPTURE__=true});
    await tab.goto(pathToFileURL(path.resolve('dist/index.html')).href);
    await tab.waitForFunction(()=>typeof window.reefFrame==='function');
    console.log(await tab.locator('#stats').textContent());
    for(let i=0;i<72;i++){
      const png=await tab.evaluate(k=>window.reefFrame(k/72),i);
      if(errors.length) throw new Error(errors.join('\n'));
      fs.writeFileSync('frames/'+i+'.png',Buffer.from(png,'base64'));
      if(i%12===0)console.log('Frame',i);
    }
  } finally {await browser.close()}
}
render().catch(e=>{console.error(e);process.exitCode=1});
