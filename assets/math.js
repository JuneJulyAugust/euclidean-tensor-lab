export function prices(points, q) {
  const sides = points.map(([x,y], i) => {
    const [u,v] = points[(i+1) % 3]
    return Math.hypot(x-u, y-v)
  })
  const independent = sides.reduce((sum, d) => sum + d, 0) * Math.log2(q)
  return { sides, shared: independent / 2, independent }
}

// The inner dimension grows like N^a, 0 <= a <= 1.
export function exponent(a) {
  return a <= 0.5 ? 2 : 1 + a + 1 / (4 * a)
}

// The constant common to a query row cancels in the softmax.
export function retrieve(size, i, j, beta) {
  const scores = Array.from({ length: size ** 2 }, (_, n) => {
    const k = Math.floor(n / size), l = n % size
    return Math.exp(-beta * ((i - k) ** 2 + (j - l) ** 2))
  })
  const total = scores.reduce((sum, x) => sum + x, 0)
  return scores.map(x => x / total)
}

// SVG y increases downward, so a mathematical counterclockwise angle uses -sin.
export function shadow(points, angle) {
  const coordinates = points.map(([x,y])=>x*Math.cos(angle)-y*Math.sin(angle))
  const low = Math.min(...coordinates), high = Math.max(...coordinates)
  return {coordinates, low, high}
}
