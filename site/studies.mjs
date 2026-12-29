import {readFileSync} from 'node:fs'
import {repo, icon, num} from './layout.mjs'
import {joint, renaming} from './followups.mjs'
import {percent, count, select, stats, table} from './study-controls.mjs'
import {render} from './lessons.mjs'

const read = name=>JSON.parse(readFileSync(`data/${name}.json`,'utf8'))
const error = n=>n<0.0001?n.toExponential(2):n.toFixed(4)
const sample = (n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('')

export function studies(t) {
  return [
    {id:'digits',page:digits,title:t('移一格，还是零吗？','Still a zero?'),
      brief:t('用真实手写数字试试低秩模板，再看随机平移怎样改变 Transformer 的表现。','Edit a handwritten digit, test low-rank templates and measure the effect of training with shifts.')},
    {id:'turns',page:turns,title:t('转半圈，方向会变吗？','Which way is left?'),
      brief:t('旋转或镜像同一条路径，检查坐标、距离和有向面积各自保留了什么。','Rotate and reflect a path. Test what coordinates, distances and signed area preserve.')},
    {id:'completion',page:completion,title:t('补全缺失的张量','Fill the missing entries'),
      brief:t('揭开三维表的一部分。能记住更多已知值的模型，能猜对更多空格吗？','Reveal part of a three-dimensional table. Does a closer fit to known entries help predict the rest?')},
    {id:'compare',title:t('从八条记录里找答案','Find one of eight records'),
      brief:t('比较三种检索规则下的训练曲线，找出只看一个字段也能答对的例子。','Compare three retrieval rules and their learning curves. When is checking one field enough?')},
    {id:'research',title:t('推算没见过的组合','Predict unseen pairs'),
      brief:t('保留 16 种查询用于测试。逐一移除特征，找出模型依靠的规则。','Withhold 16 queries. Remove features one by one to discover which rule the model relies on.')},
    {id:'discovery',page:discovery,title:t('学出藏在编号里的圆','Learn a hidden circle'),
      brief:t('打乱符号的编号，让模型学出每个符号的角度。换一组干扰项，重新计分。','Rename the symbols and let a model learn their angles. Score the same pairs against harder rivals.')},
    {id:'joint',page:joint,title:t('多一个下标，就学会加法了吗？','Does one more index teach addition?'),
      brief:t('查看 64 种查询的真实分数。把 16 种组合藏起来，再检查模型是否找到了规律。','Inspect 64 queries, then withhold 16 pairs. Can a larger table discover the rule?')},
    {id:'renaming',page:renaming,title:t('换个名字，还是同一个模型吗？','What changes when symbols trade names?'),
      brief:t('对比八种编号，分开检验起始角度、并列计分和干扰项的影响。','Explore eight permutations. Separate the effects of starting angles, tie rules and harder rivals.')}
  ]
}

function illustration(id) {
  let art
  if(id==='digits' || id==='completion'){
    const cells=id==='digits'?read(id).demo.pixels[0]:read(id).slice.reveal.flat()
    art=sample(64,i=>`<rect x="${34+i%8*8}" y="${13+Math.floor(i/8)*8}" rx="1" width="7" height="7" fill="currentColor" opacity="${id==='digits'?0.08+cells[i]*.055:cells[i]/110}"/>`)
  } else if(id==='turns') {
    art=`<g fill="#204dde" stroke="currentColor" stroke-width="1.6"><path d="M13 46h105M64 4v82" stroke-opacity=".18"/>${[0,180].map(a=>`<path d="M64 46l38 6-68-41Z" transform="rotate(${a} 64 46)" fill-opacity=".11" opacity="${a?.45:1}"/>`).join('')}</g>`
  } else if(id==='discovery'){
    art=`<circle cx="65" cy="45" r="33" fill="none" stroke="currentColor"/>${sample(8,i=>`<g transform="rotate(${45*i} 65 45)"><path d="M65 12L42 68" stroke="currentColor" stroke-opacity=".45"/><circle cx="65" cy="12" r="4" fill="currentColor"/></g>`)}`
  } else if(id==='joint'){
    art=sample(64,i=>`<rect x="${34+i%8*8}" y="${13+Math.floor(i/8)*8}" rx="1.3" width="6.5" height="6.5" fill="${[0,1].includes((i%8-Math.floor(i/8)+8)%8)?'#c75b22':'currentColor'}"/>`)
  } else if(id==='renaming'){
    const {permutation}=read(id).config.codebooks[1]
    art=sample(8,i=>`<path d="M${17+i*14} 19v6 C${17+i*14} 45 ${17+permutation[i]*14} 45 ${17+permutation[i]*14} 65v6" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="${17+i*14}" cy="19" r="3" fill="currentColor"/><circle cx="${17+i*14}" cy="71" r="3" fill="currentColor"/>`)
  } else if(id==='compare'){
    art=sample(8,i=>`<rect x="${20+i*12}" y="18" width="9" height="54" rx="2" fill="currentColor" opacity="${i===5?1:.14}"/>`)
  } else {
    art=sample(64,i=>`<circle cx="${34+i%8*9}" cy="${13+Math.floor(i/8)*9}" r="3" fill="${[0,1].includes((i%8-Math.floor(i/8)+8)%8)?'#c75b22':'#afc3fe'}"/>`)
  }
  return `<svg class="chapter-art" viewBox="0 0 130 90" aria-hidden="true">${art}</svg>`
}

export function gallery(t) {
  const cards=studies(t).map(({id,title,brief},i)=>`<a class="card" href="${id}.html">
  <div class="card-top"><span class="tag">${t('实验','Experiment')} ${num(i)}</span>${illustration(id)}</div>
  <h3>${title} ${icon('arrow')}</h3><p>${brief}</p></a>`)
  return `<div class="page-top"><div class="eyebrow">Tensor Lab / 02</div>
  <h1>${t('机器学习实验','Machine learning experiments')}</h1>
  <p>${t('从手写的 0 开始。先猜模型会怎么答，再改动输入，用五次训练的结果检查猜想。','Start with a handwritten zero. Predict what the model will do, change the input, then check your intuition against five training runs.')}</p></div>
  <div class="chapters experiments">${cards.slice(0,6).join('')}</div>
  <div class="section-head further"><h2>${t('从实验到研究','From experiments to research')}</h2><span>07 – 08</span></div>
  <div class="chapters advanced">${cards.slice(6).join('')}</div>`
}

export function experiment(t,{id,title,page},i){
  const {intro,controls,body,demo}=page(t,read(id))
  const next=studies(t)[i+1]
  const source=repo+'/blob/main/experiments/'+id
  return `<div class="page-top"><a class="eyebrow" href="experiments.html">${t('机器学习实验','Machine learning')} / ${num(i)}</a>
  <h1>${title}</h1><p>${intro}</p></div>
  <div class="study"><div class="simulation experiment" data-study="${id}">${controls}</div>
  ${body}
  ${render(t,id)}
  <h2>${t('复现实验','Reproduce the experiment')}</h2>
  <p>${t('上面的代码可在浏览器中运行。完整训练使用本地 PyTorch，方法笔记包含训练设置和复现命令。','Run the exercise above in the browser. Full training uses PyTorch locally. The methods include settings and commands.')}</p>
  <div class="downloads"><a href="${source}${t('.zh','')}.md">${t('方法与结果','Methods and results')} ${icon('up')}</a>
  <a href="${source}.py">${id}.py ${icon('up')}</a>
  <a download href="data/${id}_runs.csv">${t('逐次记录','Runs')} ↓ CSV</a>
  ${id==='discovery'?`<a download href="data/discovery_keys.csv">${t('逐题得分','Per query')} ↓ CSV</a>`:''}
  <a download href="data/${id}.json">${t('样本与汇总','Examples and means')} ↓ JSON</a></div>
  <div class="pager"><a href="experiments.html">← ${t('全部实验','All experiments')}</a>
  <a class="primary" href="${next?.id??'index'}.html">${next?t('下一实验','Next experiment'):t('课程首页','Course home')} ${icon('arrow')}</a></div></div>
  <script id="measurements" type="application/json">${JSON.stringify(demo).replaceAll('<','\\u003c')}</script>`
}

function digits(t,{demo,results}){
  const templates={dense:t('完整模板','Full template'),dense_aug:t('完整模板 + 平移','Full + shifts'),rank1:t('秩 1 模板','Rank 1'),rank2:t('秩 2 模板','Rank 2'),rank2_aug:t('秩 2 + 平移','Rank 2 + shifts')}
  const names={...templates,transformer:'Transformer',transformer_aug:'Transformer + '+t('平移','shifts')}
  const accuracy = offset=>rows=>{
    const row=rows.find(r=>r.offset===offset)
    return percent(row.accuracy)+' ± '+percent(row.accuracy_sd)
  }
  return {
    demo:{pixels:demo.pixels,linear:demo.linear},
    intro:t('第一张测试图是手写的 0。把它左移一列，笔画一格也没少，完整模板却把它认成了 2。保持左移，换成练习过平移的模板，看看会发生什么。','Move this handwritten zero one column left. Every stroke survives, yet a linear classifier reads it as 2. Keep the shift and switch to the template trained with shifts.'),
    controls:`<div class="duo"><div>
    <div class="study-tools">${select('sample',t('样本','Digit'),demo.pixels.map((_,i)=>i))}
    ${select('offset',t('位置','Shift'),{'-1':t('左移一列','Left'),'0':t('原位','None'),'1':t('右移一列','Right')},0)}</div>
    <div class="matrix" id="pixels"></div>
    <div class="edit"><button id="restore">${icon('reset')} ${t('恢复样本','Restore')}</button><button id="clear">${t('清空重画','Clear')}</button></div>
    <p class="note">${t('点格子涂改。换样本或位置会重载原图。','Tap cells to draw. A new digit or shift reloads the image.')}</p></div>
    <div>${select('classifier',t('线性模型','Linear model'),templates)}
    ${stats({winner:t('预测数字','Prediction'),confidence:t('最高概率','Top probability')})}
    <div id="probabilities"></div></div></div>`,
    body:`<p>${t('每个格子记录笔画像素数，最深是 16。把 64 个计数各除以 16，乘以模板上对应的权重，再把乘积相加并加上偏置，就得到一个分数。十个数字各有一张模板。条形长度表示把十个分数经 softmax 换算成的概率，最高的数字胜出。网页用第 0 次训练保存的权重实时计算，模型也会给空白图打分。','Each cell contains up to 16 ink marks. Divide each of the 64 counts by 16, multiply by the matching template weight, add up the products and add a bias. Repeat for all ten digits. Bars show probabilities obtained by applying softmax to these ten scores. The largest wins. The page uses saved linear weights from seed 0 and will score even a blank image.')}</p>
    <h2>${t('用一半的参数，能保留多少准确率？','What do we lose with half the parameters?')}</h2>
    <p>${t('秩 1 模板给每行、每列各一个数，两数相乘填一格。秩 2 把两张这样的表相加。它只需 330 个参数，完整模板需要 650 个。另一个模型把每行当作一个词，交给单层 Transformer。','A rank-one template fills each cell by multiplying one row weight by one column weight. Two such products give a rank-at-most-two template. This takes 330 parameters across all digits, versus 650 in full. The one-layer Transformer reads each row as a token.')}</p>
    <p>${t('30 人的 3,823 张图用于训练，另外 13 人的 1,797 张图用于测试。每个模型看完训练集 20 遍。标有“平移”的模型训练时等概率左移一列、保持原位或右移一列，边界裁掉，空处补零。每列给出五次训练的平均准确率和样本标准差，反映同一测试集上不同随机种子的波动。','Training uses 3,823 images from 30 writers. The test set contains 1,797 images by 13 other writers. Every fit makes 20 passes. “Shifts” applies left, none or right with equal probability during training, clipping edges and padding with zeros. Each cell gives mean accuracy ± sample standard deviation over five seeds on the same test images.')}</p>
    ${table(t,names,results,[[t('原图','Original'),accuracy(0)],[t('左移一列','Left one'),accuracy(-1)],[t('右移一列','Right one'),accuracy(1)]])}
    <p>${t('秩 2 模板在原图上答对 92.38%，右移后只有 46.90%。缩减参数并不会自动带来平移不变性。加入平移训练后，同样的 330 个参数在右移测试中达到 86.25%，原图降至 89.28%。同样的训练让 Transformer 的右移准确率从 53.54% 升至 92.40%，原图从 94.54% 变为 93.60%。这个对照只覆盖训练时出现过的水平位移。','The rank-two template scored 92.38% on clean images and 46.90% after a right shift. Fewer parameters did not confer translation invariance. Training those 330 parameters with shifts gave 86.25% on right shifts and 89.28% on originals. Training with shifts moved the Transformer from 53.54% to 92.40% on right shifts and from 94.54% to 93.60% on originals. The tested offsets already occur during augmented training.')}</p>
    <p class="note">E. Alpaydin &amp; C. Kaynak (1998). <a href="https://doi.org/10.24432/C50P49">Optical Recognition of Handwritten Digits</a> · UCI · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. ${t('展示每类第一张测试图，按亮度着色并可平移。','First test example per class, colored by intensity with optional shifts.')} <a href="${repo}/tree/main/data/optdigits">${t('原始数据','Original files')}</a></p>`
  }
}

function turns(t,{examples,results,config}) {
  const names={mlp:t('坐标网络','Coordinate network'),transformer:'Transformer',transformer_aug:'Transformer + '+t('旋转','rotations'),distances:t('边长平方','Squared distances'),area:t('有向面积','Signed area')}
  return {
    demo:examples,
    intro:t('沿 P → Q → R 走，转的是左弯。把纸转半圈，弯道仍然向左。单层 Transformer 却在旋转后的 10,240 次测试中只答对 1 次。试试它看到了什么。','Walk from P to Q to R and turn left. Turn the paper upside down and the bend still goes left. A one-layer Transformer got just one of 10,240 half-turn trials right. Explore what changed.'),
    controls:`<div class="duo"><div><svg id="path" viewBox="-21 -21 42 42" role="img"></svg>
    <div class="coordinates" id="coordinates"></div></div><div>
    <div class="study-tools">${select('pair',t('路径','Path'),[1,2,3])}${select('rotation',t('逆时针','Rotate'),Object.fromEntries(config.angles.map(a=>[a,a+'°'])))}</div>
    <label class="mirror"><input type="checkbox" id="mirror">${t('先沿水平轴镜像','Reflect across the horizontal axis first')}</label>
    ${stats({direction:t('真实转向','True turn'),area2:t('两倍有向面积','Twice signed area')})}
    <div class="score-list"><div><b>${t('模型','Model')}</b><b>${t('左转概率','P(left)')}</b></div>${Object.entries(names).map(([name,label])=>`<div><span>${label}</span><output id="p-${name}"></output></div>`).join('')}</div>
    </div></div>`,
    body:`<p>${t('图中纵轴向上，路径起点 P 在原点。第一条路径的两倍有向面积等于 10 × 14 − (−2) × (−9) = 122。正数表示左转，负数表示右转。旋转半圈时两个乘积都保持不变，镜像时却都变号。概率来自种子 0 的实测结果，左转概率超过一半就选左，橙色表示判断错误。','The vertical axis points up, and P is the origin. For the first path, twice the signed area is 10 × 14 − (−2) × (−9) = 122. Positive means left. Both products stay the same under a half turn and change sign under reflection. These measurements use seed 0. A probability above one half predicts left. Orange marks errors.')}</p>
    <h2>${t('训练数据允许哪条捷径？','What shortcut does training allow?')}</h2>
    <p>${t('原始训练数据故意让路径的终点在水平轴上方时总是左转，在下方时总是右转。只看终点高度就能全对。若模型用了这条规则，转半圈就会全错。加入旋转的对照组保持初始权重、批次和更新次数不变，把训练中的每对路径等概率转过四个角度之一。我们预期这一组在 180° 时五次都能超过 95%。每个角度用相同的 1,024 对镜像路径测试，训练与测试不共享全等三角形。表中是五次训练合计答对的次数，每列共 10,240 次判断。','In the original training set, every path ending above the horizontal axis turns left and every one below turns right, by design. A model using only final height would lose every half-turn trial. The rotation control keeps initialization, batches and update count fixed. Each training pair rotates by one of the four angles with equal probability. Our prediction was above 95% at 180° in all five runs. Each angle reuses the same 1,024 mirror pairs. No test triangle is congruent to a training triangle. Counts are correct decisions out of 10,240 per angle over five fits.')}</p>
    ${table(t,names,results,config.angles.map(a=>[a+'°',rows=>count(rows.find(r=>r.angle===a).correct)]))}
    <p>${t('旋转训练把 180° 下的正确数从 1 提高到 9,756，合计准确率为 95.27%。五次中只有三次超过 95%，另外两次是 94.92% 和 85.74%，没有达到逐次通过的预期。原朝向的正确数也从 10,240 降到 9,707。对照组训练时见过这四种朝向，测试的是新路径。','With rotation training, half-turn successes rose from 1 to 9,756, or 95.27% overall. Only three of five runs exceeded 95%. The other two reached 94.92% and 85.74%, so the prediction failed. At 0° the count fell from 10,240 to 9,707. Training now includes all four orientations. The test paths remain unseen.')}</p>
    <details><summary>${t('没达标的两次，训练集上表现如何？','How well did the two misses fit the training paths?')}</summary>
    <p>${t('用最终权重重测训练时实际转过 180° 的路径。种子 0 答对 2,985 / 3,156（94.58%），种子 4 答对 2,745 / 3,194（85.94%）。两次在训练集上都未达标。仅用“遇到新路径”无法解释这些错误。','Recheck only the paths actually rotated by 180° during training, using the final weights. Seed 0 got 2,985 / 3,156 right (94.58%). Seed 4 got 2,745 / 3,194 (85.94%). Both fell short on the training set too. Unfamiliar paths alone cannot account for these mistakes.')} <a href="data/turns.json">training_by_angle</a></p></details>
    <p>${t('镜像保留边长，却翻转标签。因此只看距离的模型对每一对都只能答对一个。面积模型由我们提供判别公式，只训练一个系数。Transformer 的变化符合依赖朝向的解释，单看准确率无法确定它具体用了哪条规则。','A reflection preserves distances but reverses the label. The distance model must get exactly one of each pair right. We supplied the signed-area formula and trained just one coefficient. The Transformer results fit an orientation shortcut. Accuracy alone cannot identify its internal rule.')}</p>`
  }
}

function completion(t,{slice,results}) {
  const names={cp1:t('1 项乘积','1 product'),cp3:t('3 项乘积','3 products'),cp8:t('8 项乘积','8 products'),pairs:t('三张表相加','Pair sums')}
  const rmse=(p,metric='test_rmse')=>rows=>error(rows.find(r=>r.percent===p)[metric])
  return {
    demo:slice,
    intro:t('一摞八张 8 × 8 的表，每格都由三项乘积相加得到。只看四分之一的格子，模型把第一张表的第 0 行、第 2 列猜成了正数，真值却是 −0.5。多给一些格子会怎样？','Stack eight 8 × 8 tables. Each entry is a sum of three products. Shown a quarter of the entries, the three-product model guessed a positive number at row 0, column 2 in the first table. The answer is −0.5. What if we reveal more?'),
    controls:`<div class="duo"><div>
    <div id="slice" class="matrix"></div>
    <div class="key"><span>${t('训练','Train')}</span><span>${t('未用','Unused')}</span><span>${t('测试','Test')}</span></div>
    <p class="note">${t('点任一格查看预测。颜色表示用途。','Pick a cell. Color marks its role in the split.')}</p>
    </div><div>${select('budget',t('已知比例','Revealed'),{25:'25%',50:'50%',75:'75%'})}
    ${select('decomposition',t('模型','Model'),names,'cp3')}
    <p class="coordinates" id="position"></p>
    ${stats({truth:t('真值','Actual'),estimate:t('预测','Estimate'),absolute:t('绝对误差','Absolute error')})}
    <p class="note">${t('种子 0，第三个下标固定为 0。','Seed 0, third index fixed at 0.')}</p>
    </div></div>`,
    body:`<p>${t('每格有三个下标，分别是行、列、页。每一项从三组数里按下标各取一个数相乘。训练时模型只看到蓝色格子，尝试从它们推回这三组数。改用三张表相加时，每张表只看两个下标。','Each cell has a row, column and page. One product selects one number per index from three lists and multiplies them together. Training tries to reconstruct the lists from blue cells alone. In the pair-sum model, each of three tables sees just two indices.')}</p>
    <h2>${t('更贴合已知格子，能更准确地补全吗？','Does a closer fit predict the missing cells?')}</h2>
    <p>${t('每次把预测与真值的差平方，求平均后再开平方，得到与表格同单位的均方根误差。越小越好。种子 0 只看四分之一时，八项模型的训练误差为 0.0030，测试误差却有 0.9515。每个种子固定留出 128 格测试，改变可见比例后从头训练 500 步。表中是五张不同三维表的平均误差。','Square each prediction error, average the squares, then take a square root. This root mean squared error is in table units. Smaller is better. With 25% visible, eight products on seed 0 scored 0.0030 on training cells and 0.9515 on test cells. Each seed reserves the same 128 cells across budgets. Each fit starts fresh for 500 steps. Results average errors over five different tensors.')}</p>
    ${table(t,names,results,[[t('训练 25%','Train 25%'),rmse(25,'train_rmse')],...[25,50,75].map(p=>[t('测试 · 已知 ','Test at ')+p+'%',rmse(p)])])}
    <p>${t('只看四分之一时，八项比三项更贴合训练格子，平均测试误差却更大。已知一半时，三项模型有四次测试误差低于百万分之一，','With a quarter revealed, eight terms fit training cells better than three but had larger mean test error. At half exposure, four three-term fits had test errors below one millionth. ')}<a href="${repo}/blob/main/data/completion_runs.csv#L19">${t('种子 1','Seed 1')}</a>${t(' 却达到 6.0754。它连训练格子都没拟合好。仅凭这五次运行，无法区分初始化、训练步骤和可见格子各自的影响。该任务比较分解方法，没有训练 Transformer。',' reached 6.0754 and missed even the training cells. Five fits cannot separate the effects of initialization, training schedule and visible entries. This task compares decompositions without a Transformer baseline.')}</p>`
  }
}

function discovery(t,{config,phases,results}){
  const names={cyclic:t('固定角度','Fixed angles'),phases:t('学习角度','Learned angles'),cp4:t('四项乘积','Four products'),transformer:'Transformer'}
  const tests=['original','permuted'].flatMap((encoding,i)=>{
    const title=i?t('换名','Renamed'):t('原名','Original')
    const run=rows=>rows.find(r=>r.encoding===encoding && r.split==='unseen')
    return [[title+t(' · 普通',' · ordinary'),rows=>percent(run(rows).accuracy)],
      [title+t(' · 严格',' · strict'),rows=>run(rows).strict_correct+'/80']]
  })
  return {
    demo:{phases,permutation:config.permutation},
    intro:t('想象一个只有八格的钟。5 加 5 绕一圈到 2。现在把 5 改名叫 0，把 2 改名叫 4，这道测试题的正确答案就变成了 0 加 0 得 4。给它角度相加的规则，它能学会每个符号该放在哪里吗？','On an eight-hour clock, 5 plus 5 lands on 2. Rename 5 as 0 and 2 as 4. The test now expects 0 plus 0 to give 4. Given the rule of adding angles, can it place each symbol on the circle?'),
    controls:`<div class="duo"><div><svg id="circle" viewBox="-158 -158 316 316" role="img"></svg>
    <p class="note">${t('蓝线按原编号 0 至 7 连接各点，橙点为所选符号。','Lines connect the original digits in order. Orange marks your selection.')}</p></div>
    <div>${select('encoding',t('训练时的编号','Training labels'),{permuted:t('换名','Renamed'),original:t('原名','Original')})}
    ${select('seed',t('训练种子','Training seed'),config.seeds,1)}
    <p class="note">${t('按原编号选择，下一行显示学到的角度。','Pick an original digit to inspect its learned angle.')}</p>
    <div id="symbols">${sample(8,i=>`<button data-symbol="${i}">${i}</button>`)}</div>
    ${stats({visible:t('模型看到','Visible label'),degrees:t('学到的角度','Learned angle'),strict:t('严格答对','Strict wins')})}
    </div></div>`,
    body:`<p>${t('换名后，原来的 0 到 7 依次写成 1、7、4、2、5、0、3、6。选训练种子 1，分别点原编号 3 和 7。它们的角度只差约 2.6°。换成种子 4，再看这两个点。模型只拿到换名后的符号，图中的原编号用于我们检查答案。','Digits 0 through 7 become 1, 7, 4, 2, 5, 0, 3, 6. With renamed seed 1, select original digits 3 and 7. Their learned positions differ by just 2.6°. Try seed 4 and compare them again. Only the renamed symbols reach the model. Original digits let us check its work.')}</p>
    <h2>${t('换一组干扰项，分数还站得住吗？','What happens with harder distractors?')}</h2>
    <p>${t('沿用','Use the ')}<a href="research.html">${t('组合泛化实验','held-out pairs')}</a>${t('的划分。比如查询 (5,5)，要找的记录编号是 (2,5)。第一格取钟面上的和，第二格照抄。64 种查询中有 48 种参与训练，16 种留作测试。普通测试把正确答案和七个随机干扰项混在一起，并列时取最小的值。只看第二格也能答对 66.80%。',' from the previous experiment. Query (5,5) asks for key (2,5). Add the two digits on the clock and copy the second. Training sees 48 of 64 pairs. The ordinary test mixes the answer with seven random distractors and breaks ties by smallest value. Matching just the second field already scores 66.80%.')}</p>
    <p>${t('严格测试中，八个候选项的第二格都对，正确答案必须独占第一。五次训练合计有 10,240 次普通测试、80 次严格测试。每种编号方案从头训练，表中只列出预留查询的结果。','In the strict test, all eight candidates have the correct second field. The target must win outright. Five runs give 10,240 ordinary tests and 80 strict tests for each encoding. Each encoding trains afresh. Only held-out queries appear below.')}</p>
    ${table(t,names,results,tests)}
    <p>${t('固定角度把可见编号直接乘 45°。学习角度的模型从随机位置开始，换名后普通准确率达到 85.86%，严格测试却只答对 33/80。四项乘积也能表示相同的角度打分函数，训练后却只答对 5/80。能表示某条规则，和训练能否找到它，是两个问题。这里只试了一种换名，严格测试还同时改变了并列规则。','Fixed angles multiply visible labels by 45°. Learned angles start at random. After renaming they reached 85.86% on ordinary tests but won only 33/80 strict comparisons. Four free products can represent the same angle score, yet won only 5/80. Expressing a rule and finding it in training are separate questions. We tried one renaming. The strict test also changes tie handling.')} <a href="renaming.html">${t('实验 08 把这两种影响分开。','Experiment 08 separates those effects.')}</a></p>`
  }
}
