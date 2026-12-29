// The image stores raw ink counts in row-major order. Shifts clip each row separately.
export function shiftColumns(pixels, offset) {
  return pixels.map((_,i)=>{
    const column=i%8-offset
    return column<0 || column>=8 ? 0 : pixels[i-offset]
  })
}

export function classify(pixels, {weight,bias}) {
  const scores=weight.map((row,digit)=>row.reduce((sum,w,i)=>sum+w*pixels[i]/16,bias[digit]))
  const peak=Math.max(...scores)
  const scaled=scores.map(s=>Math.exp(s-peak))
  const total=scaled.reduce((a,b)=>a+b)
  return {scores,winner:scores.indexOf(peak),probabilities:scaled.map(s=>s/total)}
}

// Angles are indexed by original digit. All second fields match, so their score cancels.
export function strictWins(angles, coefficient) {
  let wins=0
  for(let i=0;i<8;i++) for(const j of [i,(i+1)%8]){
    const sum=angles[i]+angles[j]
    const scores=angles.map(k=>coefficient*Math.cos(sum-k))
    const target=(i+j)%8
    if(scores.every((s,k)=>k===target || s<scores[target])) wins++
  }
  return wins
}
