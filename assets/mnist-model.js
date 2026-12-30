// Pixels are raw bytes. Parameters and intermediate maps use channel, row, column order.
export const side = 28

export function template(model, digit) {
  const {weight, u, v} = model.weights
  const area = side * side
  if (model.id === 'dense') return Float64Array.from(weight.slice(digit * area, (digit + 1) * area))
  if (!u || !v) throw new Error('Expected a linear model')
  const rank = u.length / (10 * side)
  const result = new Float64Array(area)
  for (let k = 0; k < rank; k++) {
    const start = (digit * rank + k) * side
    for (let row = 0; row < side; row++) {
      for (let col = 0; col < side; col++) {
        result[row * side + col] += u[start + row] * v[start + col]
      }
    }
  }
  return result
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
