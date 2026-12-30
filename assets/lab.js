const root = document.querySelector('.workbench')
const tabs = [...document.querySelectorAll('.tabbar a')]
function showLab() {
  const tab = tabs.find(t => t.hash === location.hash) || tabs[0]
  tabs.forEach(t => t.setAttribute('aria-current', t === tab ? 'page' : 'false'))
  root.querySelectorAll('[data-lab]').forEach(s => s.hidden = s.dataset.lab !== tab.hash.slice(1))
}
window.addEventListener('hashchange', showLab)
showLab()
