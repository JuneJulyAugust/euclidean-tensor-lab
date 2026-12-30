export function prices(points, q) {
  const sides = points.map(([x,y], i) => {
    const [u,v] = points[(i+1) % 3]
    return Math.hypot(x-u, y-v)
  })
  const independent = sides.reduce((sum, d) => sum + d, 0) * Math.log2(q)
  return { sides, shared: independent / 2, independent }
}

// Unit square. Each split has at most 2^bits products, and their sum costs at most two extra units.
export function crossing(gap, bits) {
  const outer = 4 * Math.hypot(0.5, (1-gap)/2)
  const target = 2*Math.SQRT2*bits
  const budget = (outer + gap)*bits + 2
  const bound = (target - outer*bits - 2)/(gap*bits)
  return {target, budget, bound}
}

// SVG y increases downward, so a mathematical counterclockwise angle uses -sin.
export function shadow(points, angle) {
  const coordinates = points.map(([x,y])=>x*Math.cos(angle)-y*Math.sin(angle))
  const low = Math.min(...coordinates), high = Math.max(...coordinates)
  return {coordinates, low, high}
}
