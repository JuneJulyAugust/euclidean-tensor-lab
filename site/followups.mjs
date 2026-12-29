import {select, stats, table, count, percent} from './study-controls.mjs'

const share=t=>`<p class="note saved-trial">${t('复制浏览器网址或切换语言，可以保留当前实验设置。','Copy the page address or switch languages to keep these settings.')}</p>`
const total = (rows,key)=>rows.reduce((sum,row)=>sum+row[key],0)

export function joint(t,{config,records,fits,coverage}) {
  const models={all_pairs:t('四张配对表','Pair tables'),joint:t('联合表','Joint table'),transformer:'Transformer'}
  const regimes={all:t('全部 64 种','All 64 pairs'),split:t('只看 48 种','Only 48 pairs')}
  const indices=Array.from({length:config.field_size},(_,i)=>`<span>${i}</span>`).join('')
  const testColumn=(split,title)=>[title, rows=>{
    const tests=rows.filter(row=>row.split===split)
    const hits=total(tests,'correct')
    const trials=tests.length*config.test_size
    return `${percent(hits/trials)} · ${total(tests,'strict_correct')}/${total(tests,'queries')}`
  }]
  return {
    demo:{fits,coverage},
    intro:t('用种子 0 训练的联合表见过 200 次查询 (5,5)，这次它答对了。如果训练时从没读过这对数字呢？保留同样的目标，切换到「只看 48 种」，看它把哪个答案排在第一。','The joint table trained with seed 0 saw the query (5,5) 200 times and got it right. What if it never saw that pair? Switch to “Only 48 pairs” and see which answer moves into first place.'),
    controls:`<div class="study-tools">
      ${select('joint-model',t('模型','Model'),models,'joint')}
      ${select('regime',t('训练查询','Training'),regimes,'all')}
      ${select('joint-seed',t('种子','Seed'),config.seeds,0)}
    </div>
    <div class="duo"><div>
      <div class="indexed">
        <div class="column-labels" aria-hidden="true">${indices}</div>
        <div class="row-labels" aria-hidden="true">${indices}</div>
        <div id="contest" class="matrix"></div>
      </div>
      <div class="key"><span>${t('独占第一','Strict win')}</span><span>${t('并列第一','Tie')}</span><span>${t('落后','Loss')}</span></div>
      <p class="note">${t('每格是一对查询。行、列从 0 开始。黑框表示训练没见过。','Each cell is a query. Rows and columns start at 0. Dark borders mark withheld pairs.')}</p>
    </div><div>
      <div class="score-heading"><span>${t('查询 → 正确键','Query → target key')}</span><strong id="joint-query"></strong></div>
      <div id="logits" aria-label="${t('八个键的原始分数','Raw scores for eight keys')}"></div>
      ${stats({exposure:t('训练出现次数','Times seen'),margin:t('领先分数','Margin'),wins:t('严格胜场','Strict wins')})}
    </div></div>
    <div class="gap-check"><div class="score-heading"><strong>${t('第六章的四道题','The four checks from Chapter 6')}</strong><output id="signs"></output></div>
      <p class="note">${t('选一题看上图。下方是键 0 的分数减键 4 的分数，✓ 表示正负号符合要求。','Select a query to inspect it above. Each number is the score for 0 minus the score for 4. A tick means the sign is correct.')}</p>
      <div id="cases">${[0,4,32,36].map(n=>`<button data-query="${n}"><span>(${Math.floor(n/8)}, ${n%8})</span><strong></strong></button>`).join('')}</div>
    </div>${share(t)}`,
    body:`<p>${t('把两个数相加，除以 8 取余数，填在键的第一格。第二格照抄。比如 5 + 5 = 10，目标是 (2,5)。图中八个候选的第二格一样，正确答案要独占第一。条形从零出发，向左为负，向右为正。蓝色标出目标。领先分数等于目标分数减去最强对手的分数，换查询时坐标比例会变化。','Add the two digits and take the remainder after division by 8. Copy the second digit. For 5 + 5 = 10 the target is (2,5). All eight keys match the second digit. The target in blue must win outright. Bars extend left or right from zero. Margin is the target score minus the strongest rival. The scale adapts to each set of eight scores.')}</p>
    <p>${t('种子 0 的联合表在第一种训练中给 (2,5) 打出 2.158 分。第二种训练从头开始，(2,5) 只得 −0.658 分，赢家变成了 (7,5)。注意力模型的分数还取决于有哪些键同时出现。图中的八个候选键的位置始终固定，无法用这组分数预测另一组键的排名。','With seed 0, the joint table scores (2,5) at 2.158 after full coverage. A fresh fit withholding this query gives −0.658 and picks (7,5). The Transformer also uses the other keys as context. These eight scores apply to this candidate set alone.')}</p>
    <h2>${t('为什么多一个下标能解开四道题？','Why does one more index solve four cases?')}</h2>
    <p>${t('在','In ')}<a href="chapter-06.html">${t('第六章','Chapter 6')}</a>${t('，四张表每次只能读两个字段。比较键 (0,j) 和 (4,j) 时，分差只能是行分数加列分数。在精确算术下，两条对角线之和相等，做不出正、负、负、正这组符号。现在让一张表同时读查询的两个字段和键的第一格。多了 448 个参数，四道题就能分别调整。五次完整训练中，联合表每次都通过了这四项检验。',', four tables each read only two fields. For keys (0,j) and (4,j) the gap is a row score plus a column score. In exact arithmetic the two diagonal sums must agree, ruling out the signs +, −, −, +. Let one table read both query digits and the first key digit. These 448 extra parameters let the model adjust the four cases separately. It passed all four in each of five full-coverage fits.')}</p>
    <h2>${t('换一对从没见过的数字','Now withhold a pair')}</h2>
    <p>${t('每格先列普通测试准确率，再列严格测试答对数和总数。普通测试在 63 个对手中随机取 7 个，平分时取编号最小的值，五次共 10,240 次。严格测试逐一检查图上的查询，每种在每个种子下只测一次。三种模型在同一训练条件下读取相同批次，每批 64 条，训练 200 步。两种训练条件的抽样过程不同。','Each entry gives ordinary accuracy followed by strict wins and trials. Ordinary tests draw seven of 63 rivals, breaking ties by smallest value, with 10,240 trials over five seeds. Strict tests check each relevant cell once per seed. The three models share batches within each regime, with 200 updates of 64 records. The two regimes sample differently.')}</p>
    ${table(t,models,records,[testColumn('all',t('全覆盖 · 64 种','Full · 64')),testColumn('seen',t('部分覆盖 · 已见 48 种','Split · 48 seen')),testColumn('unseen',t('部分覆盖 · 预留 16 种','Split · 16 held out'))])}
    <p>${t('切换到只看 48 种，比较 (4,5) 和 (5,5)。两个查询都没出现过，它们在三维表里的专属权重一直是零。对这八个键，只有共用的权重能改变排名。两个查询需要不同的答案，却只能得到相同的排名。在精确算术下，每一列最多答对一个预留查询，合计最多 8/16。实测五次合计是 0/80。','With only 48 pairs, compare (4,5) and (5,5). Both were withheld. Their private entries in the triple table stay at zero. Only shared weights can change the ordering of these keys. The two queries need different answers but receive the same ranking. In exact arithmetic at most one withheld pair per column can win, at most 8/16. Across five runs the model actually won 0/80.')}</p>`
  }
}

