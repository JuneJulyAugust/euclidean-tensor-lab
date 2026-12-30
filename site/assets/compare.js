const panel = document.querySelector('#comparison')
const runs = panel.querySelectorAll('.compare-run')
function selectRun() {
  const selected = Number(panel.querySelector('input:checked').value)
  runs.forEach((run,index)=>{run.hidden = index!==selected})
}
panel.addEventListener('change',selectRun)
selectRun()

const canvas = panel.querySelector('canvas')
if (canvas) {
  const pixels = JSON.parse(panel.querySelector('script').textContent)
  const context = canvas.getContext('2d')
  const image = context.createImageData(28,28)
  pixels.forEach((v,i)=>image.data.set([v,v,v,255],4*i))
  context.putImageData(image,0,0)
}
