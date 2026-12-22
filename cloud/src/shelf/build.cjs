// Bundle the isolated route into a single local ES module outside the offline shell.
const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const mark=require('../brand.js').word({h:16,on:'var(--green)'});
const markup=read('shell.html').replace('<!-- logo -->',mark);
const css=read('shelf.css').replaceAll(':root','.surface').replace(/\bbody\b/g,'.surface')+
  '\n.surface{position:relative;height:100dvh;overflow-y:auto;overscroll-behavior:contain}.surface.reading{overflow:hidden}';
const code=['editions.js','jackets.js','shelf.js','curate.js'].map(read).join('\n');
fs.writeFileSync(process.argv[2],[
 'export const programme='+read('programme.json')+';',
 'const markup='+JSON.stringify(markup)+',styles='+JSON.stringify(css)+';',
 read('mount.js'),
 'function run(app,scope,root,sets,library){',code,'return ()=>events.abort();','}'
].join('\n'));
