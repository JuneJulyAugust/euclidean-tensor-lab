// Keep the date and tag of the study, including when a later release only edits a lesson.
function findings(t) {
  return [
    {
      tag:'v0.5.0', date:'2026-12-30', topic:t('全连接网络 · 行与列','Dense networks · Rows and columns'),
      title:t('行和列都有用，收益能相加吗？','Do the gains from rows and columns add up?'),
      meaning:t('只增加一个读数，三次训练中，单独利用行与行或列与列的关系，都让分差更接近原模型。两者合用在 <strong>135 组中有 122 组</strong>误差最小，但把两项收益直接相加，三次都高估了总体改善。',
        'With one extra measurement, using relationships between rows or between columns helped reproduce score gaps in all three runs. Using both gave the smallest error in <strong>122 of 135 comparisons</strong>. Adding the separate gains overestimated the overall reduction in every run.'),
      evidence:t('每次把 45 个数字对的 90,000 次判断合并。种子 0 只恢复行关系，均方误差下降 0.35004 分²。已有列关系时，再恢复行关系只下降 0.18340 分²。',
        'Each run pooled 90,000 decisions across 45 digit pairs. With seed 0, restoring row relationships reduced mean squared error by 0.35004 points². With column relationships already in place, the reduction was 0.18340 points².'),
      limit:t('每张图参与九次二选一。与只留对角线相比，37 组的分差误差下降，答对数也下降。测试图 717 上，分差更接近老师，答案却从正确的 0 变成 7。',
        'Each image enters nine two-way decisions. Compared with the diagonal control, 37 groups had smaller errors and fewer correct answers. On test image 717, the gap moved closer to the teacher’s, but a correct 0 became a 7.'),
      links:[['probe-axes.html#axis-lab',t('比较四种加权','Compare the four fits')],
        ['probe-axes.html#step-1',t('查看第 717 号图的分差','Trace image 717')]],
      data:'probe_axes.csv'
    },
    {
      tag:'v0.4.0', date:'2026-12-30', topic:t('Transformer · 预测变化','Transformer · Prediction changes'),
      title:t('找出可能改判的图片，先看前两名的分差','Check the closest calls first'),
      meaning:t('把 Transformer 的注意力分数表压缩到四项，每轮只复查 10% 的图片。优先检查原模型前两名分差最小的图片，三轮共找出 <strong>611 次改判中的 580 次</strong>。',
        'After reducing a Transformer’s attention scores to four terms, we checked 10% of images per run. Taking the smallest gaps between the original top two scores caught <strong>580 of 611 prediction changes</strong> across three runs.'),
      evidence:t('611 次改判涉及 539 张不同的图。每轮选 1,000 张。按注意力距离选，三轮共找到 85 次改判。按加权取值后的输出距离选，找到 100 次，但第一轮从 25 次降到 19 次，未达到每轮都要改善的标准。',
        'The 611 changes involve 539 distinct images. Each method selected 1,000 images per run. Ranking by attention distance caught 85 changes in total. Ranking by the change in the weighted values caught 100 but fell from 25 to 19 in the first run, failing the test of improvement in every run.'),
      limit:t('分差筛选和估计分数变化方向都属于探索性对照。后者找到 610 次改判，但选中的 3,000 次预测里仍有 2,390 次没变。改判也可能纠正原来的错误。',
        'The score gap and an estimate of how the scores would move were exploratory checks. The estimate caught 610 changes, leaving 2,390 of its 3,000 selections unchanged. A change can also fix a mistake.'),
      links:[['attention-audit.html#review-lab',t('挑选复查图像','Select images to check')],
        ['attention-audit.html#missed-case',t('查看漏掉的 4','See the missed 4')]],
      data:'attention_audit.csv'
    },
    {
      tag:'v0.3.0', date:'2026-12-30', topic:t('Transformer · 注意力','Transformer · Attention'),
      title:t('保留更多原预测，也会保留原来的错误','Keeping more predictions can preserve mistakes'),
      meaning:t('压缩注意力表时，既要和原模型比较，也要核对图片上的真实数字。',
        'When approximating attention, check predictions against both the original model and the digit labels.'),
      evidence:t('同样保留四项，种子 1 的模型从减去末列换为减去行均值后，与原预测不同的图片从 238 张降到 220 张，答对数却从 9,421 降到 9,419。',
        'At four terms and seed 1, subtracting the row mean instead of the last column reduced disagreements with the original model from 238 to 220. Correct answers fell from 9,421 to 9,419.'),
      limit:t('三次训练各试三种项数。九组中七组答对更多，一组打平，只有上面一组下降。',
        'Three training runs and three term counts gave nine comparisons. Seven improved accuracy, one tied and only the example above lost ground.'),
      links:[['attention-distance.html#attention-replay',t('比较两种近似','Compare approximations')],
        ['attention.html#attention-trace',t('跟踪一张 7','Trace a 7')],
        ['attention-bound.html',t('推导宽度下界','Derive the width bound')]],
      data:'attention_summary.csv'
    },
    {
      tag:'v0.2.0', date:'2026-12-30', topic:t('全连接网络 · 信息下界','Dense networks · Information limits'),
      title:t('分数算得更接近，仍可能认错更多数字','A closer score can still give more wrong answers'),
      meaning:t('给网络多读一个数的机会，先决定要保住两个数字的分差，还是要认对图片上的数字。',
        'Before adding one more measurement, decide whether the goal is to reproduce the score gap between two digits or to identify the correct digit.'),
      evidence:t('用三次训练得到的模型分别比较 45 个数字对。按训练图中行和列的关系加权后，135 组的分差误差都下降，其中 28 组答对数也下降了。',
        'Across 45 digit pairs and three training runs, weighting by row and column patterns lowered the score gap error in all 135 comparisons. In 28, the number correct also fell.'),
      limit:t('同一张图会出现在多个数字对中。这些二选一的结果不能直接预测十分类准确率。',
        'Images recur across digit pairs. These two-choice results do not give the accuracy for all ten digits together.'),
      links:[['repair.html#pair-results',t('查看数字对','Inspect digit pairs')],
        ['network.html#hidden-trace',t('跟踪神经元','Trace neurons')],
        ['bounds.html#blind-pair',t('检验下界','Test the bound')]],
      data:'probe_runs.csv'
    }
  ]
}

