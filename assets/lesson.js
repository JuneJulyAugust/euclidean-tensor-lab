for (const exercise of document.querySelectorAll('[data-choice]')) {
  const buttons = exercise.querySelectorAll('button')
  const answers = exercise.querySelectorAll('[data-answer]')
  buttons.forEach((button, selected) => {
    button.addEventListener('click', () => {
      buttons.forEach((item, i) => item.setAttribute('aria-pressed', String(i === selected)))
      answers.forEach((answer, i) => { answer.hidden = i !== selected })
    })
  })
}

const outline = document.querySelector('#outline')
document.querySelector('a[href="#outline"]').addEventListener('click', () => {
  outline.open = true
})
