import {readFileSync} from 'node:fs'
import {icon, repo} from './layout.mjs'

const {config,results} = JSON.parse(readFileSync('data/summary.json','utf8'))
const examples = JSON.parse(readFileSync('data/examples.json','utf8'))
export function benchmark(t) {
  const tasks = {
    aligned: [t('同序','Aligned'),'(i, j)', t('只需比较对应字段。三种模型都找到了正确答案。比较它们分配给正确答案的概率。','Only matching fields need to interact. All three models recovered every answer. Compare how much probability they assigned to those answers.')],
    crossed: [t('交叉','Crossed'),'(j, i)',t('两张表无法直接比较交叉字段。加入交叉配对后，四张表在这些测试查询上全部答对。','Two tables cannot compare opposite fields directly. Adding the two crossed comparisons recovered every test answer.')],
    mixed: [t('模加法','Modular sum'),'((i + j) mod 8, j)',t('只比较第二字段，并列时取最小值，就能答对 6,941 / 10,240 次（67.78%）。两个查表模型都接近这条基线。','Using only the second field and picking the smallest tied value gets 6,941 / 10,240 right (67.78%). Both table models are close to this baseline.')]
  }
  const names = {factorized:t('两张表','Two tables'),all_pairs:t('四张表','Four tables'),transformer:'Transformer'}
  const rows = task => results.filter(r=>r.task===task)
  const pc = val => (100*val).toFixed(2)+'%'
  const sample = config.seeds.length * config.test_size
  const taskData = Object.entries(tasks).map(([task,[label,formula,finding]])=>{
    const e=examples[task]
    return `<section data-task="${task}" ${task!=='mixed'?'hidden':''}>
    <h2>${label} <span class="formula">${formula}</span></h2>
    <p>${t('从下方八条记录中找出查询','Find the value for query')} <b>(${e.query.join(', ')})</b> ${t('对应的值。点击任意记录来核对。','among eight records. Pick a key to check your answer.')}</p>
    <div class="records">${e.records.map((record,i)=>`<button data-target="${i===e.slot}">(${record.key.join(',')})<strong>${record.value}</strong></button>`).join('')}</div>
    <p class="feedback" aria-live="polite" data-good="${t('正确，答案为','Correct. The value is')} ${e.answer}" data-miss="${t('再试一次，目标键是','Try again. Look for')} (${e.records[e.slot].key.join(', ')})">${t('上面是键，下面是值。样本取自种子 0 的测试集。','Keys appear above their values. This test example comes from seed 0.')}</p>
    <h3>${t('测试集表现','Test performance')}</h3>
    <div class="scroll"><table><thead><tr>${[t('模型','Model'),t('参数','Parameters'),t('答对数','Correct'),t('准确率 ± 标准差','Accuracy ± SD'),t('交叉熵 / 奈特','Loss / nats'),t('训练 / 秒','Train / s'),t('推理 / 毫秒每批','Infer / ms per batch')].map(x=>`<th>${x}</th>`).join('')}</tr></thead>
    <tbody>${rows(task).map(r=>`<tr><th scope="row" class="${r.model}">${names[r.model]}</th><td>${r.parameters.toLocaleString('en-US')}</td><td>${Math.round(r.accuracy*sample).toLocaleString('en-US')}</td><td>${pc(r.accuracy)} ± ${pc(r.accuracy_sd)}</td><td>${r.loss.toFixed(5)}</td><td>${r.train_seconds.toFixed(3)}</td><td>${r.batch_ms.toFixed(3)}</td></tr>`).join('')}</tbody></table></div>
    <p>${finding}</p>
    </section>`
  }).join('')
  return `<div class="page-top"><a class="eyebrow" href="experiments.html">${t('机器学习实验','Machine learning')} / 04</a>
  <h1>${t('模型对比','Model benchmarks')}</h1>
  <p>${t('单层 Transformer 和两种查表模型都能学会同序检索。把查询的两个字段相加再取余数，三者就拉开了差距。','One Transformer layer and two table models all learned direct lookup. Their results diverged when retrieval required adding the two query fields modulo eight.')}</p></div>
  <div class="report">
  <div class="tabbar">${Object.entries(tasks).map(([id,[label]])=>`<a href="#${id}">${label}</a>`).join('')}</div>
  <p>${t('每次切换都使用重新训练的模型。每项任务有五次独立训练，每个模型共测试 10,240 次。准确率旁的标准差表示五次训练结果的波动。交叉熵是正确答案的平均负对数概率，越小越好。','Models train afresh on each task. Five runs per model give 10,240 test queries per task. SD is the sample standard deviation across runs. Cross-entropy is the mean negative log probability of the correct answer. Lower is better.')}</p>
  ${taskData}
  <div class="chart-box">
    <div class="section-head"><h3>${t('训练过程中的验证表现','Validation during training')}</h3>
    <select id="metric" aria-label="${t('指标','Metric')}"><option value="accuracy">${t('准确率','Accuracy')}</option><option value="loss">${t('交叉熵','Cross-entropy')}</option></select></div>
    <svg viewBox="0 0 750 260" role="img" id="curves" aria-label="${t('验证曲线','Validation curves')}"></svg>
    <label class="step">${t('更新步数','Step')} <output id="step"></output><input type="range" min="0" max="${results[0].curve.length-1}" value="5" id="checkpoint"></label>
    <div class="legend">${Object.entries(names).map(([id,name])=>`<span class="${id}">${name} <b id="${id}"></b></span>`).join('')}</div>
    <p class="note">${t('每个点是同一步五次运行的平均值，每次使用固定的 1,024 条验证样本。拖动滑块核对数值。重合的曲线可能互相遮挡。','Each point averages five runs at the same step, using 1,024 fixed validation queries per run. Drag to read exact values. Matching lines can overlap.')}</p>
  </div>
  <h2>${t('怎样比较才公平？','What does this comparison isolate?')}</h2>
  <p>${t('三种模型看见相同的查询和八个键，使用相同的读出规则。两张表只比较同序字段。四张表允许全部四种配对。Transformer 将查询和键编码成九个向量，经一层双头自注意力和前馈网络，再做点积打分。','All models see the same query and eight keys and use the same value decoder. Two tables compare corresponding fields. Four tables allow all four pairings. The Transformer encodes nine vectors with one two-head attention layer and a feed-forward block before scoring keys by dot product.')}</p>
  <p>${t('本实验借鉴了张量分解中限制配对的思想。参数量、运算和非线性不同，差距不能单独归因于注意力。测试样本独立抽取，但键和查询在训练中可能出现过。','Restricted tensor decompositions motivate the pair choices. Parameter counts, operations and nonlinearities differ, so the gap cannot be attributed to attention alone. Test draws are independent, but their keys and queries can recur in training.')}</p>
  <p>${config.cpu} · PyTorch ${config.torch} · ${t('单线程 CPU，Adam 更新 200 步，学习率 0.01，每批 64 条。训练耗时涵盖前向、反向与参数更新。推理预热 10 批，再重复计时 100 批。耗时为五次平均值，只代表这台机器上的实现。','One CPU thread, 200 Adam steps, learning rate 0.01 and 64 samples per batch. Training includes forward, backward and updates. Inference timed 100 repeated batches after 10 warmups. Times average five trials on this machine.')}</p>
  <div class="downloads"><a href="${repo}/blob/main/experiments/README${t('.zh','')}.md">${t('实验设计与复现','Methods and reproduction')} ${icon('up')}</a> <a download href="data/runs.csv">${t('逐次结果','Test runs')} CSV ↓</a><a download href="data/curves.csv">${t('验证曲线','Validation')} CSV ↓</a></div>
  <a class="primary" href="research.html">${t('继续研究未见过的查询','Explore unseen queries')} ${icon('arrow')}</a>
  <script type="application/json" id="runs">${JSON.stringify(results)}</script></div>`
}
