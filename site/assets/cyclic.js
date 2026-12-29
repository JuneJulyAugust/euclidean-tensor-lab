const diagonal = Math.SQRT1_2
const cosine = [1,diagonal,0,-diagonal,-1,-diagonal,0,diagonal]
const c = r => cosine[(r%8+8)%8]

// The 64-key sweep makes no assumption about distractor sampling.
export function sweep([a,b,u,v]) {
  const bound = Math.min(a,b) < 0 ? null : (1-diagonal)*Math.min(a,b)-2*(Math.abs(u)+Math.abs(v))
  const queries = []
  for(let i=0;i<8;i++) for(let j=0;j<8;j++) {
    const score = (k,l) => a*c(i+j-k)+b*c(j-l)+u*c(i-j-k)+v*c(i-k)
    const key = [(i+j)%8,j]
    let best = -Infinity, rival
    for(let k=0;k<8;k++) for(let l=0;l<8;l++) {
      if (k===key[0] && l===key[1]) continue
      const s = score(k,l)
      if(s>best) {best=s; rival=[k,l]}
    }
    const gap = score(...key) - best
    queries.push({i,j,key,rival,gap,held:(j-i+8)%8<2})
  }
  return {queries, bound, minimum:Math.min(...queries.map(q=>q.gap))}
}
