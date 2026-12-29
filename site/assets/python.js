const chinese = document.documentElement.lang.startsWith('zh')
const workerURL = new URL('./python-worker.js', import.meta.url)

for (const cell of document.querySelectorAll('.cell')) {
  const editor = cell.querySelector('textarea')
  const run = cell.querySelector('[data-run]')
  const label = run.querySelector('span') ?? run
  const initialLabel = label.textContent
  const output = cell.querySelector('.output')
  let worker

  function finish(text, failed = false) {
    worker?.terminate()
    worker = null
    label.textContent = initialLabel
    output.textContent = text
    output.hidden = !text
    output.classList.toggle('error', failed)
  }

  run.addEventListener('click', () => {
    if (worker) {
      finish(chinese ? '已停止。' : 'Stopped.')
      return
    }
    // A fresh interpreter isolates edits to globals, modules and files between runs.
    worker = new Worker(workerURL)
    label.textContent = chinese ? '停止' : 'Stop'
    output.hidden = false
    output.classList.remove('error')
    output.textContent = chinese ? '正在启动 Python…' : 'Starting Python…'
    worker.onmessage = ({ data }) => {
      const done = chinese ? '运行完成，无输出。' : 'Finished without output.'
      finish(data.text || done, data.failed)
    }
    worker.onerror = event => finish(event.message ||
      (chinese ? '无法加载 Python，请检查网络连接。' : 'Could not load Python. Check your connection.'), true)
    worker.postMessage(editor.value)
  })

  editor.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && !event.repeat) {
      event.preventDefault()
      run.click()
    }
  })
  cell.querySelector('[data-reset]').addEventListener('click', () => {
    finish('')
    editor.value = editor.defaultValue
  })
}
