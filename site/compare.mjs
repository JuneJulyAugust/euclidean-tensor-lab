import {round} from './rounds.mjs'

export function comparison(t,slug) {
  const {title,description,labels,runs,image,unit='',digits=0} = round(t,slug)
  const format = n=>n.toLocaleString('en-US',{minimumFractionDigits:digits,maximumFractionDigits:digits})
  for (const {values,total} of runs) {
    if (values.length!==labels.length || values.some(v=>!Number.isFinite(v) || v<0 || (total!=null && v>total))) {
      throw new Error('Invalid comparison data for '+slug)
    }
  }
  const limit = Math.max(...runs.map(({values,total})=>total??Math.max(...values)))
  return `<section id="comparison" aria-labelledby="compare-title">
    <h3 id="compare-title">${title}</h3>
    <p>${description}</p>
    ${image?`<figure>
      <script type="application/json">${JSON.stringify(image.pixels)}</script>
      <canvas width="28" height="28" role="img" aria-labelledby="compare-caption"></canvas>
      <figcaption id="compare-caption">${image.caption}</figcaption>
    </figure>`:''}
    <fieldset>
      <legend>${t('选择一次训练','Choose a training run')}</legend>
      <div class="compare-controls">
        ${runs.map((_,i)=>`<label><input type="radio" name="compare-run" value="${i}" ${i===0?'checked':''}>
          ${t(`第 ${i+1} 次`,`Run ${i+1}`)}</label>`).join('')}
      </div>
    </fieldset>
    <div aria-live="polite" aria-atomic="true">
      ${runs.map(({values,total,note},i)=>`<div class="compare-run" ${i===0?'':'hidden'}>
        <dl>${values.map((value,j)=>`<div>
          <dt>${labels[j]}</dt>
          <dd>${format(value)}${total==null?'':' / '+format(total)}${unit?' '+unit:''}
            <span class="compare-track" aria-hidden="true"><i style="width:${limit?100*value/limit:0}%"></i></span></dd>
        </div>`).join('')}</dl>
        <p>${note}</p>
      </div>`).join('')}
    </div>
    <small>${t('所有横条使用相同刻度','Every bar uses the same scale')} · 0 – ${format(limit)} ${unit}</small>
  </section>`
}
