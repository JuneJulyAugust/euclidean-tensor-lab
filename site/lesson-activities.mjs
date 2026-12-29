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
    case 'wire':
      return {
        terms: [[3, Number(row === 0 && column === 0)], [7, Number(row === 1 && column === 1)]],
        label: t('屏幕与存档', 'Screen and archive'),
        axes: ['j', 'k'], symbol: 'R', start: 2,
        notes: ['i=0', 'i=1']
      }
    case 'report':
      return {
        terms: [[[3, 2][row], [1, 2][column]], [[7, 4][row], column]],
        label: t('分钟与报告列', 'Minute and report column'),
        axes: ['i', 'k'], symbol: 'Z', start: 1,
        notes: ['j=0', 'j=1']
      }
    case 'repair':
      return {
        terms: [[Number(0 === column), Number(1 === row)], [0 - 1, row - column]],
        label: t('请求 01 的候选键', 'Candidate for request 01'),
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

function cameraSwitch(t, md) {
  const readings = [3,7]
  const label = t('点选屏幕要读取的摄像头','Choose a camera for the screen')
  const screens = readings.map((value,j) => {
    const inputs = readings.map((count,i) => {
      const pass = Number(i === j)
      const term = md.renderInline(`$${count}\\times ${pass}=${count*pass}$`)
      return `<div class="feed ${pass?'selected':''}"><span>${t('摄像头','Camera')} ${i}</span>${term}
        <b>${pass?t('放行','Pass'):t('拦下','Block')}</b></div>`
    })
    const total = md.renderInline(`$${j===0?value:0}+${j===1?value:0}=${value}$`)
    return `<div data-answer ${j===1?'':'hidden'}>${inputs.join('')}
      <div class="reading">${t('屏幕读数','Display')} ${total}</div></div>`
  })
  return `<section class="walk" data-choice aria-label="${label}">
    <span class="tag">${label}</span>
    <div class="cameras">${readings.map((_,i) => `<button aria-pressed="${i===1}">${t('摄像头','Camera')} ${i}</button>`).join('')}</div>
    <div aria-live="polite" aria-atomic="true">${screens.join('')}</div>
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
    ['把权重换成 $(1,0)$，读数 $(3,7)$ 会输出什么？','With weights $(1,0)$, what do the readings $(3,7)$ give?'],
    ['3', '7', '10'], 0,
    ['第一项留下，第二项归零。$3×1+7×0=3+0=3$。','Keep the first term and zero the second. $3×1+7×0=3+0=3$.'],
    ['要读到第二项 7，需要 $(0,1)$。题目把 1 放在第一个位置。','Reading 7 needs $(0,1)$. Here the one is in the first position.'],
    ['两项都留下才是 10。看第二个权重，$7×0=0$。','Ten keeps both readings. Check the second weight, $7×0=0$.']
  ],
  [
    ['仍要求 $i=j=k$。把读数改成 $(3,9)$，$R_{10}$ 是多少？','Keep $i=j=k$ and change the readings to $(3,9)$. What is $R_{10}$?'],
    ['3','0','9'], 1,
    ['3 来自 $i=0$，但此处 $j=1$。先检查屏幕编号。','The 3 comes from $i=0$, but the screen here requests $j=1$.'],
    ['屏幕选 1，存档选 0。没有一个输入同时等于两者。$3×0+9×0=0$。','Screen 1 and archive 0 disagree. Neither input matches both. $3×0+9×0=0$.'],
    ['9 会到达 $R_{11}$。检查第二个下标，这里存档选了 0。','The 9 reaches $R_{11}$. Check the second index. The archive selected 0 here.']
  ],
  [
    ['三边长仍是 3、4、5。三处共享一个四选一的编号，代价是多少？','The sides still measure 3, 4 and 5. All sites share one of four labels. What does it cost?'],
    ['6','24','12'], 2,
    ['6 是一个比特的代价。四种选择可写作 00、01、10、11，需要两个比特。','Six buys one bit. The choices 00, 01, 10, 11 use two bits.'],
    ['4 是可选编号数。求的是 2 的几次方等于 4，然后再乘半周长。','Four counts labels. Find the power of 2 that gives 4 before multiplying by the half-perimeter.'],
    ['半周长 $(3+4+5)/2=6$，两比特选出四种编号。$6×2=12$。','The half-perimeter is $(3+4+5)/2=6$. Two bits select four labels. $6×2=12$.']
  ],
  [
    ['报告仍用第二列权重 $(2,1)$。第二分钟改为 $(2,5)$，新分数是多少？','Keep the second column of weights $(2,1)$. Change the second minute to $(2,5)$. What is the new score?'],
    ['9','7','8'], 0,
    ['选新的一行和原来的第二列。$2×2+5×1=4+5=9$。','Take the new row and the old second column. $2×2+5×1=4+5=9$.'],
    ['直接相加得到 7。第一台摄像头还要乘以 2。','Adding the readings gives 7. The first camera has weight 2.'],
    ['8 是旧读数 $(2,4)$ 算出的结果。末项增加了 1，权重是 1。','Eight used the old row $(2,4)$. Its last entry rose by one with weight 1.']
  ],
  [
    ['请求 10，候选 01。交换项给 1。修正项应给多少？','Request 10, candidate 01. The swapped term gives 1. What correction do we need?'],
    ['0','−1','1'], 1,
    ['目标是零，修正项要让已有的 1 消失。','The target is zero. The correction must cancel the existing 1.'],
    ['$(1-0)(0-1)=1×(-1)=-1$，两项之和是零。','$(1-0)(0-1)=1×(-1)=-1$, so the terms sum to zero.'],
    ['再加 1 会得到 2。检查候选那一边，$0-1=-1$。','Adding 1 would give 2. On the candidate side $0-1=-1$.']
  ],
  [
    ['只有两条记录，值为 3、7。分数都为 0。Softmax 加权输出是多少？','Two records hold 3 and 7. Both scores are 0. What is the softmax-weighted output?'],
    ['0','7','5'], 2,
    ['分数为零时指数是 $e^0=1$。把两个 1 各除以总和。','A zero score gives $e^0=1$. Divide each of the two ones by their sum.'],
    ['7 是较大的读数。两个分数相同，两个权重就相等。','Seven is the larger reading. Equal scores give equal weights.'],
    ['两个权重都是 $1/(1+1)=1/2$。输出为 $(3+7)/2=5$。','Both weights are $1/(1+1)=1/2$. The output is $(3+7)/2=5$.']
  ],
  [
    ['配对模型的三个分差为 $g_{00}=3$、$g_{04}=-1$、$g_{40}=-2$。最后一个 $g_{44}$ 是多少？','A pair model gives $g_{00}=3$, $g_{04}=-1$ and $g_{40}=-2$. What is $g_{44}$?'],
    ['−3','−6','6'], 1,
    ['$-3$ 是右边两项的和。左边还有一个 $+3$ 要减掉。','The right sum is $-3$. Remember the $+3$ already on the left.'],
    ['$3+g_{44}=-1-2=-3$。两边减 3 得 $-6$，最后一题需要正号，所以必错。','$3+g_{44}=-1-2=-3$. Subtract 3 to get $-6$. This last case needs a positive sign, so it fails.'],
    ['若填 6，左边是 $3+6=9$，右边却是 $-1-2=-3$。','Using 6 gives $3+6=9$ on the left but $-1-2=-3$ on the right.']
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
  if (name === 'cameras') return cameraSwitch(t, md)
  return name === 'projections' ? projections(t) : cellWalk(t, md, name)
}
