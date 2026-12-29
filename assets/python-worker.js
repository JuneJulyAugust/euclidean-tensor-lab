// Bound the text retained for the page even if an exercise prints in a loop.
const outputLimit = 64 * 1024

self.onmessage = async ({ data: source }) => {
  let text = ''
  const decoder = new TextDecoder()
  function write(bytes) {
    if (text.length < outputLimit) {
      text += decoder.decode(bytes, { stream: true })
      if (text.length >= outputLimit) text = text.slice(0, outputLimit) + '\n…'
    }
    return bytes.length
  }

  try {
    importScripts('./pyodide/pyodide.js')
    const python = await loadPyodide({ indexURL: new URL('./pyodide/', self.location.href).href })
    python.setStdout({ write })
    python.setStderr({ write })
    self.postMessage({ running: true })
    try {
      python.runPython(source, { filename: 'exercise.py' })
    } finally {
      // print(..., end="") can leave bytes buffered even on a successful run.
      python.runPython('import sys\nsys.stdout.flush()\nsys.stderr.flush()')
    }
    self.postMessage({ text: text + decoder.decode(), failed: false })
  } catch (error) {
    text += decoder.decode()
    if (text && !text.endsWith('\n')) text += '\n'
    self.postMessage({ text: text + error.message, failed: true })
  }
}
