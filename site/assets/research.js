const runs = JSON.parse(document.querySelector('#study-data').textContent)
const seed = document.querySelector('#study-seed')
const rank = document.querySelector('#study-rank')

function showCounts() {
  for (const cell of document.querySelectorAll('[data-count]')) {
    const [mode,key] = cell.dataset.count.split('-')
    const row = runs.find(r => r.seed===seed.value && r.rank===rank.value && r.mode===mode)
    cell.textContent = row[key]
  }
}
seed.onchange = showCounts
rank.onchange = showCounts
showCounts()
