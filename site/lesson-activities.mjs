import {patterns, network} from './diagrams.mjs'
import {shadow} from './assets/math.js'

// Keep the row and column visible while evaluating each contribution.
function calculation(t, name, row, column) {
  switch (name) {
    case 'outer':
      return {
        terms: [[[2, 3][row], [5, 7][column]]],
        label: t('外积表','Outer product'),
        axes: ['i', 'j'], symbol: 'P', start: 1,
        notes: [t('相乘','Product')]
      }
    case 'repair':
      return {
        terms: [[Number(0 === column), Number(1 === row)], [0 - 1, row - column]],
        label: t('固定 i,j 为 01，选择 k,l', 'Fix i,j at 01. Choose k,l'),
        axes: ['k', 'l'], symbol: 'Y', start: 2,
        notes: [t('交换', 'Swap'), t('修正', 'Repair')]
      }
    default:
      throw new Error('Unknown calculation '+name)
  }
}

function cellWalk(t, md, name) {
  const cells = [0, 1, 2, 3].map(n => {
    const row = Math.floor(n / 2), column = n % 2
    const example = calculation(t, name, row, column)
    const products = example.terms.map(([a,b]) => a * b)
    const value = products.reduce((sum, n) => sum+n, 0)
    const coord = '' + row + column
    const [r,c] = example.axes
    const target = name === 'repair' ? '01' + coord : coord
    const factor = x => x < 0 ? '(' + x + ')' : String(x)
    const lines = example.terms.map(([a,b],k) =>
      `<div><span>${example.notes[k]}</span>${md.renderInline(`$${factor(a)}\\times ${factor(b)}=${products[k]}$`)}</div>`)
    if (name === 'outer') {
      const [u,v] = example.terms[0]
      lines.unshift(`<div>${md.renderInline(`$u_${row}=${u}$`)}${md.renderInline(`$v_${column}=${v}$`)}</div>`)
    }
    const expression = name === 'outer' ? `u_${row}v_${column}` : products.map(factor).join('+')
    const total = md.renderInline(`$${example.symbol}_{${target}}=${expression}=${value}$`)
    const active = n === example.start
    return {
      button: `<button aria-pressed="${active}" aria-label="${r}=${row}, ${c}=${column}, ${t('结果','result')} ${value}">${value}</button>`,
      trace: `<div data-answer ${active?'':'hidden'}><strong>${r} = ${row} · ${c} = ${column}</strong>${lines.join('')}<b>${total}</b></div>`,
      label: example.label, axes: example.axes
    }
  })
  const {label,axes:[r,c]} = cells[0]
  return `<section class="walk" data-choice aria-label="${label}">
    <span class="tag">${t('选一格，跟着算','Pick a cell to follow the arithmetic')}</span>
    <div class="walk-body">
      <div><strong>${label}</strong>
      <div class="four-cells" role="group" aria-label="${label}">
        <span></span><span>${c}=0</span><span>${c}=1</span>
        <span>${r}=0</span>${cells[0].button}${cells[1].button}
        <span>${r}=1</span>${cells[2].button}${cells[3].button}
      </div></div>
      <div class="trace" aria-live="polite" aria-atomic="true">${cells.map(cell => cell.trace).join('')}</div>
    </div>
  </section>`
}

function projections(t) {
  const angles = [0, 45, 90, 135]
  const label = t('比较三角形在四个方向的宽度','Compare the triangle in four directions')
  const frames = angles.map(angle => {
    // In the existing playground SVG y increases downward.
    const points = [[0,0],[0,-3],[4,0]]
    const theta = angle*Math.PI/180
    const {coordinates,low,high} = shadow(points,theta)
    // Keep the projection axis horizontal. Its perpendicular gives each vertex's height.
    const heights = shadow(points,theta+Math.PI/2)
    const x = value => 164 + 45 * (value - (low+high)/2)
    const vertices = coordinates.map((v,i) => [x(v), 244 - 45*(heights.coordinates[i]-heights.low)])
    const marks = vertices.map(([cx,cy], i) => {
      const offset = cx <= 164 ? -15 : 15
      return `<path d="M${cx} ${cy}V277" stroke="#7995ce" stroke-dasharray="4 4"/>
        <circle cx="${cx}" cy="${cy}" r="5" fill="#204dde"/>
        <text x="${cx+offset}" y="${cy+4}" text-anchor="middle">${'ABC'[i]}</text>
        <circle cx="${cx}" cy="277" r="5" fill="#b64714"/>`
    }).join('')
    const text = coordinates.map((v,i)=>`${'ABC'[i]} = ${Number(v.toFixed(3))}`).join(' · ')
    return `<div data-answer ${angle===0?'':'hidden'}>
      <svg viewBox="0 0 328 298" aria-hidden="true">
        <polygon points="${vertices.join(' ')}" stroke="#204dde" stroke-width="2" fill="#edf3ff"/>
        <path d="M8 277H320" stroke="#cad4e4"/>
        <path d="M${x(low)} 277H${x(high)}" stroke="#db652c" stroke-width="4"/>${marks}
      </svg>
      <div>${text}</div><strong>${t('宽度','Width')} ≈ ${(high-low).toFixed(3)}</strong>
    </div>`
  })
  return `<section class="walk" data-choice aria-label="${label}">
    <span class="tag">${label}</span>
    <div class="directions">${angles.map(angle=>`<button aria-pressed="${angle===0}">${angle}°</button>`).join('')}</div>
    <div class="projection" aria-atomic="true" aria-live="polite">${frames.join('')}</div>
  </section>`
}

