// The practice preview keeps a draft of the five choices only, in this tab's memory.
// The original A to Z site can opt in to its existing live inquiry flow at /practice/#inquire.
;(() => {
  'use strict'
  const dialog = document.getElementById('intake')
  const form = document.getElementById('flow')
  const api = 'https://clients.cannoncodeconnect.com/api/social-lead/'
  const onLivePage = () => location.origin === 'https://atoznutrition.netlify.app' &&
    location.pathname === '/practice/' && location.hash === '#inquire'
  window.isPracticeInquiry = onLivePage
  const slots = ['Tuesday at 9 AM', 'Wednesday at 1 PM', 'Thursday at 4 PM']
  const keys = ['goal', 'timeline', 'budget', 'location', 'source']
  let live, program, profile, step, answers, contact, result, pending
  const word = key => profile.words['page.' + key]
  const question = key => word('q.' + key)
  const answer = key => word('q.' + key + '.' + answers[key])

  function add(parent, tag, cls, text) {
    const el = document.createElement(tag)
    if (cls) el.className = cls
    if (text != null) el.textContent = text
    parent.append(el)
    return el
  }
  function button(parent, label, fn, cls = 'text-link') {
    const b = add(parent, 'button', cls, label)
    b.type = fn ? 'button' : 'submit'
    if (fn) b.addEventListener('click', fn)
    return b
  }
  function startPage(title, n) {
    form.replaceChildren()
    form.onsubmit = e => e.preventDefault()
    const label = live ? 'Live inquiry · A to Z Nutrition' : 'Preview · Nothing will be sent'
    add(form, 'p', 'kicker', label)
    const h = add(form, 'h2', '', title)
    h.id = 'intake-title'
    h.tabIndex = -1
    if (n) {
      const p = add(form, 'progress', 'progress')
      p.max = 7
      p.value = n
      p.setAttribute('aria-label', 'Inquiry progress')
      add(form, 'p', 'hint', 'Step ' + n + ' of 7' + (program && !live ? ' · ' + program : ''))
    }
    dialog.scrollTop = 0
    form.scrollTop = 0
    if (dialog.open) h.focus({ preventScroll: true })
  }
  function error(message, field) {
    form.querySelector('.error')?.remove()
    const box = add(form, 'p', 'error', message)
    box.id = 'intake-error'
    box.setAttribute('role', 'alert')
    const actions = form.querySelector('.actions')
    if (actions) actions.before(box)
    if (field) {
      field.setAttribute('aria-invalid', 'true')
      field.setAttribute('aria-describedby', box.id)
      field.focus()
      field.addEventListener('input', () => {
        field.removeAttribute('aria-invalid')
        field.removeAttribute('aria-describedby')
        box.remove()
      }, { once: true })
    }
    box.scrollIntoView({ block: 'nearest' })
  }
  function controls(label, next, back) {
    const actions = add(form, 'div', 'actions')
    if (back) button(actions, word('back'), back)
    const submit = button(actions, label, null, 'button')
    form.onsubmit = event => {
      event.preventDefault()
      if (!pending && !submit.disabled) next()
    }
    return submit
  }
  function pick(list, current, submitText, accept, back) {
    const group = add(form, 'div', 'options')
    group.setAttribute('role', 'radiogroup')
    group.setAttribute('aria-labelledby', 'intake-title')
    list.forEach(([value, text]) => {
      const label = add(group, 'label')
      const radio = add(label, 'input')
      radio.type = 'radio'
      radio.name = 'choice'
      radio.value = value
      radio.checked = current === value
      radio.required = true
      radio.onchange = () => { current = value; next.disabled = false }
      add(label, 'span', '', text)
    })
    const next = controls(submitText, () => accept(current), back)
    next.disabled = !current
  }

  function go(index) {
    step = index
    if (step === 5) return contactStep()
    if (step === 6) return review()
    const q = profile.questions[step]
    startPage(question(q.key), step + 1)
    pick(q.options.map(code => [code, word('q.' + q.key + '.' + code)]),
      answers[q.key], word('next'), value => {
        answers[q.key] = value
        go(index + 1)
      }, index > 0 ? () => go(index - 1) : null)
    if (!live && index === 0) {
      button(form, 'Try an example', () => {
        answers = { goal: 'both', timeline: 'soon', budget: 'mid', location: 'online', source: 'friend' }
        contact = exampleContact()
        go(6)
      })
    }
    if (index > 0 || answers[q.key]) resetButton()
  }

  const exampleContact = () => ({ name: 'Sam Example', email: 'sam@example.com', phone: '', tips: false })
  function contactStep() {
    startPage(word('contact'), 6)
    add(form, 'p', 'hint', live ? 'Please leave out health details. We can talk about those privately.' : 'Use made-up details to see how this works.')
    const fields = {}
    for (const [key, type, max] of [['name', 'text', 120], ['email', 'email', 254], ['phone', 'tel', 31]]) {
      const label = add(form, 'label', 'field', word(key))
      const input = add(label, 'input')
      input.type = type
      input.name = key
      input.maxLength = max
      input.autocomplete = live ? (key === 'phone' ? 'tel' : key) : 'off'
      input.required = key !== 'phone'
      fields[key] = input
    }
    const consent = add(form, 'label', 'consent')
    const tips = add(consent, 'input')
    tips.type = 'checkbox'
    tips.name = 'tips'
    add(consent, 'span', '', word('tips'))
    const trap = add(form, 'input')
    trap.hidden = true
    trap.tabIndex = -1
    trap.name = 'website'
    trap.autocomplete = 'off'
    function fill(data) {
      for (const key of Object.keys(fields)) fields[key].value = data[key] || ''
      tips.checked = !!data.tips
      trap.value = data.website || ''
    }
    function remember() {
      contact = { name: fields.name.value.trim().replace(/\s+/g, ' '), email: fields.email.value.trim(),
        phone: fields.phone.value.trim() || null, tips: tips.checked, website: trap.value }
    }
    fill(contact)
    if (!live) button(form, 'Fill example details', () => {
      fill(exampleContact())
      form.querySelector('.error')?.remove()
      for (const input of Object.values(fields)) {
        input.removeAttribute('aria-invalid')
        input.removeAttribute('aria-describedby')
      }
      fields.name.focus()
    })
    controls('Review', () => {
      remember()
      if (contact.name.length < 2 || /[<>]/.test(contact.name)) return error('Enter your name using at least two characters.', fields.name)
      if (!/^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/.test(contact.email) || !fields.email.validity.valid) return error('Enter an email like sam@example.com.', fields.email)
      if (contact.phone && !/^\+?[0-9][0-9 ().-]{5,28}[0-9]$/.test(contact.phone)) return error('Start with a number or +, or leave the phone blank.', fields.phone)
      go(6)
    }, () => { remember(); go(4) })
    resetButton()
  }

  function review() {
    startPage('Does this look right?', 7)
    const summary = add(form, 'dl', 'summary')
    function row(key, value) {
      const line = add(summary, 'div')
      add(line, 'dt', '', key)
      add(line, 'dd', '', value)
    }
    for (const key of keys) row(question(key), answer(key))
    row('Contact', [contact.name, contact.email, contact.phone].filter(Boolean).join(' · '))
    row('Email tips', contact.tips ? 'Yes' : 'No')
    button(form, 'Edit answers', () => go(0))
    if (live) add(form, 'p', 'hint', 'Sending this inquiry shares the details above with A to Z Nutrition.')
    controls(live ? 'Send inquiry' : 'See my next step', () => {
      if (live) return send()
      const fit = ['now', 'soon'].includes(answers.timeline) && ['mid', 'high'].includes(answers.budget) &&
        ['local', 'online'].includes(answers.location)
      finish({ fit })
    }, () => go(5))
    resetButton()
  }

  async function post(route, body) {
    if (!live || !onLivePage() || !dialog.open) throw new Error('inactive')
    const response = await fetch(api + route, {
      method: 'POST', mode: 'cors', cache: 'no-store', credentials: 'omit', redirect: 'error',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug: 'atoz', ...body }), signal: pending.signal
    })
    if (response.status === 429 || response.status === 400) throw new Error(String(response.status))
    const data = await response.json()
    if (!data.ok || response.status !== (route === 'submit' ? 201 : 200)) throw new Error('failed')
    return data
  }
  async function request(route, body, success) {
    if (pending) return
    const controller = pending = new AbortController()
    const timer = setTimeout(() => controller.abort(), 15000)
    const submitting = route === 'submit'
    startPage(submitting ? 'Sending your inquiry…' : 'Getting your questions ready…')
    try {
      const data = await post(route, body)
      if (pending !== controller || !dialog.open) return
      pending = null
      success(data)
    } catch (err) {
      if (pending !== controller || !dialog.open) return
      pending = null
      if (!submitting) {
        startPage('I couldn’t load the questions.')
        button(form, 'Try again', () => window.startIntake(), 'button')
      } else {
        review()
        error(err.message === '429' ? word('rate') : err.message === '400' ? word('invalid') :
          'I couldn’t confirm delivery. Please wait before trying again to avoid sending twice.')
      }
    } finally {
      clearTimeout(timer)
    }
  }
  function send() {
    request('submit', { ...contact, ...answers }, finish)
  }
  function nextLink(raw) {
    try {
      const url = new URL(raw)
      if (url.protocol !== 'https:' || url.username || url.password) return null
      if (/^(www\.)?practicebetter\.io$/.test(url.hostname) && url.pathname === '/') return null
      if (url.hostname === 'atoznutrition.netlify.app' && /^\/guide\/?$/i.test(url.pathname)) return null
      return url.href
    } catch { return null }
  }

  function finish(data) {
    result = true
    contact = {}
    answers = {}
    const fit = data.fit === true
    startPage(fit ? word('fit.title') : word('guide.title'))
    if (!live && fit) {
      add(form, 'p', 'hint', 'Try a sample time in Pacific time. These are examples only.')
      pick(slots.map(slot => [slot, slot]), null, 'Preview booking', slot => {
        startPage('Here’s your sample visit.')
        add(form, 'p', '', slot + ' Pacific time')
        add(form, 'p', 'hint', 'No appointment was booked. You can close this preview or start over.')
        button(form, 'Done', () => dialog.close(), 'button')
        resetButton()
      })
    } else {
      if (live) add(form, 'p', 'hint', 'Your inquiry reached A to Z Nutrition.')
      const url = live && data.next?.kind === (fit ? 'booking' : 'guide') && nextLink(data.next.url)
      if (url) {
        const link = add(form, 'a', 'button', word(fit ? 'fit.button' : 'guide.button'))
        link.href = url
        link.rel = 'noopener noreferrer'
      } else if (!fit) {
        button(form, word('guide.button'), () => {
          dialog.close()
          window.openGuide()
        }, 'button')
      } else {
        add(form, 'p', '', 'I’ll follow up by email about a time to meet.')
        button(form, 'Done', () => dialog.close(), 'button')
      }
    }
    resetButton()
  }
  function resetButton() {
    button(form, 'Start over', () => {
      clear()
      window.startIntake(program)
    })
  }
  function clear() {
    pending?.abort()
    pending = null
    profile = null
    answers = {}
    contact = {}
    result = false
    step = 0
    form.replaceChildren()
    form.onsubmit = e => e.preventDefault()
  }
  function closed() {
    if (dialog.open) return
    if (pending || result) clear()
    else {
      contact = {}
      step = Math.min(step, 5)
      form.replaceChildren()
      form.onsubmit = e => e.preventDefault()
    }
  }
  dialog.querySelector('.close').addEventListener('click', () => dialog.close())
  dialog.addEventListener('close', closed)
  window.addEventListener('pagehide', () => {
    if (dialog.open) dialog.close()
    clear()
  })
  window.startIntake = (selection = '') => {
    const nextLive = onLivePage()
    if (live !== nextLive || program !== selection || result || !profile) clear()
    live = nextLive
    program = selection
    if (!dialog.open) dialog.showModal()
    if (profile) return go(step)
    if (!live) {
      profile = window.practice
      return go(0)
    }
    request('page', {}, data => {
      if (!keys.every((key, i) => data.questions?.[i]?.key === key &&
        Array.isArray(data.questions[i].options) && data.questions[i].options.length && data.words?.['page.q.' + key])) {
        startPage('The questions aren’t available right now.')
        button(form, 'Try again', () => window.startIntake(), 'button')
        return
      }
      profile = data
      go(0)
    })
  }
})()
