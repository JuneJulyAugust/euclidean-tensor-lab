import {readFileSync} from 'node:fs'
import {renderToString} from 'katex'
import {repo} from './layout.mjs'
const {results} = JSON.parse(readFileSync('data/transfer.json','utf8'))
const formula = tex=>renderToString(tex,{displayMode:true,throwOnError:true})
const percent = n=>(n*100).toFixed(2)+'%'

export function research(t) {
  const names = {all_pairs:t('四张表','Four tables'),transformer:'Transformer',cyclic:t('加法与第二字段','Sum and second field'),wrong_sign:t('减法与第二字段','Difference and second field'),candidates:t('四种候选特征','Four candidates')}
  const report = repo+'/blob/main/experiments/transfer'+t('.zh','')+'.md'
  const rows = results.filter(r=>r.split==='unseen')
  const weights = rows.find(r=>r.model==='candidates').weights
  return `<div class="page-top"><a class="eyebrow" href="experiments.html">${t('机器学习实验','Machine learning')} / 05</a>
  <h1>${t('见过每个数字，就会算新的组合吗？','Familiar numbers, unfamiliar pairs')}</h1></div>
  <div class="study">
  <p>${t('一层 Transformer 在熟悉的查询组合上答对 99.46%，换成训练中没有出现过的组合，只答对 25.71%。把正确的加法关系放进候选特征后，四个可训练系数就能把两个测试集全部答对。这个实验检验模型能否利用给定的规则。','A one-layer Transformer got 99.46% of familiar queries right and 25.71% of held-out ones. Given the correct addition rule among four candidate features, a model with four trainable coefficients answered both test sets perfectly. This tests the use of a supplied rule.')}</p>
  <h2>${t('1. 八小时的钟','1. An eight-hour clock')}</h2>
  <p>${t('把钟面标成 0 到 7。从 5 出发，顺时针走 5 格，经过 7 后回到 0，最后停在 2。所以查询 (5, 5) 要取键 (2, 5) 的值。一般地，查询 (i, j) 要找的键是 ((i + j) mod 8, j)。','Label a clock from 0 through 7. Start at 5, advance 5 ticks, pass 7 and wrap around to 0. You land on 2. Query (5, 5) must therefore retrieve the value at (2, 5). In general, (i, j) maps to ((i + j) mod 8, j).')}</p>
  <p>${t('我们留出 16 个查询，满足 (j − i) mod 8 等于 0 或 1。剩下 48 个组合里，每个数字在第一字段、第二字段和正确答案的第一字段中都各出现六次。留出的目标键在训练中只能作干扰项。','We withhold the 16 queries where (j − i) mod 8 equals 0 or 1. Among the other 48 pairs, each digit occurs six times as the first field, the second field and the target sum. Withheld targets can appear as distractors during training, never as positives.')}</p>
  <h2>${t('2. 先预测，再拨动权重','2. Make a prediction and change a weight')}</h2>
  <p>${t('候选键记为 (k, l)。沿钟面走 r 格后，余弦 c(r) 表示新方向与起点方向的吻合程度。相同方向得 1，转半圈得 −1。模型将四个这样的数分别乘以权重，再相加。','Write a candidate key as (k, l). The cosine c(r) measures alignment with the starting direction after r ticks. Staying put gives 1 and a half-turn gives −1. The model adds four such numbers after weighting them.')}</p>
  ${formula(String.raw`c(r)=\cos(2\pi r/8)`)}
  ${formula(String.raw`s=a\,c(i+j-k)+b\,c(j-l)+u\,c(i-j-k)+v\,c(i-k)`)}
  <p>${t('先猜一下，如果删掉加法项，哪几个查询会出错？左图每格是一个查询。点击方格看对应的竞争键。每次调整都会重算 64 个查询与所有 64 个键的分数。','Predict which queries fail when you remove the sum term. Each square is one query. Select it to see a competing key. Each change scores all 64 queries against all 64 keys.')}</p>
  <section class="simulation">
  <div class="duo">
    <div><div class="matrix" id="map"></div>
    <div class="key"><span>${t('唯一正确','Unique hit')}</span><span>${t('并列','Tie')}</span><span>${t('错误','Miss')}</span></div>
    <p id="selected" class="note" aria-live="polite"></p></div>
    <div class="controls">
      <div class="presets"><button id="fitted">${t('拟合均值','Mean fit')}</button><button id="flipped">${t('换成减法','Use minus')}</button><button id="off">${t('仅第二字段','Second only')}</button></div>
      ${[['plus','a · i + j − k'],['second','b · j − l'],['minus','u · i − j − k'],['first','v · i − k']].map(([id,label])=>`<label for="${id}">${label}<output></output></label><input id="${id}" type="range" step="any" min="-2" max="2" value="${weights[id]}">`).join('')}
    </div>
  </div>
  <div class="numbers">${[t('答对的查询','Unique hits'),t('其中预留组合','Held-out hits'),t('最小分差','Worst gap'),t('保证下界','Lower bound')].map((v,i)=>`<div><small>${v}</small><output id="stat${i}"></output></div>`).join('')}</div>
  </section>
  <p class="note">${t('行号 i 和列号 j 都从 0 开始，内框标出预留组合。起点使用五次训练所得的平均系数。这里对全部 64 个键要求唯一胜出。下表每次只从八个键里取值，两种测试的难度不同。','Rows i and columns j start at zero. Outlines mark held-out queries. The initial coefficients are the five-run means. Here a hit must beat all 63 rivals. The tests below present only eight keys at a time.')}</p>
  <h2>${t('3. 把一次观测变成可证明的结论','3. From an observed win to a guarantee')}</h2>
  <p>${t('分差等于正确键得分减去最强对手的得分。当 a 和 b 为正，任意错误键都会在前两项中至少错过一次满分。最近的错误角度也差 45°，损失至少为较小权重乘以 1 − cos(45°)。后两项最多各挽回两倍权重的绝对值。','The gap is the true score minus its best rival. When a and b are positive, any wrong key falls short on at least one of the first two terms. Even the nearest miss is 45° away. Each remaining term can recover at most twice the absolute value of its coefficient.')}</p>
  ${formula(String.raw`\mathrm{gap}\ge(1-\sqrt{2}/2)\min(a,b)-2(|u|+|v|)`)}
  <p>${t('下界为正，所有查询都保证正确。下界为负只表示这条证明失效。试着缓慢增加 u，找出证明失效但模型仍然全对的区间。上式只在 a、b 非负时显示。','A positive bound guarantees every winner. A negative one leaves the question open. Slowly increase u and look for a region where the proof stops working while all winners remain correct. The bound is displayed for nonnegative a and b.')}</p>
  <p>${t('这和张量有什么关系？用高中三角恒等式展开三字段项，每一项只需给 i、j、k 各查一次表，再把三个数相乘。下面的 I、J、K 分别是这三个数字乘以 π/4。','What makes this a tensor example? Expand the three-field term using angle addition. Each product needs one lookup per field. Write I, J and K for the three numbers multiplied by π/4.')}</p>
  ${formula(String.raw`\begin{aligned}\cos(I+J-K)={}&\cos I\cos J\cos K\cr &-\sin I\sin J\cos K\cr &+\sin I\cos J\sin K\cr &+\cos I\sin J\sin K.\end{aligned}`)}
  <p>${t('三个字段的交互可以拆成四个实数外积。这给出了一个秩的上界。三角恒等式足以推出这个分解，张量几何启发了我们选择哪些字段一起计算。','Four real outer products implement the three-way interaction. This gives an upper bound on rank. The identity follows from trigonometry. Tensor geometry motivated the question of which fields should interact.')}</p>
  <h2>${t('4. 用同样的记录训练五种模型','4. Train five models on the same records')}</h2>
  <p>${t('每次查询从八条记录中选一个值。模型都用 Adam 更新 200 步，每批 64 条，学习率 0.01。每组测试含五个随机种子，每个种子独立抽取 2,048 条。表中的波动是五次准确率的样本标准差。','Each query selects one value among eight records. All models use 200 Adam steps, 64 examples per batch and learning rate 0.01. Each test split has five seeds with 2,048 draws per seed. The spread is the sample standard deviation of five accuracy percentages.')}</p>
  <div class="scroll"><table><thead><tr>${[t('模型','Scorer'),t('可训练参数','Parameters'),t('已见准确率','Seen'),t('预留准确率 ± 标准差','Held out ± SD'),t('预留答对 / 10,240','Held-out hits / 10,240')].map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr><th>${names[r.model]}</th><td>${r.parameters}</td><td>${percent(results.find(x=>x.model===r.model&&x.split==='seen').accuracy)}</td><td>${percent(r.accuracy)} ± ${percent(r.accuracy_sd)}</td><td>${r.correct.toLocaleString('en-US')}</td></tr>`).join('')}</tbody></table></div>
  <p>${t('为什么四张表一次也没答对？在种子 0 上，查询 (5, 5) 的目标键 (2, 5) 排第 52。七个干扰键必须全部落在剩下 12 个不比它强的键里，它才可能获胜。预留目标从未作为正例，四张表中的三处对应单元只在负例中得到更新。','Why did four tables get zero? For seed 0 the correct key (2, 5) for query (5, 5) ranked 52nd. All seven distractors would have to come from the 12 keys that did not beat it. Three table entries for that target received updates only as negatives.')}</p>
  <p>${t('限制也很明确。加法特征预先编码了答案的结构，甚至直接设 a = b = 1、u = v = 0 就能全对。这里既没有发现新的加法定律，也没有比较同参数量的通用模型。下一组实验打乱数字标签，比较固定角度和从数据学到的角度。','The addition feature encodes the solution structure. Even fixed a = b = 1 and u = v = 0 suffice. These unequal models test one supplied prior on one split. The next experiment renames the digits and compares fixed angles with learned ones.')}</p>
  <div class="downloads"><a href="${report}">${t('实验报告与复现','Report and reproduction')} ↗</a><a download href="data/transfer_runs.csv">${t('逐次结果','Test runs')} CSV ↓</a><a download href="data/transfer_ranks.csv">${t('排名诊断','Ranks')} CSV ↓</a></div>
  <p><a href="discovery.html">${t('实验 06 · 学出藏在编号里的圆','Experiment 06 · Learn a hidden circle')} →</a></p>
  <a href="frontier.html">${t('数学前沿 · 算术张量几何与猜想','Frontiers · Arithmetic tensor geometry and conjectures')} →</a>
  </div>`
}
