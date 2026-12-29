import {rankKeys} from './study-math.js'
import {t, byId, show, point, percent, grid} from './study-ui.js'

// The two follow-ups keep only the selected public trial in the URL fragment.
function trialLink(controls, render, readCell, writeCell) {
  const fields=Object.entries(controls)
  function restore(){
    const params=new URLSearchParams(location.hash.slice(1))
    for(const [name,select] of fields){
      const value=params.get(name)
      const options=[...select.options]
      const choice=options.find(o=>o.value===value) ?? options.find(o=>o.defaultSelected) ?? options[0]
      select.value=choice.value
    }
    if(readCell) readCell(params)
    render()
  }
  function change(){
    const params=new URLSearchParams(fields.map(([name,select])=>[name,select.value]))
    if(writeCell) writeCell(params)
    history.replaceState(null,'','#'+params)
    render()
  }
  for(const [,select] of fields) select.onchange=change
  window.addEventListener('hashchange',restore)
  restore()
  return change
}

export function joint({fits,coverage}){
  const model=byId('joint-model'), regime=byId('regime'), seed=byId('joint-seed')
  let selected=45
  const cells=grid('contest',choose)
  const cases=[...document.querySelectorAll('[data-query]')]
  function choose(index){
    selected=index
    change()
  }
  function update(){
    const matches=row=>row.seed===Number(seed.value) && row.regime===regime.value
    const {counts}=coverage.find(matches)
    const {scores}=fits.find(row=>matches(row) && row.model===model.value)
    const results=scores.map(rankKeys)
    results.forEach(({i,j,win,tie},n)=>{
      const cell=cells[n]
      const held=counts[n]===0
      cell.className=(win?'hit':tie?'tie':'miss')+(held?' held':'')
      cell.setAttribute('aria-pressed',String(n===selected))
      const status=win?t('独赢','Win'):tie?t('并列','Tie'):t('落后','Loss')
      const exposure=held?t('未见','Unseen'):t('已见','Seen')
      cell.title=point([i,j])+' · '+status+' · '+exposure
      cell.setAttribute('aria-label',cell.title)
      cell.textContent=win?'✓':tie?'=':'×'
    })
    const {i,j,target,margin}=results[selected]
    document.querySelectorAll('.row-labels span').forEach((s,n)=>s.classList.toggle('active',i===n))
    document.querySelectorAll('.column-labels span').forEach((s,n)=>s.classList.toggle('active',j===n))
    show('joint-query',point([i,j])+' → '+point([target,j]))
    show('wins',results.filter(q=>q.win).length+'/64')
    show('exposure',counts[selected])
    show('margin',signed(margin))
    const row=scores[selected]
    const scale=Math.max(...row.map(Math.abs))
    byId('logits').innerHTML=row.map((score,k)=>{
      const size=scale?50*Math.abs(score)/scale:0
      return `<div class="logit ${k===target?'target':''}">
        <span>(${k}, ${j})</span><span class="axis"><i style="${score>=0?'left':'right'}:50%;width:${size}%"></i></span>
        <span>${score.toFixed(4)}</span></div>`
    }).join('')
    let passed=0
    for(const button of cases){
      const index=Number(button.dataset.query)
      const gap=scores[index][0]-scores[index][4]
      const correct=results[index].target===0?gap>0:gap<0
      passed+=Number(correct)
      button.querySelector('strong').textContent=(correct?'✓ ':'× ')+signed(gap)
      button.setAttribute('aria-pressed',String(index===selected))
    }
    show('signs',passed+'/4')
  }
  for(const button of cases) button.onclick=()=>cells[Number(button.dataset.query)].click()
  const change=trialLink({model,regime,seed},update,params=>{
    const i=params.get('i'), j=params.get('j')
    selected=/^[0-7]$/.test(i) && /^[0-7]$/.test(j)?8*Number(i)+Number(j):45
  },params=>{
    params.set('i',Math.floor(selected/8))
    params.set('j',selected%8)
  })
}

function signed(n) {
  const digits=n!==0 && Math.abs(n)<0.0005 ? n.toExponential(2) : n.toFixed(3)
  return (n>0?'+':'')+digits
}

export function renaming({books,runs,results}){
  const book=byId('codebook'), policy=byId('policy'), trial=byId('trial')
  const svg=byId('mapping'), trace=byId('trace')
  function update(){
    const mean=trial.value==='mean'
    const row=(mean?results:runs).find(r=>r.codebook===book.value && r.model===policy.value &&
      (mean || r.seed===Number(trial.value)))
    const {permutation}=books.find(b=>b.id===book.value)
    svg.setAttribute('aria-label',permutation.map((v,k)=>k+' → '+v).join(', '))
    const x=i=>26+44*i
    const from=Number(trace.value), to=permutation[from]
    const curve=(i,v)=>`M${x(i)} 39 C${x(i)} 80 ${x(v)} 80 ${x(v)} 121`
    svg.innerHTML=permutation.map((v,i)=>`<path d="${curve(i,v)}" fill="none" stroke="#92a9f1" stroke-width="2"/>`).join('')+
      `<path d="${curve(from,to)}" fill="none" stroke="#b64714" stroke-width="3.5"/>`+
      permutation.map((_,i)=>`<g transform="translate(${x(i)} 0)" text-anchor="middle" font-size="16">
      <circle cy="24" r="15" fill="${i===from?'#b64714':'#eaf0ff'}"/><text y="30" fill="${i===from?'white':'#16378d'}">${i}</text>
      <circle cy="136" r="15" fill="${i===to?'#b64714':'#16378d'}"/><text y="142" fill="white">${i}</text></g>`).join('')
    show('renamed',to)
    show('hardCount',row.hard_correct+'/'+(mean?80:16))
    show('sampleCount',row.correct.toLocaleString('en-US')+'/'+(mean?'10,240':'2,048'))
    for(const metric of ['accuracy','expected','strict','hard']){
      const label=byId('rate-'+metric)
      label.textContent=percent(row[metric])
      label.parentElement.nextElementSibling.firstElementChild.style.width=label.textContent
    }
  }
  trialLink({book,policy,seed:trial,trace},update)
}
