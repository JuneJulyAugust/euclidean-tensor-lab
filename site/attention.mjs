function patchGrid(id, title) {
  const buttons = Array.from({length:16}, (_,i) =>
    `<button data-patch="${i}"><span>${i}</span>${id==='attention-target'?'<b></b>':''}</button>`)
  return `<div>
    <strong>${title}</strong>
    <div id="${id}" role="group" aria-label="${title}">
      ${id==='attention-source'?'<canvas width="28" height="28" aria-hidden="true"></canvas>':''}
      ${buttons.join('')}
    </div>
  </div>`
}

function terms(id, title, labels) {
  return `<details>
    <summary>${title}</summary>
    <table aria-label="${title}">
      <thead><tr>${labels.map(label=>`<th scope="col">${label}</th>`).join('')}</tr></thead>
      <tbody id="${id}"></tbody>
    </table>
  </details>`
}

export function attention(t) {
  const patch = t('位置','Slot')
  return `<section id="attention-trace" aria-label="${t('追踪自注意力','Trace self-attention')}">
    <p id="attention-loading" role="status">${t('正在读取模型记录…','Loading the recorded predictions…')}</p>
    <div id="attention-controls" hidden>
      <div class="attention-picker">
        <div id="attention-samples" role="group" aria-label="${t('原始测试图','Original test image')}"></div>
        <label>${t('查询与键的维数 · 种子 0','Query and key width · Seed 0')}
          <select id="attention-model">
            ${[1,4,8,32].map(k=>`<option value="k${k}"${k===8?' selected':''}>k = ${k} · ${t('有位置向量','with position')}</option>`).join('')}
            <option value="k8_no_position">k = 8 · ${t('无位置向量','without position')}</option>
          </select>
        </label>
      </div>
      <label class="attention-order"><input id="attention-reverse" type="checkbox">
        ${t('倒排图块（0 ↔ 15，1 ↔ 14，依此类推），块内像素不动。','Reverse the patches (0 ↔ 15, 1 ↔ 14, …). Keep pixels inside each patch in place.')}
      </label>
      <div id="attention-prediction" role="status"><span></span><span></span><span></span></div>
      <p>${t('先选一个发出查询的位置，再选一个提供键和值的位置。点击方格或用方向键移动。位置从左上角的 0 开始，逐行编号。','Pick a query, then a key and value. Click or use the arrow keys. Slots start at 0 in the upper left and run across each row.')}</p>
      <div class="attention-maps">
        ${patchGrid('attention-source',t('1 · 查询来自哪一块？','1 · Which patch asks?'))}
        ${patchGrid('attention-target',t('2 · 它给各块多少权重？','2 · How much weight goes to each?'))}
      </div>
      <p>${t('蓝色越深，当前查询分给这一位置的权重越大。最深色对应本行最大值。选择方格只改变查看的步骤，预测来自上方选定的模型、图片和顺序。','Darker blue means greater weight for this query. The darkest cell is the row maximum. Selecting a cell inspects a calculation. The recorded prediction depends on the model, image and patch order above.')}</p>
      <div class="attention-calculation">
        <strong id="attention-path" aria-live="polite"></strong>
        <p>${t('把查询和键的对应项相乘再相加，得到点积。除以维数的平方根得到分数。','Multiply matching entries of the query and key and add the products. Divide this dot product by the square root of the width.')}</p>
        <output id="attention-score"></output>
        ${terms('attention-products',t('逐项核对点积','Check each product'),[t('项','Index'),t('查询','Query'),t('键','Key'),t('乘积','Product')])}
        <p>${t('从每个分数减去本行最大值，再取指数。把所选位置的指数值除以全部 16 个指数值之和。','Subtract the row maximum from each score and exponentiate. Divide the selected result by the sum of all 16 results.')}</p>
        <output id="attention-normalize"></output>
        ${terms('attention-exponents',t('展开分母中的 16 项','Inspect all 16 terms in the denominator'),[patch,t('分数','Score'),t('减最大值','Shifted'),t('指数值','Exp')])}
        <p>${t('取各块值向量的第 0 项，分别乘以权重，再把 16 项相加。这里先列所选位置的贡献，再加其余 15 项。','Multiply entry 0 of each value vector by its weight and add all 16 products. Start with the selected contribution, then add the other 15.')}</p>
        <output id="attention-sum"></output>
        ${terms('attention-values',t('核对加权和','Check the weighted sum'),[patch,t('权重','Weight'),t('值的第 0 项','Value [0]'),t('贡献','Product')])}
      </div>
      <p>${t('这个和是注意力头输出的第 0 项。后面还有输出投影和分类等运算。浏览器用保存的查询、键和值重算此过程，最后才舍入显示。','The sum gives entry 0 of the attention head. Output projection and classification still follow. The browser recomputes these steps from saved queries, keys and values and rounds only for display.')}</p>
    </div>
  </section>`
}
