import {readFileSync} from 'node:fs'

function records(name) {
  const [header,...lines] = readFileSync('data/'+name+'.csv','utf8').trim().split('\n')
  const fields = header.split(',')
  return lines.map(line=>{
    const values = line.split(',')
    return Object.fromEntries(fields.map((key,i)=>[key,key==='split'?values[i]:Number(values[i])]))
  })
}

function digit(name,caption) {
  const {pixels} = JSON.parse(readFileSync('data/'+name+'.json','utf8'))
  return {pixels,caption}
}

function bySeed(name,measure) {
  const rows = records(name)
  return [0,1,2].map(seed=>measure(rows.filter(r=>r.seed===seed && (!r.split || r.split==='test'))))
}

function reviewCounts(name,fields) {
  return bySeed(name,rows=>{
    const changed = rows.filter(r=>r.full!==r.approx)
    const values = fields.map(key=>changed.filter(r=>r[key]<=200).length)
    return {values,total:changed.length}
  })
}

export function round(t,slug) {
  if (slug==='attention-midpoint') return {
    title:t('检查 200 张，能覆盖多少次预测变化？','How many changes can 200 checks catch?'),
    description:t('左边是名单内预测发生变化的图片数，右边是所有测试图中预测发生变化的图片数。','Each fraction counts changes found out of all changes in that run. Each list contains 200 images.'),
    labels:[t('起点斜率','From the start'),t('中点斜率','From halfway')],
    image:digit('attention_path',t('959 号是 4。第三次训练中，压缩前预测为 9，压缩后预测为 4。按中点斜率排序，它排在第 176 位。','Image 959 is a 4. In run 3 the model changed from 9 to 4. The midpoint list put it at rank 176.')),
    runs:reviewCounts('attention_midpoint',['start_rank','mid_rank']).map(({values,total})=>{
      const extra = values[1]-values[0], missed = total-values[1]
      return {values,total,note:t(`中点斜率法比起点斜率法多覆盖 ${extra} 次，仍漏掉 ${missed} 次。`,`Starting halfway caught ${extra} more changes and still missed ${missed}.`)}
    })
  }
  if (slug==='probe-half') return {
    title:t('行间权重设为多少，分差最接近线性分类器？','How much do we give up by halving the weight?'),
    description:t('每条横线表示 90,000 次二选一的平均平方误差。越短，估计的分差就越接近线性分类器的分差。','Each bar averages squared gap errors over 90,000 two-way decisions. Shorter means a closer match to the reference scores.'),
    labels:[t('权重 0','Ignore row links'),t('权重 ½','Half weight'),t('权重 1','Full weight')],
    digits:4,unit:t('分²','points²'),
    image:digit('probe_717',t('717 号是 0。第一次训练时，权重设为一半，模型识别为 0。使用完整权重，模型误识别为 7。','Image 717 is a 0. In run 1, half weight picks 0 and full weight picks 7.')),
    runs:bySeed('probe_half',rows=>{
      const sum = key=>rows.reduce((total,r)=>total+r[key],0)
      const values = ['column','half','full'].map(key=>sum(key+'_sse')/sum('images'))
      const [base,half,full] = values
      const kept = (100*(base-half)/(base-full)).toFixed(2)
      const gain = sum('half_correct')-sum('full_correct')
      return {values,note:t(`保留了 ${kept}% 的误差降幅。与完整权重相比，${gain>0?'多':'少'}答对 ${Math.abs(gain)} 次。`,`Half weight retained ${kept}% of the reduction and gave ${Math.abs(gain)} ${gain>0?'more':'fewer'} correct answers than full weight.`)}
    })
  }
  if (slug==='attention-secant') {
    const controls = reviewCounts('attention_midpoint',['start_rank','mid_rank'])
    return {
      title:t('三份名单分别覆盖了多少张预测不同的图片？','How many changes did each list cover?'),
      description:t('每种方法从一万张图中选 200 张。分母是压缩前后预测不同的图片总数。','Each method selects 200 out of 10,000 images. The denominator counts all images with changed predictions.'),
      labels:[t('起点斜率','Initial slope'),t('两组分数','Two readings'),t('中点斜率','Midpoint slope')],
      image:digit('attention_path',t('959 号手写的是 4。第三次训练中，压缩前预测为 9，压缩后预测为 4。','Image 959 is a 4. In run 3, compression changed a 9 to a 4.')),
      runs:reviewCounts('attention_secant',['secant_rank']).map(({values:[two],total},i)=>{
        const [start,mid] = controls[i].values
        return {values:[start,two,mid],total,note:t(`用两组分数筛选，比起点斜率法多覆盖 ${two-start} 张，比中点斜率法少覆盖 ${mid-two} 张。`,`Two readings captured ${two-start} more changes than the initial slope and ${mid-two} fewer than the midpoint slope.`)}
      })
    }
  }
  if (slug==='probe-pixel') return {
    title:t('像素最多变一级，哪些二分类结果可能改变？','Which predictions can change under a one-level edit?'),
    description:t('每次实验有 90,000 次二选一。我们逐次检查，在允许的像素变化范围内，能否让分类器选择另一个数字。','For each of 90,000 decisions per run, we check whether any allowed set of pixel edits can change the predicted digit.'),
    labels:[t('完整行间权重','Full row weight'),t('一半行间权重','Half row weight')],
    unit:t('次','decisions'),
    image:digit('probe_3767',t('3767 号手写的是 7。第一次训练中，两种分类器都识别正确。允许每个像素最多变化一级后，只有行间权重减半的分类器可能把它识别为 0。','Image 3767 is a 7. Both fits recognize it in run 1. Only the half-weight fit can switch to 0 under the allowed edits.')),
    runs:bySeed('probe_pixel',rows=>{
      const sum = key=>rows.reduce((total,r)=>total+r[key],0)
      const values = ['full','half'].map(key=>sum(key+'_can_flip'))
      const [full,half] = ['full','half'].map(key=>sum(key+'_correct_can_flip'))
      return {values,note:t(`其中原来识别正确、调整亮度后可能出错的判断，完整权重有 ${full} 次，减半后有 ${half} 次。`,`Of the initially correct decisions, ${full} at full weight and ${half} at half weight could become errors.`)}
    })
  }
  if (slug==='attention-late') {
    const middle = reviewCounts('attention_secant',['secant_rank'])
    const slope = reviewCounts('attention_midpoint',['mid_rank'])
    return {
      title:t('每次检查 200 张图，哪种排序遗漏更少？','Which ranking misses fewer changes in 200 checks?'),
      description:t('左侧数字是复查名单中预测有变化的图片数。右侧数字是这次测试的全部预测变化数。','The first number counts changes inside each list. The second counts all changes in the run.'),
      labels:[t('在 50% 处读分','Read at 50%'),t('在 75% 处读分','Read at 75%'),t('使用中点斜率','Midpoint slope')],
      image:digit('attention_path',t('959 号图写的是 4。第三次训练时，压缩纠正了原模型的错误。75% 处的估计把这张图排在第 213 位，未进入复查名单。','Image 959 is a 4. Compression fixed the original error in run 3. The 75% estimate ranked it 213th, outside the review list.')),
      runs:reviewCounts('attention_late',['late_rank']).map(({values:[late],total},i)=>{
        const early = middle[i].values[0], bound = Math.min(total,200)
        return {values:[early,late,slope[i].values[0]],total,note:t(`受 200 个名额和实际变化数限制，最多可覆盖 ${bound} 张。75% 处的估计比这个上限少 ${bound-late} 张。`,`At most ${bound} changes fit in 200 checks for this run. The 75% reading fell short by ${bound-late}.`)}
      })
    }
  }
  throw new Error('Unknown comparison '+slug)
}