// Every answer explains the calculation, including the common wrong turns.
const checks = [
  [
    ['把 $(3,7)$ 和 $(1,0)$ 的对应格相乘，再相加，结果是多少？','Multiply matching entries of $(3,7)$ and $(1,0)$ and add. What do you get?'],
    ['3','7','10'], 0,
    ['第一项留下，第二项归零。$3×1+7×0=3+0=3$。','Keep the first term. $3×1+7×0=3+0=3$.'],
    ['要取第二项 7，需要 $(0,1)$。题目把 1 放在第一个位置。','Reading 7 needs $(0,1)$. Here the one is in the first position.'],
    ['两项都留下才是 10。看第二个权重，$7×0=0$。','Ten keeps both entries. Check the second weight, $7×0=0$.']
  ],
  [
    ['二值相等表的两列是 $(1,0)$ 和 $(0,1)$。最少用几个外积？','The binary equality table has columns $(1,0)$ and $(0,1)$. How many outer products does it need at minimum?'],
    ['1','2','4'], 1,
    ['一个外积的所有列都是同一列的倍数。这两列做不到。','One outer product gives multiples of one column. These columns point in different directions.'],
    ['一项填左上角，一项填右下角。两列不成比例，一项不够。','One term fills the top left, one the bottom right. The columns are independent so one term fails.'],
    ['表有四格，但只要填两个 1。试试把两个对角格分开。','There are four cells but only two ones. Fill the diagonal cells separately.']
  ],
  [
    ['按顺时针顺序读到 $0110$。修正项 $(i-j)(k-l)$ 是多少？','The clockwise pattern is $0110$. What is the correction $(i-j)(k-l)$?'],
    ['1','0','−1'], 2,
    ['第一个差是 $0-1$，第二个差是 $1-0$。两者异号。','The differences $0-1$ and $1-0$ have opposite signs.'],
    ['总结果为零，因为交换项是 1，修正项要抵消它。','The total is zero. The swap gives 1, so the correction must cancel it.'],
    ['$(0-1)(1-0)=(-1)×1=-1$，与交换项 1 相加得 0。','$(0-1)(1-0)=(-1)×1=-1$. Adding the swap term 1 gives 0.']
  ],
  [
    ['一条长度为 5 的线允许两个编号。它的价格是多少？','A wire of length 5 allows two labels. What is its price?'],
    ['1','5','10'], 1,
    ['一个比特可以表示两个编号。还要乘以长度。','One bit selects one of two labels. Multiply by length as well.'],
    ['因为 $2^1=2$，所以 $5\\log_2 2=5×1=5$。','Since $2^1=2$, we get $5\\log_2 2=5×1=5$.'],
    ['两个编号只需要一位。四个编号才需要两位。','Two labels need one bit. Four labels would take two bits.']
  ],
  [
    ['边长为 3、4、5 的三角形，三个顶点共享一个比特的价格是多少？','On a triangle with sides 3, 4 and 5, what is the price of one bit shared by all three vertices?'],
    ['5','6','12'], 1,
    ['5 只量了最长边。还有一个顶点要共享。','Five measures only the longest side. A third vertex also shares the bit.'],
    ['一位乘以半周长，$(3+4+5)/2=12/2=6$。','Multiply one bit by the half-perimeter, $(3+4+5)/2=12/2=6$.'],
    ['周长 12 对应三条独立的线，每条各带一位。','The full perimeter 12 would buy three independent wires carrying one bit each.']
  ],
  [
    ['把两种分组的张量相加。单位正方形给出的额外价格上限是多少？','For the sum of the two splits, what extra price does the unit square allow?'],
    ['0','2','4'], 1,
    ['要允许在两种方案间选择。这个选择可以用一个共享比特表示。','Allow for the choice of split. A shared bit can encode it.'],
    ['两种选择要一位。正方形的半周长为 $4/2=2$，一位的价格就是 2。','Two choices take one bit. Its price is the half-perimeter $4/2=2$.'],
    ['4 是周长。一位共享选择只需按半周长计价。','Four is the perimeter. One shared choice costs the half-perimeter.']
  ],
  [
    ['两个分数 4 和 2 都减去 3。新的第一名领先多少？','Subtract 3 from both 4 and 2. How far ahead is the new winner?'],
    ['1','2','3'], 1,
    ['1 是新的最高分。还要从它减去第二名的分数。','One is the new top score. Subtract the second score from it.'],
    ['新分数为 1 和 $-1$。差为 $1-(-1)=1+1=2$，与原来相同。','The scores are 1 and $-1$. The gap stays $1-(-1)=1+1=2$.'],
    ['3 是共同减掉的量。计算差时它会抵消。','Three is the common shift. It cancels in the difference.']
  ]
]

export function checkpoint(t, md, index) {
  const [question, options, correct, ...reasons] = checks[index]
  return `<section class="checkpoint" data-choice aria-labelledby="check-title">
    <span class="tag">${t('换个数字试试','Try a new case')}</span>
    <p id="check-title">${md.renderInline(t(...question))}</p>
    <div class="answers">${options.map(value=>`<button aria-pressed="false">${value}</button>`).join('')}</div>
    <div aria-live="polite" aria-atomic="true">${reasons.map((reason,i)=>`<p hidden data-answer><strong>${i===correct?t('答对了。','Correct. '):t('再试一次。','Try again. ')}</strong>${md.renderInline(t(...reason))}</p>`).join('')}</div>
  </section>`
}

export function courseFigure(t, md, name) {
  if (name === 'corners') return patterns(t)
  if (name === 'network') return network(t)
  return name === 'projections' ? projections(t) : cellWalk(t, md, name)
}
