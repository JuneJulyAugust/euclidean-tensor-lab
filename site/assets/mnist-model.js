// Pixels are raw bytes. Parameters and intermediate maps use channel, row, column order.
export const side = 28

function factorPairs(model, digit) {
  const {u, v} = model.weights
  if (!u || !v) throw new Error('Expected a factored template')
  const rank = u.length / (10 * side)
  return Array.from({length: rank}, (_, k) => {
    const start = (digit * rank + k) * side
    return {u: u.slice(start, start + side), v: v.slice(start, start + side)}
  })
}

function addOuterProduct(target, {u, v}) {
  for (let i = 0; i < side; i++) {
    for (let j = 0; j < side; j++) target[i * side + j] += u[i] * v[j]
  }
}

export function template(model, digit) {
  const area = side * side
  if (model.id === 'dense') return Float64Array.from(model.weights.weight.slice(digit * area, (digit + 1) * area))
  const result = new Float64Array(area)
  for (const pair of factorPairs(model, digit)) addOuterProduct(result, pair)
  return result
}

// Retain each partial template for the inspector. Add the bias only once.
export function decompose(model, digit, pixels) {
  const sum = new Float64Array(side * side)
  let score = model.weights.bias[digit]
  return factorPairs(model, digit).map(pair => {
    const weights = new Float64Array(sum.length)
    addOuterProduct(weights, pair)
    let points = 0
    for (let i = 0; i < sum.length; i++) {
      sum[i] += weights[i]
      points += pixels[i] / 255 * weights[i]
    }
    score += points
    return {...pair, weights, cumulative: sum.slice(), points, score}
  })
}

// A PyTorch Conv2d filter slides without reversal. Keep the positive part,
// then take the maximum in each disjoint 2 x 2 square.
function convPool(input, width, filters, bias, size) {
  const channels = input.length / (width * width)
  const pooledWidth = (width - size + 1) / 2
  const result = new Float64Array(bias.length * pooledWidth * pooledWidth)
  for (let out = 0; out < bias.length; out++) {
    for (let row = 0; row <= width - size; row++) {
      for (let col = 0; col <= width - size; col++) {
        let sum = bias[out]
        let coefficient = out * channels * size * size
        for (let channel = 0; channel < channels; channel++) {
          for (let i = 0; i < size; i++) {
            const offset = (channel * width + row + i) * width + col
            for (let j = 0; j < size; j++) sum += input[offset + j] * filters[coefficient++]
          }
        }
        const index = (out * pooledWidth + Math.floor(row / 2)) * pooledWidth + Math.floor(col / 2)
        result[index] = Math.max(result[index], sum)
      }
    }
  }
  return result
}

export function scores(model, pixels) {
  const {bias, weight, conv1, bias1, conv2, bias2} = model.weights
  let input = Float64Array.from(pixels, p => p / 255)
  if (model.id === 'cnn') {
    const first = convPool(input, side, conv1, bias1, 5)
    input = convPool(first, 12, conv2, bias2, 3)
  }
  return bias.map((offset, digit) => {
    const row = weight ?? template(model, digit)
    const start = weight ? digit * input.length : 0
    let sum = offset
    for (let i = 0; i < input.length; i++) sum += row[start + i] * input[i]
    return sum
  })
}

export function predict(values) {
  return values.indexOf(Math.max(...values))
}
