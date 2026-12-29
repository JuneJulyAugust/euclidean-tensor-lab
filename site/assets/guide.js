export function setupGuide(markup) {
  const dialog = document.querySelector('#math-guide')
  const search = dialog.querySelector('input')
  const results = dialog.querySelector('.guide-results')
  const status = dialog.querySelector('#guide-count')
  const zh = document.documentElement.lang === 'zh-CN'

  function filter() {
    const words = search.value.trim().toLowerCase().split(/\s+/)
    const matches = [...results.children].filter(entry => {
      const title = entry.querySelector('summary').textContent.toLowerCase()
      entry.hidden = !words.every(word => title.includes(word))
      entry.open = false
      return !entry.hidden
    })
    if (matches.length === 1) matches[0].open = true
    const count = matches.length
    if (count === 1) status.textContent = zh ? '1 个主题' : '1 topic'
    else if (count) status.textContent = zh ? `${count} 个主题 · 展开查看算例` : `${count} topics · Open a worked example`
    else status.textContent = zh ? '没有匹配项，试试更短的词。' : 'No results. Try a shorter name.'
    results.scrollTop = 0
  }

  document.querySelector('#open-guide').addEventListener('click', () => {
    // Only the project's pre-rendered Markdown supplies markup. The query stays plain text.
    if (!results.childElementCount) {
      results.innerHTML = markup
      filter()
    }
    dialog.showModal()
    search.select()
  })
  search.addEventListener('input', filter)
}
