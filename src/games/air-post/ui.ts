import { type Journey, clockIDs } from './journey'
import { letters, serials, type Line } from './letters'

export const svg = (id: string) => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>'
const button = (action: string, content: string, style = '') =>
  '<button class="' + style + '" data-do="' + action + '">' + content + '</button>'
const icon = (act: string, id: string, name: string) =>
  '<button data-do="' +
  act +
  '" class="ico" aria-label="' +
  name +
  '" title="' +
  name +
  '">' +
  svg(id) +
  '</button>'
const cap = (s: string) => '<div class="cap">' + s + '</div>'
const roman = (i: number) => serials[i]
const strip = (style: string, children: string) => '<div class="' + style + '">' + children + '</div>'
const eyebrow = (s: string) => '<div class="eyebrow">' + s + '</div>'

export type Overlay = 'help' | 'bag' | 'restart' | 'memory' | 'reread'
export class View {
  constructor(public zh: boolean) {}
  t = (en: string, zh: string) => (this.zh ? zh : en)
  line = (x: Line) => x[Number(this.zh)]
  title() {
    return this.t('The Air Post', '风邮局')
  }
  language() {
    const name = this.t('切换到简体中文 (L)', 'Switch to English (L)')
    return (
      '<button class="language" lang="' +
      this.t('zh-Hans', 'en') +
      '" data-do="language" aria-keyshortcuts="L" title="' +
      name +
      '" aria-label="' +
      name +
      '">' +
      this.t('中文', 'EN') +
      '</button>'
    )
  }
  tools(home: boolean, muted: boolean) {
    const t = this.t
    return (
      (home ? '' : icon('bag', 'bag', t('Postbag (B)', '邮袋（B）'))) +
      icon(
        'mute',
        muted ? 'silent' : 'vol',
        muted ? t('Sound on (M)', '开启声音（M）') : t('Mute (M)', '静音（M）'),
      ) +
      this.language() +
      icon('help', 'info', t('How to play (H)', '玩法说明（H）'))
    )
  }
  letter(game: Journey) {
    const l = letters[game.leg]
    const note =
      '<article class="sheet">' +
      strip(
        'lettertop',
        cap(this.t('Letter', '信件') + ' ' + roman(game.leg) + ' · ' + this.line(l.location)) +
          strip('seal', svg('wings')),
      ) +
      '<h2>' +
      this.line(l.to) +
      '</h2><p>' +
      this.line(l.message) +
      '</p><em>' +
      this.line(l.sender) +
      '</em></article>'
    return (
      '<div class="scroll"><section class="spread">' +
      note +
      '<aside class="cabinet"><canvas id="instrument" width="960" height="600" aria-hidden="true"></canvas>' +
      '<div id="operation" aria-live="polite">' +
      this.operation(game) +
      '</div></aside></section></div>'
    )
  }
  operation(g: Journey) {
    const t = this.t,
      l = letters[g.leg]
    if (g.stage === 'ready')
      return (
        '<p>' +
        this.line(l.discovery) +
        '</p>' +
        button('depart', t('Fly to ', '飞往') + this.line(l.destination) + svg('arrow'), 'primary gold')
      )
    let controls = ''
    if (g.leg === 0)
      controls = button(
        'pump',
        svg('wind') +
          t('Hold to fill', '按住充气') +
          ' <output id="level">' +
          Math.round(g.charge * 100) +
          '%</output>',
        'primary gold',
      )
    if (g.leg === 1)
      controls = strip(
        'row',
        clockIDs
          .map((i) => button('clock' + i, roman(i), 'switch' + (g.clock === i ? ' selected' : '')))
          .join('') + button('match', t('Check', '核对') + svg('check'), 'gold primary'),
      )
    if (g.leg === 2)
      controls = strip(
        'leafkeys',
        clockIDs
          .map(
            (i) =>
              '<button class="switch" aria-label="' +
              t('Turn leaf ', '转动金箔 ') +
              roman(i) +
              t(g.leaves[i] ? ', horizontal' : ', vertical', g.leaves[i] ? '，水平' : '，竖直') +
              '" data-do="leaf' +
              i +
              '">' +
              roman(i) +
              ' ' +
              svg('repeat') +
              '</button>',
          )
          .join(''),
      )
    if (g.leg === 3)
      controls =
        '<label class="years"><span>' +
        t('Today', '今天') +
        '</span><input id="pressure" type="range" min="18" max="100" value="' +
        Math.round(100 * g.pressure) +
        '" aria-label="' +
        t('Street pressure', '街道气压') +
        '"><span>' +
        t('Far future', '遥远的未来') +
        '</span></label>'
    return '<p id="hint">' + this.line(l.instruction) + '</p>' + controls
  }
  flight(g: Journey) {
    const t = this.t
    return (
      '<div id="air">' +
      g.flight.marks
        .map((_, i) => {
          const stamp = i === 3,
            delivery = i === 4
          const name = stamp
            ? t('Collect the blue stamp', '收集蓝色邮票')
            : delivery
              ? t('Deliver the letter', '投递信件')
              : t('Fly through ring ', '穿过光环 ') + roman(i)
          return (
            '<button class="mark ' +
            (stamp ? 'stamp' : delivery ? 'delivery' : 'ring') +
            '" data-to="' +
            i +
            '" aria-label="' +
            name +
            '">' +
            (stamp
              ? '<span>' + svg('feather') + '</span>'
              : delivery
                ? '<span>' + svg('mail') + '</span>'
                : '<i></i>') +
            '</button>'
          )
        })
        .join('') +
      '</div>' +
      '<div id="waybill">' +
      cap(t('Delivery ', '投递 ') + roman(g.leg) + ' / IV') +
      '<b>' +
      this.line(letters[g.leg].destination) +
      '</b></div>' +
      '<div id="pilot">' +
      strip('directions', '<strong id="mission" aria-live="polite"></strong><small></small>') +
      button('glide', svg('wind') + t('Glide', '滑翔') + '<kbd>' + t('Space', '空格') + '</kbd>', 'glide') +
      '</div>'
    )
  }
  ending(g: Journey) {
    const t = this.t
    const start = '<div class="scroll"><section class="final">'
    if (!g.bell)
      return (
        start +
        eyebrow(t('The spring fair', '春日集市')) +
        '<h1>' +
        t('One year later', '一年后') +
        '</h1>' +
        '<p>' +
        t(
          'I brought the letter home. Mara read it twice, then sat with me on the balcony until the last light went out.',
          '我把信带回了家。玛拉读了两遍，陪我坐在阳台上，直到最后一盏灯熄灭。',
        ) +
        '</p>' +
        '<p>' +
        t(
          'At the next fair, the keeper let me ring the noon bell. “You know her song better than anyone,” he said.',
          '第二年集市，守钟人让我来敲正午的钟。「谁都没你熟悉她的歌。」他说。',
        ) +
        '</p>' +
        '<blockquote>' +
        t('The hands meet at twelve. Mara has one line left.', '时针分针在十二点重合。玛拉还剩最后一句。') +
        '</blockquote>' +
        strip(
          'row',
          button('hour', t('Ring on the hour', '准点敲钟'), 'primary gold') +
            button('song', t('Wait for Mara', '等玛拉唱完'), 'primary gold'),
        ) +
        '</section></div>'
      )
    const together = g.bell === 'hour'
    return (
      start +
      eyebrow(t('The noon bell', '正午的钟声')) +
      '<h1>' +
      (together ? t('A hundred voices', '百人合唱') : t('A little late', '迟来的正午')) +
      '</h1>' +
      '<p>' +
      (together
        ? t(
            'I pulled. As the bell rang, a voice above the bakery picked up the tune. Then another. The whole square was singing with her.',
            '我一拉绳，钟响了。面包店楼上有人接着曲调唱了起来。又一个声音加入了。整个广场的人都在跟着玛拉唱。',
          )
        : t(
            'I held the rope still. In the quiet of the square, for the first time in years, everyone heard the last line.',
            '我攥住钟绳，没有拉。广场上一片寂静。许多年了，大家头一次听清了最后一句。',
          )) +
      '</p>' +
      '<blockquote>' +
      t('“If you find my voice, sing it on.”', '「听见我歌声的人啊，请接着唱下去。」') +
      '</blockquote>' +
      '<p>' +
      (together
        ? t(
            'Every year after that, the bell was our cue to join in.',
            '从那以后，每年钟声一响，我们便一起唱。',
          )
        : t(
            'Only then did I ring. For one beautiful day, noon came a little late.',
            '我这才敲了钟。那是多么美好的一天，连正午都来晚了一点。',
          )) +
      '</p>' +
      button('write', svg('feather') + t('Write to the future', '写给未来') + svg('arrow'), 'primary gold') +
      '</section></div>'
    )
  }
  postcard(g: Journey, chosen: number) {
    const t = this.t
    const picks = [t('The song', '那首歌'), ...letters.map((l) => this.line(l.stamp))]
      .map((title, i) =>
        i !== 0 && !g.hasStamp(i - 1)
          ? ''
          : button('pick' + i, title, 'option' + (i === chosen ? ' selected' : '')),
      )
      .join('')
    return (
      '<div class="scroll"><section class="keepsake"><canvas id="card" role="img" aria-label="' +
      t('Postcard preview', '明信片预览') +
      '"></canvas><div>' +
      eyebrow(t('The last letter', '最后一封信')) +
      '<h2>' +
      t('What will you leave behind?', '你想留下些什么？') +
      '</h2>' +
      '<p>' +
      t(
        'One day our city will fall silent. Choose a memory for whoever finds us.',
        '终有一天，城市会归于寂静。给将来找到我们的人留下一段回忆吧。',
      ) +
      '</p>' +
      strip('choices', picks) +
      '<label class="sign">' +
      t('Signed', '署名') +
      '<input id="signature" maxlength="22" autocomplete="off" placeholder="' +
      t('Pip, the post swallow', '邮差小燕子 皮普') +
      '"></label>' +
      strip(
        'row',
        button('save', svg('save') + t('Save postcard', '保存明信片'), 'primary gold') +
          button('home', t('Title screen', '标题画面'), 'link'),
      ) +
      '<p class="tiny">' +
      t('Saved to your device. Nothing is sent.', '仅保存到本机，不会发送。') +
      '</p></div></section></div>'
    )
  }
  overlay(mode: Overlay, g: Journey, home: boolean, memory: number, stored: boolean) {
    const t = this.t
    const title =
      mode === 'help'
        ? t('How to play', '玩法说明')
        : mode === 'restart'
          ? t('Start over?', '重新开始吗？')
          : mode === 'memory'
            ? this.line(letters[memory].stamp)
            : mode === 'reread'
              ? this.line(letters[memory].to)
              : t('Postbag', '邮袋')
    const head =
      strip('row', svg('wings') + this.language() + icon('close', 'close', t('Close', '关闭'))) +
      '<h2 id="modalTitle">' +
      title +
      '</h2>'
    if (mode === 'restart')
      return (
        head +
        '<p>' +
        t('This clears your route and the stamps you’ve collected.', '这将清除旅程进度和收集的邮票。') +
        '</p>' +
        strip(
          'row',
          button('close', t('Keep playing', '保留进度'), 'primary') +
            button('reset', t('Start over', '重新开始'), 'link'),
        )
      )
    if (mode === 'help')
      return (
        head +
        '<p>' +
        t(
          'You’re Pip, a mechanical swallow. Four letters will take you across a city sealed under glass. All you need to know is in the mail.',
          '你是机械燕子皮普。四封信将带你飞越玻璃穹顶下的城市。所需的线索都在信里。',
        ) +
        '</p>' +
        '<p>' +
        t(
          'Try each machine, then fly through three gold rings and touch the envelope. Collect blue stamps along the way to unlock more memories for your postcard.',
          '试试信旁的机器，再穿过三个金色光环，碰触信封。沿途收集蓝色邮票，就能为明信片解锁更多回忆。',
        ) +
        '</p>' +
        '<p>' +
        t(
          'Click or drag to steer. You can also use the arrow keys or WASD. Choose Glide or press Space to fly to the next ring. There’s no time limit.',
          '点击或拖动控制飞行，也可按方向键或 WASD。选择「滑翔」或按空格键自动飞向下一处目标。旅程不限时。',
        ) +
        '</p>' +
        '<p class="tiny">' +
        t('B · Postbag　 M · Sound　 L · Language', 'B · 邮袋　 M · 声音　 L · 语言') +
        '<br>' +
        (stored
          ? t('Your route is saved on this device.', '旅程进度自动保存在本机。')
          : t(
              'Storage is off. Progress lasts until you close this page.',
              '本地存储不可用，进度仅在本页打开期间保留。',
            )) +
        '</p>' +
        strip(
          'row',
          button('close', t('Got it', '知道了'), 'primary') +
            (home ? '' : button('home', t('Title screen', '标题画面'), 'link')),
        )
      )
    if (mode === 'memory')
      return (
        head +
        '<p>' +
        this.line(letters[memory].memory) +
        '</p>' +
        button('bag', svg('back') + t('Postbag', '邮袋'), 'primary')
      )
    if (mode === 'reread') {
      const l = letters[memory]
      return (
        head +
        '<p class="message">' +
        this.line(l.message) +
        '</p><p>' +
        this.line(l.sender) +
        '</p>' +
        (memory < g.leg || g.stage !== 'letter'
          ? cap(t('Pip’s notes', '皮普的笔记')) + '<p>' + this.line(l.discovery) + '</p>'
          : '') +
        button('bag', svg('back') + t('Postbag', '邮袋'), 'primary')
      )
    }
    return (
      head +
      cap(t('Letters', '信件')) +
      letters
        .slice(0, g.leg + 1)
        .map((l, i) =>
          button('letter' + i, '<span>' + roman(i) + '</span>' + this.line(l.sender) + svg('mail'), 'entry'),
        )
        .join('') +
      cap(t('Stamps', '邮票')) +
      '<p class="tiny">' +
      t('Fly into a blue stamp to keep a memory.', '飞向蓝色邮票，收集一段回忆。') +
      '</p>' +
      letters
        .map((l, i) => {
          const found = g.hasStamp(i)
          return (
            '<button class="entry" data-do="read' +
            i +
            '" ' +
            (found ? '' : 'disabled') +
            '><span>' +
            roman(i) +
            '</span>' +
            (found
              ? this.line(l.stamp)
              : i <= g.leg
                ? this.line(l.destination)
                : t('Undelivered', '尚未送达')) +
            svg(found ? 'feather' : 'mail') +
            '</button>'
          )
        })
        .join('') +
      button('close', t('Continue', '继续旅程'), 'primary')
    )
  }
}
