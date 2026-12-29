import {cpSync, mkdirSync, writeFileSync, readFileSync, readdirSync, copyFileSync} from 'node:fs'
import {contents, num, layout, home} from './layout.mjs'
import {chapter, topic, labs, sources, guide} from './lessons.mjs'
import {topics, topicIndex} from './topics.mjs'
import {benchmark} from './benchmark.mjs'
import {gallery, studies, experiment} from './studies.mjs'
import {research} from './research.mjs'

mkdirSync('dist/en',{recursive:true})
writeFileSync('dist/.nojekyll','')
cpSync('site/assets','dist/assets',{recursive:true})
cpSync('data','dist/data',{recursive:true,filter:p=>p==='data'||/\.(csv|json)$/.test(p)})

const asset = (from,to) => copyFileSync('node_modules/'+from,'dist/assets/'+to)
mkdirSync('dist/assets/fonts',{recursive:true})
for (const [pkg,weight] of [['@fontsource-variable/newsreader','wght'],['@fontsource-variable/dm-sans','wght'],['@fontsource/ibm-plex-mono','400']]) {
  const face = pkg.split('/')[1]
  for (const style of face==='newsreader'?['normal','italic']:['normal']) {
    asset(`${pkg}/files/${face}-latin-${weight}-${style}.woff2`,`fonts/${face}-${style}.woff2`)
  }
  const notice = readFileSync('node_modules/'+pkg+'/LICENSE','utf8').replace(/[ \t]+$/gm,'')
  writeFileSync('dist/assets/licenses/'+face+'.txt',notice)
}
asset('katex/LICENSE','licenses/katex.txt')
asset('katex/dist/katex.min.css','katex.min.css')
for (const name of readdirSync('node_modules/katex/dist/fonts').filter(f=>f.endsWith('.woff2'))) {
  asset('katex/dist/fonts/'+name,'fonts/'+name)
}
mkdirSync('dist/assets/pyodide',{recursive:true})
for (const f of ['pyodide.js','pyodide.asm.js','pyodide.asm.wasm','pyodide-lock.json','python_stdlib.zip']) {
  asset('pyodide/'+f,'pyodide/'+f)
}

for (const lang of ['zh','en']) {
  const t = (cn,en) => lang==='zh'?cn:en
  const reference = `import {setupGuide} from './guide.js'\nsetupGuide(${JSON.stringify(guide(lang))})\n`
  writeFileSync(`dist/assets/guide-${lang}.js`,reference)
  function write(page, title, main, scripts) {
    const html = layout(t,page,title,main,scripts)
    const localized = lang==='zh' ? html : html.replaceAll('="assets/','="../assets/').replaceAll('="data/','="../data/')
    writeFileSync(`dist/${t('','en/')}${page}.html`,localized.replace(/[ \t]+$/gm,'')+'\n')
  }
  write('index',t('张量的欧氏几何','Euclidean Geometry of Tensors'),home(t),['triangle'])
  write('lab',t('交互实验','Playground'),labs(t),['triangle','lab','matrix-focus'])
  write('sources',t('参考文献','Reading'),sources(t))
  write('experiments',t('机器学习实验','Machine learning experiments'),gallery(t))
  studies(t).forEach((study,i)=>{
    if(!study.page) return
    const scripts=['study','python']
    if(['digits','completion','joint'].includes(study.id)) scripts.push('matrix-focus')
    write(study.id,study.title,experiment(t,study,i),scripts)
  })
  write('compare',t('模型对比','Benchmarks'),benchmark(t),['benchmark'])
  write('prelude',t('把公式读成循环','Read formulas as loops'),chapter(t,-1),['python','lesson'])
  contents.forEach(([cn,en],i) => write('chapter-'+num(i),t(cn,en),chapter(t,i),['python','lesson']))
  write('research',t('组合泛化','Compositional generalization'),research(t),['research','matrix-focus'])
  write('frontier',t('数学前沿','Frontier'),topicIndex(t))
  topics.forEach(([slug,cn,en],i)=>write(slug,t(cn,en),topic(t,i),['python']))
}
