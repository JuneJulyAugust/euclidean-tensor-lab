const percent = n=>(n*100).toFixed(2)+'%'
const count = n=>n.toLocaleString('en-US')
function select(id,label,choices,selected) {
  return `<label>${label}<select id="${id}">${Object.entries(choices).map(([v,name])=>`<option value="${v}" ${v===String(selected)?'selected':''}>${name}</option>`).join('')}</select></label>`
}

function stats(labels) {
  return `<div class="numbers" aria-live="polite">${Object.entries(labels).map(([id,label])=>`<div><small>${label}</small><output id="${id}"></output></div>`).join('')}</div>`
}

function table(t,names,results,columns) {
  const titles=[t('模型','Model'),t('参数量','Parameters'),...columns.map(([title])=>title)]
  return `<div class="scroll" tabindex="0"><table><thead><tr>${titles.map(label=>`<th scope="col">${label}</th>`).join('')}</tr></thead><tbody>
  ${Object.entries(names).map(([model,label])=>{
    const runs=results.filter(r=>r.model===model)
    return `<tr><th scope="row">${label}</th><td>${count(runs[0].parameters)}</td>${columns.map(([,value])=>`<td>${value(runs)}</td>`).join('')}</tr>`
  }).join('')}</tbody></table></div>`
}

export {percent, count, select, stats, table}
