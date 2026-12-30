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

export function round(t,slug) {
  if (slug==='attention-midpoint') return {
    title:t('检查 200 张，能覆盖多少次预测变化？','How many changes can 200 checks catch?'),
    description:t('左边是名单内预测发生变化的图片数，右边是所有测试图中预测发生变化的图片数。','Each fraction counts changes found out of all changes in that run. Each list contains 200 images.'),
    labels:[t('起点斜率','From the start'),t('中点斜率','From halfway')],
    image:digit('attention_path',t('959 号是 4。第三次训练中，压缩前预测为 9，压缩后预测为 4。中点名单把它排在第 176 位。','Image 959 is a 4. In run 3 the model changed from 9 to 4. The midpoint list put it at rank 176.')),
    runs:bySeed('attention_midpoint',rows=>{
      const changed = rows.filter(r=>r.full!==r.approx)
      const values = ['start_rank','mid_rank'].map(key=>changed.filter(r=>r[key]<=200).length)
      const extra = values[1]-values[0], missed = changed.length-values[1]
      return {values,total:changed.length,note:t(`中点法多覆盖 ${extra} 次，仍漏掉 ${missed} 次。`,`Starting halfway caught ${extra} more changes and still missed ${missed}.`)}
    })
  }
  throw new Error('Unknown comparison '+slug)
}
