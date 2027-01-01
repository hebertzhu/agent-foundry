const clip = document.querySelector('video')
const play = document.querySelector('.play-movie')
const error = document.querySelector('#movie-error')
const chapters = Array.from(document.querySelectorAll('[data-seek]'))
function highlight() {
  const current = chapters.filter((b) => Number(b.dataset.seek) <= clip.currentTime).at(-1)
  for (const b of chapters) {
    if (b === current) b.setAttribute('aria-current', 'step')
    else b.removeAttribute('aria-current')
  }
}
async function start(at) {
  error.hidden = true
  play.hidden = true
  clip.controls = true
  try {
    if (Number.isFinite(at)) clip.currentTime = at
    else if (clip.ended) clip.currentTime = 0
    await clip.play()
  } catch (e) {
    if (e.name !== 'AbortError') error.hidden = false
    if (e.name !== 'AbortError') play.hidden = false
  }
}
clip.addEventListener('timeupdate', highlight)
clip.addEventListener('play', () => {
  clip.controls = true
  play.hidden = error.hidden = true
})
clip.addEventListener('error', () => {
  error.hidden = false
  play.hidden = true
})
play.addEventListener('click', async () => {
  await start()
  clip.focus({ preventScroll: true })
})
for (const button of chapters)
  button.addEventListener('click', () => {
    start(Number(button.dataset.seek))
    const rect = clip.getBoundingClientRect()
    if (rect.top < 0 || rect.bottom > innerHeight) clip.scrollIntoView({ block: 'center' })
  })
if (!clip.error) {
  clip.controls = false
  play.hidden = false
}
highlight()