function stamp(entry) {
  return `<span class="finding-stamp"><b>${entry.tag}</b><time datetime="${entry.date}">${entry.date}</time></span>`
}

export function highlightStrip(t) {
  const [latest] = findings(t)
  return `<section class="research-highlight" aria-labelledby="latest-finding">
    <div class="finding-label"><span class="tag">${t('最新研究','Latest study')}</span>${stamp(latest)}</div>
    <div><h2 id="latest-finding">${latest.title}</h2><p>${latest.meaning}</p></div>
    <div class="finding-actions">
      <a href="${latest.links[0][0]}">${t('动手验证','Try the experiment')} <span aria-hidden="true">→</span></a>
      <a href="highlights.html">${t('历次研究亮点','All research highlights')}</a>
    </div>
  </section>`
}

export function highlights(t) {
  return `<section class="research-highlights" aria-labelledby="findings-title">
    <div class="page-top">
      <div class="eyebrow">${t('MNIST · 手写数字识别','MNIST · Handwritten digits')}</div>
      <h1 id="findings-title">${t('研究亮点','Research highlights')}</h1>
      <p>${t('从全连接网络到 Transformer，我们反复用同一万张手写数字做对照。比较时要分清两个问题。它是否保留了原来的判断？它是否认对了图上的数字？',
        'We compare dense networks and Transformers on the same 10,000 handwritten digits. How often does a model change its answer, and when does that change accuracy?')}</p>
    </div>
    ${findings(t).map(entry=>{
      const id = entry.tag.replaceAll('.','-')
      return `<section class="finding" id="${id}" aria-labelledby="${id}-title">
        <div class="finding-label"><span class="tag">${entry.topic}</span>${stamp(entry)}</div>
        <div>
          <h2 id="${id}-title">${entry.title}</h2>
          <p class="finding-meaning">${entry.meaning}</p>
          <dl>
            <dt>${t('实验结果','Evidence')}</dt><dd>${entry.evidence}</dd>
            <dt>${t('适用范围','Limits')}</dt><dd>${entry.limit}</dd>
          </dl>
          <div class="finding-actions">
            ${entry.links.map(([href,label])=>`<a href="${href}">${label}</a>`).join('')}
            <a href="data/${entry.data}" download>${t('下载数据','Download data')} · CSV</a>
          </div>
        </div>
      </section>`
    }).join('')}
  </section>`
}
