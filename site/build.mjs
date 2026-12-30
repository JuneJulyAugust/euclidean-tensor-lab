import {cpSync, mkdirSync, writeFileSync, readFileSync, readdirSync, copyFileSync} from 'node:fs'
import {contents, num, layout, home} from './layout.mjs'
import {chapter, topic, labs, sources, guide} from './lessons.mjs'
import {topics, topicIndex} from './topics.mjs'
import {mnist} from './mnist.mjs'
import {research} from './research.mjs'
import {highlights} from './highlights.mjs'
import {studies, studyNav, neuralStudy} from './neural.mjs'

mkdirSync('dist/en',{recursive:true})
writeFileSync('dist/.nojekyll','')
const retired = new Set(['benchmark.js','cyclic.js','followups.js','matrix-focus.js','study-math.js','study-ui.js','study.js'])
cpSync('site/assets','dist/assets',{recursive:true,filter:path=>!path.endsWith('.DS_Store') && !retired.has(path.split('/').at(-1))})
cpSync('data','dist/data',{recursive:true,filter:p=>p==='data'||/^data\/(mnist|template_|probe_|hidden_|attention_).*\.(csv|json)$/.test(p)})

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
  write('index',t('张量的欧氏几何','Euclidean Geometry of Tensors'),home(t),['puzzle'])
  write('highlights',t('研究亮点','Research highlights'),highlights(t))
  write('lab',t('几何实验','Geometry lab'),labs(t),['triangle','lab','network'])
  write('sources',t('参考文献','Reading'),sources(t))
  studies.forEach(([slug,cn,en,script],i)=>write(slug,t(cn,en),neuralStudy(t,i),script?['python',script]:['python']))
  write('mnist',t('MNIST 手写数字识别','Recognizing MNIST digits'),studyNav(t,'mnist')+mnist(t),['mnist','python'])
  write('prelude',t('四个角的谜题','A four-corner puzzle'),chapter(t,-1),['python','lesson'])
  contents.forEach(([cn,en],i) => write('chapter-'+num(i),t(cn,en),chapter(t,i),i===4?['python','lesson','network']:['python','lesson']))
  write('research',t('先减掉共同模板，再压缩','Subtract a common template before compression'),studyNav(t,'research')+research(t),['python','research'])
  write('frontier',t('数学前沿','Frontier'),topicIndex(t))
  topics.forEach(([slug,cn,en],i)=>write(slug,t(cn,en),topic(t,i),['python']))
}
