// Keep the date and tag of the study, including when a later release only edits a lesson.
function findings(t) {
  return [
    {
      tag:'v0.10.0', date:'2026-12-30', topic:t("Transformer · 复查顺序","Transformer · Review order"),
      title:t("压缩注意力后，怎样筛出预测发生变化的图片？","Which images change predictions when attention is compressed?"),
      meaning:t("我们把单头视觉 Transformer 的注意力分数表压缩到秩 4。第一次测试用的是 10,000 张 MNIST 手写数字图，其中 192 张在压缩前后的预测不同。怎样优先选出这些图？我们把压缩前后的注意力输出按不同比例混合，据此估计哪些图片在压缩后最可能被识别成另一个数字。每种方法都选 200 张复查。当压缩后的输出占一半时，192 张中有 172 张入选。占四分之三时，入选的有 <strong>183 张</strong>。","Compressing a single-head vision Transformer’s attention scores to rank four changed its predictions on 192 of 10,000 MNIST images in the first run. We mixed the original and compressed attention outputs to estimate which predictions would change. Each method selected 200 images for review. Raising the share of compressed output from half to three quarters increased the number of changes on the list from <strong>172 to 183 of the 192</strong>."),
      evidence:t("三次训练都使用同一万张测试图。压缩前后共有 611 次预测不同，涉及 539 张图片。把压缩后输出的占比设为四分之三，三份复查名单合计包含其中的 557 次，涉及 497 张图片。","Across three runs on the same 10,000 images, 611 predictions changed on 539 distinct images. With the three-quarter mix, the lists covered 557 of those changes on 497 distinct images."),
      limit:t("复查顺序不影响分类准确率。第一次测试时，原模型认对 9,524 张，压缩后认对 9,488 张。计算中间分数也需要处理全部图片，尚未验证能节省时间。","Review order does not affect classification accuracy. In run 1, correct predictions fell from 9,524 to 9,488 after compression. Computing intermediate scores for every image has no demonstrated time saving."),
      links:[['attention-late.html#comparison',t('动手比较','Compare runs')],
        ['attention-late.html#step-1',t('从一张图看起','Start with one image')]],
      data:'attention_late.csv'
    },
    {
      tag:'v0.9.0', date:'2026-12-30', topic:t("全连接网络 · 亮度变化","Dense networks · Pixel edits"),
      title:t("每个像素最多变一个灰度级，手写的 7 还会被识别成 7 吗？","Can a one-level change per pixel turn a 7 into a 0?"),
      meaning:t("两种二分类器都用全连接网络的 64 个特征和一个额外特征来区分 0 和 7。它们拟合线性分类器的分差时，对不同行同时亮起的重视程度不同。在 3767 号图上，两者都认出了 7。每个像素最多变一个灰度级，<strong>只有行间权重减半的分类器可能把它误识别成 0</strong>。","Two classifiers use 64 dense network features and one extra feature to distinguish 0 from 7. They weight shared row patterns differently when fitting a linear classifier’s score gap. Both recognized the 7 in image 3767. With up to one gray level of change per pixel, <strong>only the half-weight fit could switch to 0</strong>."),
      evidence:t("用 0 的分数减 7 的分数。即使按最有利于 0 的方式调整像素，完整权重的分差最多达到 −0.322 分。减半后最高可达 +0.181 分，越过了两类分数相等的界线。","Even when pixels favor 0 as much as allowed, the score of 0 minus that of 7 can reach only −0.322 points at full weight. At half weight it can reach +0.181, enough to reverse the result."),
      limit:t("允许整张图的像素同时改变。这个计算判断是否存在能改变预测的图像，不代表日常噪声会让模型出错的概率。","All pixels may change together. The calculation checks whether such an edit exists. It gives no probability of error under everyday noise."),
      links:[['probe-pixel.html#comparison',t('动手比较','Compare runs')],
        ['probe-pixel.html#step-1',t('从一张图看起','Start with one image')]],
      data:'probe_pixel.csv'
    },
    {
      tag:'v0.8.0', date:'2026-12-30', topic:t("Transformer · 预测变化","Transformer · Prediction changes"),
      title:t("只用两组分类分数，能预判哪些图片会受压缩影响吗？","Can two sets of scores tell us which predictions will change?"),
      meaning:t("把单头视觉 Transformer 的注意力分数表压缩到秩 4 后，我们想知道哪些手写数字的预测会改变。只用原模型的分类分数和两种注意力输出取平均后的分类分数，每次选 200 张复查。三次训练的名单合计覆盖了 <strong>611 次预测变化中的 521 次</strong>。","We reduced a single-head vision Transformer’s attention scores to rank four. Can we anticipate which digits it will classify differently? We scored each image at the original attention output and at the average of the original and compressed outputs. Three lists of 200 images covered <strong>521 of 611 prediction changes</strong>."),
      evidence:t("这比按原始分数的瞬时变化率筛选多覆盖 69 次，比按中点的瞬时变化率筛选少覆盖 31 次。第三次训练中，压缩纠正了 959 号图上的错误。只用两组分数时，它排第 424，没能进入前 200。","That covers 69 more changes than the initial slope and 31 fewer than the midpoint slope. In run 3, compression corrected image 959. The two-score method ranked it 424th, outside the 200 slots."),
      limit:t("三种筛选方法使用完全相同的预测结果。筛选方法决定先检查哪些图，分类准确率保持不变。我们没有测量运行时间。","All three methods inspect the same predictions. They change the order of review and leave accuracy unchanged. We measured no runtime."),
      links:[['attention-secant.html#comparison',t('动手比较','Compare runs')],
        ['attention-secant.html#step-1',t('从一张图看起','Start with one image')]],
      data:'attention_secant.csv'
    },
    {
      tag:'v0.7.0', date:'2026-12-30', topic:t("全连接网络 · 笔画","Dense networks · Strokes"),
      title:t("降低行间权重后，为什么有些数字反而识别对了？","Why does reducing the weight on row relationships fix some errors?"),
      meaning:t("我们用全连接网络的 64 个固定特征，再为每对数字增加一个特征，估计线性分类器根据 784 个像素算出的分差。拟合时，把不同行同时亮起的权重减半，仍保留了完整权重带来的 <strong>65% 至 69%</strong> 的均方误差降幅。","We used 64 frozen features from a dense network and one added feature per digit pair to estimate score gaps from a linear classifier on 784 pixels. Halving the weight given to rows lighting up together retained <strong>65% to 69%</strong> of the reduction in mean squared error from full weighting."),
      evidence:t("717 号图写的是 0。用 0 的分数减去 7 的分数，线性分类器给出 +0.138 分。完整权重的估计为 −0.427 分，选了 7。减半后的估计为 +1.045 分，离参考值更远，却正确选了 0。","Image 717 is a 0. For the score of 0 minus that of 7, the reference gave +0.138 points. Full weighting estimated −0.427 and selected 7. Half weighting estimated +1.045, farther away but correctly selecting 0."),
      limit:t("每次训练后，用同一万张图做 90,000 次二选一。与完整权重相比，减半后第一次多识别对 10 次，第二次少 6 次，第三次少 27 次。没有一致的准确率提升。","Each run evaluated 90,000 two-way decisions on the same 10,000 images. Half weighting gave 10 more correct decisions in the first run and 6 and 27 fewer in the other two. Accuracy gains were inconsistent."),
      links:[['probe-half.html#comparison',t('动手比较','Compare runs')],
        ['probe-half.html#step-1',t('从一张图看起','Start with one image')]],
      data:'probe_half.csv'
    },
    {
      tag:'v0.6.0', date:'2026-12-30', topic:t("Transformer · 压缩前后的预测","Transformer · Prediction changes"),
      title:t("压缩 Transformer 的注意力后，哪些图片的预测会变？","Which digits will a Transformer classify differently after compression?"),
      meaning:t("我们把单头 Transformer 的注意力分数表压缩到秩 4，比较压缩前后识别出的数字。三次训练中共有 611 次预测变化。每次从同一万张 MNIST 手写数字里优先检查 200 张，用中点斜率排序的名单覆盖了 <strong>552 次</strong>，用起点斜率排序覆盖了 452 次。","We reduced a single-head Transformer’s attention score table to rank four and compared the predicted digits before and after. Across three runs, predictions differed 611 times. With 200 checks per run on the same 10,000 images, the midpoint slope identified <strong>552 changes</strong> and the initial slope identified 452."),
      evidence:t("以第三次训练的 959 号图为例。压缩前预测为 9，压缩后正确识别为 4。将两种注意力输出取平均，在这个中点估计各类别分数的变化速度，这张图就从第 1,356 位升到第 176 位，进入前 200 张。","In run 3, compression corrected image 959 from 9 to 4. Estimating score trends at the average of the two attention outputs moved it from priority 1,356 to 176, inside the 200 slots."),
      limit:t("筛查名单只决定先检查哪些图。名单内的 552 次预测变化中，181 次纠正错误，277 次引入错误，94 次前后都错。没有测量计算耗时。","The list only sets the review order. Of those 552 changes, 181 fixed errors, 277 introduced errors and 94 switched between wrong digits. We did not measure runtime."),
      links:[['attention-midpoint.html#comparison',t('动手比较','Compare runs')],
        ['attention-midpoint.html#step-1',t('从一张图看起','Start with one image')]],
      data:'attention_midpoint.csv'
    },
    {
      tag:'v0.5.0', date:'2026-12-30', topic:t('全连接网络 · 行与列','Dense networks · Rows and columns'),
      title:t('为什么更接近原模型的分数，却把 0 认成了 7？','How did a closer score turn a 0 into a 7?'),
      meaning:t('在 MNIST 手写数字测试集上，我们让一个线性分类器用 784 个像素给 0 到 9 各打一个分。另一个全连接网络提供 64 个固定特征。每一对数字都再加一个特征，试四种办法估计两者的分数差。45 对数字各测三次，<strong>135 组中有 122 组</strong>同时考虑行和列的亮度关系时，分差误差最小。',
        'A linear classifier scores digits 0 through 9 from the 784 pixels of each MNIST test image. We took 64 fixed features from a separate dense network and added one feature per digit pair. We tried four ways to estimate the difference between the two scores. Across 45 pairs and three training runs, using both row and column relationships gave the smallest error in <strong>122 of 135 comparisons</strong>.'),
      evidence:t('第一次训练的测试图 717 写的是 0。用 0 的分数减去 7 的分数，正数选 0，负数选 7。原分类器给出 +0.138 分。只考虑每行、每列各自的亮度，估计值为 +2.501 分。再考虑哪些行、哪些列常一起亮，估计值为 −0.427 分。它离 +0.138 更近，却落到了零的另一侧。',
        'In run 1, image 717 shows a 0. Subtract the score for 7 from the score for 0. A positive gap favors 0 and a negative gap favors 7. The original gap was +0.138 points. Using each row and column’s brightness alone gave +2.501. Including which rows and columns light up together gave −0.427. That is closer to +0.138 but crosses zero.'),
      limit:t('在这次训练的 2,008 张 0 或 7 中，只看各自亮度时认对 2,001 张，加入行列关系后认对 1,998 张。全部 135 组中，有 37 组的分差误差减小，识别正确的张数也减少了。',
        'Among the 2,008 images of 0 or 7 in this run, the brightness-only fit got 2,001 right. Adding row and column relationships gave 1,998 correct. Across all 135 groups, 37 had smaller gap errors and fewer correct predictions.'),
      links:[['probe-axes.html#axis-lab',t('比较四种加权','Compare the four fits')],
        ['probe-axes.html#step-1',t('查看第 717 号图的分差','Trace image 717')]],
      data:'probe_axes.csv'
    },
    {
      tag:'v0.4.0', date:'2026-12-30', topic:t('Transformer · 预测变化','Transformer · Prediction changes'),
      title:t('复查哪些图片，最容易发现模型压缩前后的预测不同？','Which images reveal different predictions after compression?'),
      meaning:t('单头 Transformer 把每张 MNIST 手写数字图分成 16 块。我们简化了决定各图块如何交换信息的注意力分数表，比较简化前后模型认出的数字。每次从一万张图里挑出原模型第一名和第二名分数最接近的 1,000 张。三次训练中，<strong>这三份名单覆盖了 611 次预测变化中的 580 次</strong>。',
        'A single-head Transformer splits each MNIST digit into 16 patches. We simplified the attention scores that govern how patches exchange information and checked which digit the model predicted before and after. In each run we picked the 1,000 of 10,000 images with the smallest gap between the original top two scores. Across three runs this caught <strong>580 of 611 differences</strong>.'),
      evidence:t('第一次训练的测试图 73 写的是 9。原模型选 9，领先第二名仅 0.377 分。把注意力分数表换成四张表的和后，模型选了 7。每张替代用的表中，各行都是同一串数的倍数。按领先分数从小到大排，它是第 212 张。按注意力分数表的变化从大到小排，它是第 2,454 张，进不了前一千名。按表的变化幅度筛选，三份名单只覆盖了 85 次预测变化。',
        'In run 1, image 73 shows a 9. The original model chose 9 by just 0.377 points. After we replaced the attention scores with the sum of four tables, it predicted 7. In each table all rows are multiples of one list. This image ranked 212th by smallest score gap but 2,454th by largest change in the attention scores. The latter rule caught 85 differences across the three runs.'),
      limit:t('三次训练重复使用同一批图，611 次差异涉及 539 张不同的图。其中 310 次从对到错，198 次从错到对，103 次前后都错。筛选方法只决定优先检查哪些图，不能直接提高识别率。',
        'The same images were tested three times. The 611 differences involved 539 distinct images. In 310 cases the model lost a correct prediction, in 198 it corrected an error, and in 103 both predictions were wrong. Ranking images only determines which ones to inspect first.'),
      links:[['attention-audit.html#review-lab',t('挑选复查图像','Select images to check')],
        ['attention-audit.html#missed-case',t('查看漏掉的 4','See the missed 4')]],
      data:'attention_audit.csv'
    },
    {
      tag:'v0.3.0', date:'2026-12-30', topic:t('Transformer · 注意力','Transformer · Attention'),
      title:t('更常选中原模型预测的数字，也会保留它的错误','Matching the original prediction can preserve its mistakes'),
      meaning:t('一张 MNIST 手写数字图分成 16 块。单头 Transformer 用一张 16 × 16 的注意力分数表表示每块图对其他图块的关注程度。我们把每行都减去该行末项，或都减去该行平均值，再用相同数量的表相加来近似它。每张小表的所有行都由同一串数乘上不同系数得到。三次训练各试 1、4、8 张表。<strong>九组中，减均值都更常保留原预测，但只有七组认对了更多图片。</strong>',
        'A single-head Transformer splits each MNIST digit into 16 patches. A 16 × 16 table scores how much each patch attends to each other patch. We subtracted either the last score or the mean score from each row, then approximated it by adding tables where every row is a scaled copy of one list. Across three training runs with 1, 4 or 8 such tables, <strong>subtracting the mean matched more original predictions in all nine comparisons but improved accuracy in only seven.</strong>'),
      evidence:t('第二次训练保留四项时，340 号图写的是 5，原模型认成了 3。减去末项后模型选 5，减去均值后仍选 3。在一万张测试图上，两种近似分别有 238 张和 220 张与原预测不同，分别认对 9,421 张和 9,419 张。',
        'In run 2 with four terms, image 340 shows a 5. The original model predicted 3. Subtracting the last score gave 5. Subtracting the mean kept the 3. On 10,000 test images these two methods differed from the original on 238 and 220 images respectively, and got 9,421 and 9,419 right.'),
      limit:t('少认对两张只发生在这一组。另有一组两种办法都认对 9,513 张。要评价识别效果，仍需逐图核对真实数字。',
        'Only this comparison lost two correct predictions. In one other comparison both methods got 9,513 right. To measure recognition accuracy, check the predicted digits against their actual labels.'),
      links:[['attention-distance.html#attention-replay',t('比较两种近似','Compare approximations')],
        ['attention.html#attention-trace',t('跟踪一张 7','Trace a 7')],
        ['attention-bound.html',t('推导宽度下界','Derive the width bound')]],
      data:'attention_summary.csv'
    },
    {
      tag:'v0.2.0', date:'2026-12-30', topic:t('全连接网络 · 信息下界','Dense networks · Information limits'),
      title:t('模仿数字之间的分数差，能让识别更准吗？','Does reproducing score gaps improve recognition?'),
      meaning:t('在 MNIST 上，一个线性分类器根据 784 个像素给十个数字打分。我们用另一个全连接网络的 64 个固定特征，再为每对数字增加一个特征，估计这两个数字的分数差。拟合时，一种办法同等看待每个位置的权重误差，另一种考虑训练图中哪些行、哪些列常一起亮。<strong>第二种办法在 135 组中都让分差更接近原模型，但有 28 组认对的图片更少。</strong>',
        'A linear classifier uses 784 pixels to score ten digits on MNIST. We used 64 fixed features from a separate dense network plus one new feature per digit pair to estimate the difference between two scores. One fit penalized errors in pixel weights equally. The other accounted for rows and columns that often light up together during training. <strong>The second fit reduced gap error in all 135 groups but got fewer images right in 28.</strong>'),
      evidence:t('第三次训练时，只看写着 1 或 7 的 2,163 张测试图。用 1 的分数减去 7 的分数，分差越大越倾向于 1。两种办法估计分差的误差分别为 2.534 分和 0.583 分，认对的张数却从 2,152 降到 2,142。这里的误差是逐张算出估计值与原分差的差，平方取平均后再开方。',
        'In run 3 we examined the 2,163 test images of 1 or 7. Subtract the score for 7 from the score for 1. A positive gap favors 1. The gap error fell from 2.534 points to 0.583, while correct decisions fell from 2,152 to 2,142. We measured error by squaring each difference from the original gap, averaging the squares and taking the square root.'),
      limit:t('三次训练各比较 45 对数字，共有 135 组。同一万张测试图中，每张都参加九次二选一。这个结果无法直接推算同时识别十个数字的正确率。',
        'The ten digits give 45 pairs across three training runs, or 135 groups. Each of the same 10,000 test images enters nine two-way choices. These results cannot tell us the accuracy of choosing among all ten digits at once.'),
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
  const entries = findings(t)
  const tracks = [
    ['probe_',t('全连接网络如何读取笔画','How dense networks read strokes'),
      t('我们从全连接网络取出 64 个读数，另外拟合一个二分类器，让它模仿线性分类器给两个数字的分差。分差更接近、数字识别正确，是两个不同的评价标准。',
        'We use 64 measurements from a dense network to fit a separate two-way classifier. We measure how closely it reproduces a linear classifier’s score gap and how often it identifies the digit correctly.')],
    ['attention_',t('Transformer 压缩前后的预测','Transformer predictions before and after compression'),
      t('我们简化一个单头视觉 Transformer 的注意力分数表，比较同一张手写数字在简化前后的预测。预测变化可能纠正错误，也可能引入错误。',
        'We simplify the attention score table of a single-head vision Transformer and compare its predictions on the same handwritten digits. A change can correct an error or introduce one.')]
  ]
  return `<section class="research-highlights" aria-labelledby="findings-title">
    <div class="page-top">
      <div class="eyebrow">${t('MNIST · 手写数字识别','MNIST · Handwritten digits')}</div>
      <h1 id="findings-title">${t('研究亮点','Research highlights')}</h1>
      <p>${t('两组实验都使用 MNIST 手写数字。每组链接按研究顺序排列，下方保留各版本的实验记录。','Both lines of work use MNIST handwritten digits. Follow the links in study order or browse individual releases below.')}</p>
    </div>
    <nav class="study-index" aria-label="${t('按研究问题阅读','Read by question')}">
      ${tracks.map(([prefix,title,description])=>`<section><h2>${title}</h2><p>${description}</p><ol>
        ${entries.filter(entry=>entry.data.startsWith(prefix)).reverse().map(entry=>`<li><a href="#${entry.tag.replaceAll('.','-')}">${entry.title}</a></li>`).join('')}
      </ol></section>`).join('')}
    </nav>
    ${entries.map(entry=>{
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
