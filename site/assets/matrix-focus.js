const instructions = document.documentElement.lang.startsWith('zh')
  ? '8 × 8 方格。用方向键移动，按回车或空格操作。'
  : '8 × 8 matrix. Move with arrow keys. Activate with Enter or Space.'

for (const matrix of document.querySelectorAll('.matrix')) {
  const cells = [...matrix.querySelectorAll(':scope > button')]
  const width = 8
  if (cells.length !== width * width) continue
  matrix.setAttribute('role', 'group')
  matrix.setAttribute('aria-label', instructions)
  let current = cells.find(cell => cell.getAttribute('aria-pressed') === 'true') ?? cells[0]

  cells.forEach((cell, i) => {
    cell.tabIndex = cell === current ? 0 : -1
    function remember() {
      current.tabIndex = -1
      current = cell
      current.tabIndex = 0
    }
    cell.addEventListener('focus', remember)
    cell.addEventListener('click', remember)
    cell.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      const column = i % width
      const step = {
        ArrowLeft: column === 0 ? 0 : -1,
        ArrowRight: column === width - 1 ? 0 : 1,
        ArrowUp: -width,
        ArrowDown: width
      }[event.key]
      if (step === undefined) return
      event.preventDefault()
      cells[i + step]?.focus()
    })
  })
}
