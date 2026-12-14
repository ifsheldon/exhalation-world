import { Investigation, isStation, numerals, path, score } from './game'
import type { Place, Station } from './game'
import { label } from './language'
import type { Message } from './copy'

export const get = (id: string) => document.getElementById(id)!
export const icon = (name: string) => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>'
const two = (i: number) => String(i).padStart(2, '0')
export function button(act: string, id: Message, look = 'primary', glyph = 'next') {
  const inner = act === 'next' && isStation(id) ? label('next') + ' · ' + label(id) : label(id)
  return `<button type="button" class="${look}" data-act="${act}"><span>${inner}</span>${glyph ? icon(glyph) : ''}</button>`
}
const instrument = (contents: string) =>
  '<section class="instrument">' + contents + '<div id="feedback" role="status"></div></section>'
const small = (act: string, id: Message, glyph = '') => button(act, id, 'mini', glyph)
function scale(
  id: string,
  title: Message,
  value: number,
  left: Message,
  right: Message,
  leftDone = false,
  rightDone = false,
) {
  const legend = (key: Message, done: boolean) =>
    `<span class="${done ? 'hit' : ''}">${done ? '✓ ' : ''}${label(key)}</span>`
  return `<label class="rangehead" for="${id}"><span class="mini">${label(title)}</span><output for="${id}" id="${id}Out">${value}%</output></label>
    <input id="${id}" type="range" class="${id}" min="0" max="100" value="${value}">
    <div class="legend">${legend(left, leftDone)}${legend(right, rightDone)}</div>`
}
function notation(played = 0) {
  return (
    '<div class="line">' +
    score
      .map((n, i) => `<span data-note="${i}" class="note ${played > i ? 'done' : ''}">${numerals[n]}</span>`)
      .join('') +
    '</div>'
  )
}
const prismNames = ['nearLow', 'nearHigh', 'farHigh', 'farLow'] as const
function inputFor(game: Investigation, p: Station, flow: number, speed: number) {
  const d = game.data
  switch (p) {
    case 'clock':
      return instrument(notation() + button('listen', 'compare', 'primary', 'ear'))
    case 'lungs':
      return instrument(
        scale('valve', 'supply', d.pressure, 'low', 'target') +
          button('steady', 'steady', 'primary', 'check'),
      )
    case 'controls':
      return instrument(
        '<div class="line"><span class="mini">' +
          label('repeat') +
          '</span>' +
          small('replay', 'listen', 'ear') +
          '</div>' +
          notation(d.notes) +
          '<div class="keys">' +
          numerals.map((n, i) => `<button data-act="key-${i}">${n}</button>`).join('') +
          '</div>',
      )
    case 'optics':
      return instrument(
        '<div class="line"><span class="mini">' +
          label('selectPrism') +
          '</span><output>' +
          d.prisms +
          ' / 4</output></div>' +
          '<div class="keys">' +
          prismNames
            .map(
              (key, i) =>
                `<button style="font: 12px var(--sans)" class="${i < d.prisms ? 'lit' : ''}" data-act="prism-${i}">${label(key)}</button>`,
            )
            .join('') +
          '</div>',
      )
    case 'memory':
      return instrument(notation() + button('recall', 'recall', 'primary', 'ear'))
    case 'brain':
      return instrument(
        scale('speed', 'speed', speed, 'slow', 'realtime') + button('hold', 'observe', 'primary', 'point'),
      )
    case 'micro':
      return instrument(
        scale('flow', 'airflow', flow, 'weak', 'strong', d.weak, d.strong) + button('pulse', 'send'),
      )
  }
}
function caption(kicker: string, title: Message, prose: Message) {
  return `<div class="cap">${kicker}</div><h2>${label(title)}</h2><p>${label(prose)}</p>`
}
export function footer(game: Investigation, flow: number, speed: number, revisit: boolean) {
  const p = game.place
  const free = game.mode === 'explore'
  const voice = get('voice'),
    task = get('task')
  const back = button('explore', 'back', 'secondary', 'compass')
  if (p === 'room') {
    voice.innerHTML = free
      ? '<h2>' + label('room') + '</h2><p></p>'
      : caption(label('prologue'), 'ending', 'invitation')
    const watch = button('watch', 'watch', 'secondary', 'play')
    task.innerHTML =
      '<div class="flex">' +
      watch +
      (free ? button('journal', 'destinations', 'secondary', 'book') : button('next', 'examineClock')) +
      '</div>'
    return
  }
  if (p === 'porthole' && !free) {
    voice.innerHTML = caption(label('atWindow'), 'airOutside', 'city')
    task.innerHTML = instrument(
      '<span class="mini">' +
        label('question') +
        '</span>' +
        button('clock', 'fastClock', 'secondary', '') +
        button('thoughts', 'slowMind', 'secondary', ''),
    )
    return
  }
  if (p === 'ending') {
    voice.innerHTML = game.data.finished
      ? caption(label('coda') + ' · 07 / 07', 'ending', 'lastNote')
      : caption(label('coda'), 'keptTime', 'conclusion')
    task.innerHTML = game.data.finished
      ? '<div class="flex">' +
        small('restart', 'startOver', 'reset') +
        button('explore', 'exploreStudio', 'primary', 'compass') +
        '</div>'
      : instrument(notation() + button('finish', 'finish', 'primary', 'ear'))
    return
  }
  if (!isStation(p)) {
    voice.innerHTML = caption(label('notes'), p, `${p}Text`)
    task.innerHTML = back
    return
  }
  const position = path.indexOf(p)
  const ticks = path
    .map((x) => '<i class="' + (x === p ? 'here' : game.data.findings.includes(x) ? 'lit' : '') + '"></i>')
    .join('')
  const complete = game.solved && !revisit
  const step = free
    ? label('studio') + ' · ' + label(p)
    : label('experiment') + ' ' + two(position + 1) + ' / 07'
  const kicker = '<span>' + step + '</span><div class="ticks" aria-hidden="true">' + ticks + '</div>'
  voice.innerHTML = caption(kicker, `${p}Title`, complete ? `${p}Finding` : `${p}Text`)
  if (!complete) {
    task.innerHTML = inputFor(game, p, flow, speed)
    if (revisit) task.innerHTML += small('finding', 'finding', 'book')
  } else {
    const next = free ? back : button('next', game.next === 'porthole' ? 'outside' : game.next)
    task.innerHTML = '<div class="flex">' + small('retry', 'retry', 'reset') + next + '</div>'
  }
}
export function entries(game: Investigation) {
  const locations: Place[] = [...path, 'drawing', 'plates', 'porthole']
  return `<div class="cap">${label('progress', game.data.findings.length)}</div>
    <h2 id="heading">${label('journalTitle')}</h2><p>${label('visit')}</p>
    <div class="index">${locations
      .map((p, i) => {
        const seen = isStation(p) && game.data.findings.includes(p)
        const number = seen ? icon('check') : i < 7 ? two(i + 1) : '✧'
        return `<button data-act="visit-${p}">${icon('next')}<span class="mini">${number}</span>
        <b>${label(p)}</b>${seen && isStation(p) ? '<p>' + label(`${p}Finding`) + '</p>' : ''}</button>`
      })
      .join('')}</div>${button('story', 'resume', 'primary', 'pages')}`
}
export function help(volume: number, sound: boolean, shortMotion: boolean, inGame: boolean) {
  return `<div class="cap">${label('work')}</div><h2 id="heading">${label('settings')}</h2>
    ${scale('music', 'music', volume, 'silent', 'full')}
    <div class="line">${small('sound', sound ? 'mute' : 'unmute', 'ear')}${small('motion', shortMotion ? 'cuts' : 'glides', 'point')}</div>
    <h3>${label('story')}</h3><p>${label('storyHelp')}</p>
    <h3>${label('explore')}</h3><p>${label('exploreHelp')}</p>
    <p>${label('otherHelp')}</p>
    <div class="line"><a data-gallery class="mini">${label('stills')} ${icon('next')}</a><a href="https://www.lightspeedmagazine.com/fiction/exhalation/" target="_blank" rel="noopener noreferrer" class="mini">${label('original')} ${icon('next')}</a></div>
    ${inGame ? button('title', 'titleScreen', 'secondary', '') : ''}${button('restart', 'restart', 'secondary', 'reset')}`
}
