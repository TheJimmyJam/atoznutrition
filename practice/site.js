'use strict'
const select = selector => document.querySelector(selector)
const menu = select('.menu')
const nav = select('#nav')
function toggleNav(open) {
  menu.setAttribute('aria-expanded', String(open))
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu')
  nav.classList.toggle('open', open)
}
menu.onclick = () => {
  const open = !nav.classList.contains('open')
  toggleNav(open)
  if (open) nav.querySelector('a').focus({preventScroll:true})
}
document.addEventListener('click', e => { if (!menu.contains(e.target)) toggleNav(false) })
document.addEventListener('focusin', e => { if (!e.target.closest('.topbar')) toggleNav(false) })
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    toggleNav(false)
    menu.focus()
  }
})
for (const b of document.querySelectorAll('[data-start]')) b.onclick = () => window.startIntake(b.dataset.start)
const photos = [
  ['studio', 'In the studio', 'Anne sitting by a pair of dumbbells at the gym'],
  ['melon', 'In the kitchen', 'Anne slicing watermelon in her kitchen'],
  ['coffee', 'At my desk', 'Anne with coffee and a laptop at her kitchen counter']
]
let index = 0
function showPhoto(dir) {
  index = (index + dir + photos.length) % photos.length
  const [file, title, alt] = photos[index]
  const image = select('#photo')
  image.alt = alt
  image.src = 'assets/anne-' + file + '.webp'
  select('#caption').textContent = title + ' · ' + (index + 1) + ' of ' + photos.length
}
select('#previous').onclick = () => showPhoto(-1)
select('#next').onclick = () => showPhoto(1)

const guide = select('#guide')
const paper = select('#paper')
const notes = Array.from(guide.querySelectorAll('textarea'))
window.openGuide = () => {
  guide.showModal()
  guide.scrollTop = 0
  guide.querySelector('h2').focus({preventScroll:true})
}
for (const b of document.querySelectorAll('[data-guide]')) b.onclick = window.openGuide
guide.querySelector('.close').onclick = () => guide.close()
const wipe = () => {
  notes.forEach(t => { t.value = '' })
  paper.replaceChildren()
}
guide.addEventListener('close', wipe)
window.addEventListener('pagehide', () => {
  if (guide.open) guide.close()
  wipe()
})
function buildSheet() {
  if (!guide.open) return
  paper.replaceChildren()
  function line(tag, text, parent = paper) {
    const node = document.createElement(tag)
    node.textContent = text
    parent.append(node)
    return node
  }
  line('strong', 'A to Z Nutrition Virtual Clinic  /  Anne Apodaca')
  line('h2', 'The Next 20')
  for (const input of notes) {
    const group = line('section', '')
    line('h3', input.parentNode.firstChild.textContent, group)
    line('p', input.value.trim(), group)
  }
}
window.addEventListener('beforeprint', buildSheet)
select('#print').onclick = () => window.print()
select('#save').onclick = () => {
  buildSheet()
  const lines = Array.from(paper.querySelectorAll('strong,h2,h3,p'), el => el.textContent || '_____________________')
  const file = new Blob([lines.join('\n\n')], {type:'text/plain;charset=utf-8'})
  const link = document.createElement('a')
  link.download = 'The Next 20 - My notes.txt'
  link.href = URL.createObjectURL(file)
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
function updateEdition() {
  const live = window.isPracticeInquiry()
  select('#edition').textContent = live ? 'A to Z Nutrition · v1.0' : 'Website preview · v1.0'
  if (live && !guide.open) window.startIntake()
}
window.addEventListener('hashchange', updateEdition)
updateEdition()
if (location.hostname === 'myatoz.cannoncodeconnect.com' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {})
}