export function renaming(t,{config,runs,results,example}) {
  const policies={phases:t('学习角度','Learn angles'),matched:t('初始角度跟着符号走','Carry starting angles'),cyclic:t('固定角度','Fixed angles')}
  const metrics={accuracy:t('随机抽测','Sampled'),expected:t('随机对手 · 允许并列胜出','Random · ties can win'),strict:t('随机对手 · 必须独赢','Random · outright'),hard:t('第二格匹配 · 必须独赢','Matching · outright')}
  const books=Object.fromEntries(config.codebooks.map(b=>[b.id,b.id==='original'?t('原编号','Original'):b.id]))
  const across=results.filter(row=>row.codebook!=='original')
  const comparisons=Object.entries(policies).map(([id,name])=>{
    const rows=across.filter(r=>r.model===id)
    const perfect=runs.filter(r=>r.model===id && r.codebook!=='original' && r.hard===1).length
    return `<tr><th scope="row">${name}</th><td>${percent(total(rows,'expected')/rows.length)}</td><td>${percent(total(rows,'strict')/rows.length)}</td><td>${total(rows,'hard_correct')} / ${config.queries*rows.length*config.seeds.length}</td><td>${perfect} / ${rows.length*config.seeds.length}</td></tr>`
  })
  return {
    demo:{books:config.codebooks,runs,results},
    intro:t('只改变数字的名字，模型就能从答对 46 题变成只答对 18 题吗？选择「学习角度」和「五次均值」，把编号方案从 2028 换到 2029，再让初始角度跟着符号一起移动。','Can renaming digits change 46 correct answers to 18? Select “Learn angles” and “Mean of 5”, then switch from labeling 2028 to 2029. Then carry each symbol’s starting angle along when you rename it.'),
    controls:`<div class="study-tools">
      ${select('codebook',t('编号方案','Labeling'),books,'2028')}
      ${select('policy',t('角度设置','Angles'),policies,'phases')}
      ${select('trial',t('种子','Seed'),Object.fromEntries([['mean',t('五次均值','Mean of 5')],...config.seeds.map(s=>[s,s])]),'mean')}
    </div><div class="duo"><div>
      <svg id="mapping" viewBox="0 0 360 160" role="img"></svg>
      <div class="trace">${select('trace',t('原编号','Original'),config.codebooks[0].permutation,3)}
        <span>→</span><span>${t('模型读到','Model reads')} <output id="renamed"></output></span></div>
      ${stats({hardCount:t('第二格匹配时独赢','Outright vs matching'),sampleCount:t('抽测答对','Sampled correct')})}
    </div><div class="metric-bars">${Object.entries(metrics).map(([id,label])=>`<div><div class="score-heading">${label}<output id="rate-${id}"></output></div><div class="track"><i></i></div></div>`).join('')}</div></div>${share(t)}`,
    body:`<p>${t('沿用','Use the ')}<a href="discovery.html">${t('实验 06','hidden circle')}</a>${t(`的八格钟。按原编号，把两个数相加再除以 8 取余数，第二格照抄，所以查询 (1,2) 的目标键是 (3,2)。编号方案 2026、种子 1 的角度模型给它打了 ${example.score.toFixed(5)} 分，只有 (7,2) 更高，得 ${example.best_other.toFixed(5)} 分。随机从 63 个对手中选 7 个，这个对手只有 1/9 的机会出现。要求所有对手的第二格都是 2，它就一定出现。`,` from experiment 06. In original labels, add the digits modulo eight and copy the second. Query (1,2) asks for (3,2). With labeling 2026 and seed 1 the learned-angle model scored it ${example.score.toFixed(5)}. Only (7,2) did better, at ${example.best_other.toFixed(5)}. When we draw seven out of 63 rivals, that key appears just one time in nine. If every rival must end in 2, it always appears.`)}</p>
    <h2>${t('四条横线各算了什么？','What do the four bars measure?')}</h2>
    <p>${t('每条横线从 0 到 100%。第一条是实际抽测。后三条都让 16 种预留查询各占 1/16。第二条把所有随机抽法都算进去，并列时按随机分配的数值选最小者。第三条只改变一件事，并列就算输。第四条再把七个对手全部换成第二格也正确的键。','Each bar spans 0 to 100%. The first measures sampled accuracy. The other three give each withheld query equal weight. The second averages over all possible random selections, breaking ties by smallest randomly assigned value. The third scores ties as losses. The fourth also makes all seven rivals match the second field.')}</p>
    <p>${t('用 2026 号方案，选择「学习角度」和「五次均值」。抽测是 85.86%，算遍所有抽法是 85.37%。要求独赢仍是 85.37%，固定第二格却降至 41.25%。这组结果的差距主要来自对手的选择。换成固定角度，第二条和第三条才拉开距离。','Set labeling 2026, “Learn angles” and “Mean of 5”. Sampling gives 85.86%. Averaging all draws gives 85.37%. Requiring an outright win still gives 85.37%, but matching second fields reduces it to 41.25%. Here the rival set explains most of the gap. Try fixed angles to see the effect of ties.')}</p>
    <h2>${t('初始角度属于名字，还是属于符号？','Does the starting angle belong to the label or the symbol?')}</h2>
    <p>${t('普通训练从一张随机角度表开始，用可见编号查表。改名后，同一符号拿到了另一个位置的初始角度。若同时重排角度表，让每个符号保留原来的角度，八种换名各训练五次，全部重现了原编号下对应种子的最终分数。固定角度则直接把可见编号乘 45°。','A fresh learner looks up random starting angles by visible label. Renaming a symbol changes which angle it receives. Reorder the initial angle table too, keeping every symbol at its old angle, and all 40 fits reproduce the original final scores for their seeds. Fixed angles simply multiply the visible label by 45°.')}</p>
    <div class="scroll" tabindex="0"><table><thead><tr>${[t('设置','Setting'),t('随机 · 允许并列','Random · tie credit'),t('随机 · 独赢','Random · outright'),t('匹配 · 独赢次数','Matching wins'),t('匹配 · 16 题全对','Perfect fits')].map(label=>`<th scope="col">${label}</th>`).join('')}</tr></thead><tbody>${comparisons.join('')}</tbody></table></div>
    <p>${t('表中只统计八种换名。每组 40 次训练，每次测 16 道固定题。它们共用五组底层数据。我们预先给了角度相加的规则，模型需要学会如何放置各个符号。','The table excludes the original labels. Each setting has 40 fits on five shared data streams, with 16 fixed questions per fit. We supplied angle addition. The learner has to place the symbols.')}</p>`
  }
}
