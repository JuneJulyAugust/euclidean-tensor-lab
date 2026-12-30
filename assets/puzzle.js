const zh = document.documentElement.lang.startsWith('zh')
const buttons = [...document.querySelectorAll('[data-corner]')]

function showPattern() {
  const bits = buttons.map(button => button.querySelector('b').textContent)
  let passed = true
  for (const [name,i,j] of [['ac',0,2],['bd',1,3]]) {
    const same = bits[i] === bits[j]
    document.getElementById(name).setAttribute('stroke-dasharray',same ? 'none' : '6 6')
    document.getElementById('compare-'+name).textContent = bits[i] + (same ? ' = ' : ' ≠ ') + bits[j]
    passed &&= same
  }
  document.getElementById('verdict').textContent = bits.join('') + ' · ' +
    (zh ? (passed ? '通过' : '不通过') : (passed ? 'Pass' : 'Fail'))
}

for (const button of buttons) {
  button.onclick = () => {
    const value = button.querySelector('b')
    value.textContent = value.textContent === '0' ? '1' : '0'
    showPattern()
  }
}
showPattern()
