const chinese = document.documentElement.lang.startsWith('zh')
const workerURL = new URL('./python-worker.js', import.meta.url)

for (const [index, cell] of document.querySelectorAll('.cell').entries()) {
  const editor = cell.querySelector('textarea')
  const run = cell.querySelector('[data-run]')
  const reset = cell.querySelector('[data-reset]')
  const label = run.querySelector('span')
  const initialLabel = label.textContent
  const output = cell.querySelector('.output')
  const note = cell.querySelector('small')
  const initialNote = note.textContent
  let worker

  cell.dataset.state = 'idle'
  cell.setAttribute('role', 'group')
  cell.setAttribute('aria-label', (chinese ? 'Python 练习 ' : 'Python exercise ') + (index + 1))
  editor.setAttribute('aria-label', editor.getAttribute('aria-label') + ' ' + (index + 1))
  editor.setAttribute('aria-keyshortcuts', 'Control+Enter Meta+Enter')
  editor.setAttribute('autocapitalize', 'off')
  editor.setAttribute('autocorrect', 'off')

  const copy = document.createElement('button')
  copy.type = 'button'
  copy.dataset.copy = ''
  copy.textContent = chinese ? '复制' : 'Copy'
  reset.before(copy)
  note.setAttribute('role', 'status')
  copy.addEventListener('click', async () => {
    const source = editor.value
    try {
      await navigator.clipboard.writeText(source)
      if (editor.value === source) note.textContent = chinese ? '已复制代码。' : 'Code copied.'
    } catch {
      if (editor.value !== source) return
      editor.focus()
      editor.select()
      note.textContent = chinese
        ? '无法自动复制。已选中代码，请用系统复制命令。'
        : 'Clipboard unavailable. Use Copy on the selected code.'
    }
  })

  function show(state, text) {
    cell.dataset.state = state
    output.textContent = text
    output.hidden = !text
    output.classList.toggle('error', state === 'error')
    output.toggleAttribute('data-finished', state === 'done' || state === 'error')
  }

  function finish(state, text) {
    if (worker) {
      // A reply already queued on the main thread must not replace a newer result.
      worker.onmessage = worker.onerror = null
      worker.terminate()
      worker = null
    }
    label.textContent = initialLabel
    show(state, text)
  }

  run.addEventListener('click', () => {
    if (worker) {
      finish('stopped', chinese ? '已停止。' : 'Stopped.')
      return
    }
    // A fresh interpreter isolates edits to globals, modules and files between runs.
    worker = new Worker(workerURL)
    label.textContent = chinese ? '停止' : 'Stop'
    if (note.textContent !== initialNote) note.textContent = initialNote
    show('loading', chinese ? '正在启动 Python…' : 'Starting Python…')
    worker.onmessage = ({ data }) => {
      if (data.running) {
        show('running', chinese ? '正在运行代码…' : 'Running code…')
        return
      }
      const done = chinese ? '运行完成，无输出。' : 'Finished without output.'
      finish(data.failed ? 'error' : 'done', data.text || done)
    }
    worker.onerror = event => finish('error', event.message ||
      (chinese ? '无法加载 Python，请检查网络连接。' : 'Could not load Python. Check your connection.'))
    worker.postMessage(editor.value)
  })

  editor.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && !event.repeat) {
      event.preventDefault()
      run.click()
    }
  })

  function invalidate() {
    if (cell.dataset.state !== 'idle') finish('idle', '')
    if (note.textContent !== initialNote) note.textContent = initialNote
  }

  editor.addEventListener('input', invalidate)
  reset.addEventListener('click', () => {
    invalidate()
    editor.value = editor.defaultValue
  })
}
