const MAX_CARDS = 100
const MAX_TITLE = 80
const MAX_FRONT = 240
const MAX_BACK = 12000

export class StudyCardsError extends Error {
  constructor(message) {
    super(message)
    this.name = 'StudyCardsError'
  }
}

function cleanTitle(value) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new StudyCardsError('title 必须是非空字符串')
  }
  const title = value.trim().replace(/\s+/g, ' ')
  if (title.length > MAX_TITLE) {
    throw new StudyCardsError(`title 不能超过 ${MAX_TITLE} 个字符`)
  }
  return title
}

/**
 * Parse Markdown notes. A level-2 or level-3 heading starts a card; all
 * following text up to the next heading is its answer. Headings inside
 * fenced code blocks are ignored.
 */
export function parseMarkdown(source) {
  if (typeof source !== 'string') {
    throw new StudyCardsError('notes 必须是 Markdown 字符串')
  }
  if (source.length > 200000) {
    throw new StudyCardsError('notes 过长，请控制在 200000 个字符以内')
  }

  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  const cards = []
  let current = null
  let fence = null

  const finish = () => {
    if (!current) return
    const answer = current.answerLines.join('\n').trim()
    if (!answer) {
      throw new StudyCardsError(`卡片「${current.front}」缺少答案正文`)
    }
    if (current.front.length > MAX_FRONT) {
      throw new StudyCardsError(`卡片问题不能超过 ${MAX_FRONT} 个字符：${current.front.slice(0, 32)}…`)
    }
    if (answer.length > MAX_BACK) {
      throw new StudyCardsError(`卡片「${current.front}」的答案过长`)
    }
    cards.push({ front: current.front, back: answer })
    current = null
  }

  for (const line of lines) {
    const fenceMatch = line.match(/^\s*(```+|~~~+)/)
    if (fenceMatch) {
      const marker = fenceMatch[1][0]
      if (!fence) fence = marker
      else if (fence === marker) fence = null
      if (current) current.answerLines.push(line)
      continue
    }

    const heading = !fence && line.match(/^#{2,3}[ \t]+(.+?)[ \t]*#*[ \t]*$/)
    if (heading) {
      finish()
      const front = heading[1].trim()
      if (!front) throw new StudyCardsError('卡片问题不能为空')
      current = { front, answerLines: [] }
      if (cards.length + 1 > MAX_CARDS) {
        throw new StudyCardsError(`一次最多生成 ${MAX_CARDS} 张卡片`)
      }
    } else if (current) {
      current.answerLines.push(line)
    }
  }
  finish()

  if (cards.length === 0) {
    throw new StudyCardsError('没有找到卡片。请用 “## 问题” 作为每张卡片的开头，并在下面写答案。')
  }
  return cards
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function inlineMarkdown(value) {
  return escapeHtml(value)
    .replace(/`([^`\n]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>')
}

const DECK_CSS = `
:root{--paper:#f4eddf;--paper-2:#ebe0cc;--ink:#21332f;--muted:#6d7167;--line:#d6c7ad;--green:#234a42;--green-2:#173b34;--coral:#c45d45;--gold:#d9b36c;--white:#fffaf0}
*{box-sizing:border-box}
html{min-height:100%;background:var(--paper)}
body{margin:0;min-height:100vh;color:var(--ink);font-family:"Noto Sans SC","Microsoft YaHei","PingFang SC",sans-serif;background:radial-gradient(1200px 700px at 85% 8%,rgba(217,179,108,.25),transparent 60%),radial-gradient(900px 600px at 5% 92%,rgba(35,74,66,.12),transparent 60%),var(--paper)}
button{font:inherit}
.page{width:min(1120px,calc(100% - 40px));margin:0 auto;padding:34px 0 46px}
.masthead{display:flex;align-items:center;justify-content:space-between;gap:20px;padding-bottom:24px;border-bottom:1px solid var(--line)}
.brand{display:flex;align-items:center;gap:12px;font-weight:700;letter-spacing:.08em;font-size:15px}
.brand-mark{display:grid;place-items:center;width:38px;height:38px;border-radius:10px;background:var(--green);color:#ffe9ba;font-family:Georgia,"Noto Serif SC",serif;font-size:22px}
.masthead-note{color:var(--muted);font-size:13px;letter-spacing:.08em}
.intro{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:28px;align-items:end;padding:58px 0 42px}
.kicker{margin:0 0 14px;color:var(--coral);font-size:13px;font-weight:700;letter-spacing:.18em;text-transform:uppercase}
h1{margin:0;max-width:850px;font-family:Georgia,"Noto Serif SC","Songti SC",serif;font-weight:600;font-size:clamp(40px,5.4vw,76px);line-height:1.1;letter-spacing:-.035em;text-wrap:balance}
.lead{margin:20px 0 0;color:var(--muted);font-size:clamp(15px,1.6vw,18px);line-height:1.8}
.deck-stat{min-width:142px;padding:20px 22px;border-radius:16px;background:var(--green);color:var(--white);box-shadow:0 18px 50px -30px rgba(23,59,52,.8)}
.deck-stat strong{display:block;font-family:Georgia,serif;font-size:44px;line-height:1;color:#ffe2a8}
.deck-stat span{display:block;margin-top:9px;font-size:12px;opacity:.82;letter-spacing:.12em}
.progress-row{display:flex;align-items:center;gap:16px;margin:0 0 14px;padding:0 6px;color:var(--muted);font-size:13px}
.progress-row .track{height:3px;flex:1;border-radius:99px;background:var(--line);overflow:hidden}
.progress-row .fill{width:0;height:100%;background:var(--coral);transition:width .3s ease}
.progress-row b{color:var(--ink);font-weight:700}
.card-shell{position:relative;min-height:470px;border-radius:24px;background:var(--white);box-shadow:0 34px 70px -38px rgba(40,40,25,.55),0 2px 0 rgba(255,255,255,.8) inset;outline:none;cursor:pointer;overflow:hidden;transition:transform .2s ease,box-shadow .2s ease}
.card-shell:hover{transform:translateY(-2px);box-shadow:0 40px 80px -38px rgba(40,40,25,.62)}
.card-shell:focus-visible{box-shadow:0 0 0 4px rgba(196,93,69,.35),0 34px 70px -38px rgba(40,40,25,.55)}
.card-shell::before{content:"";position:absolute;left:0;top:0;bottom:0;width:9px;background:linear-gradient(var(--coral),#e19762)}
.card-inner{padding:38px 56px 48px 66px;min-height:470px;display:flex;flex-direction:column}
.card-meta{display:flex;justify-content:space-between;align-items:center;gap:20px;color:var(--muted);font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase}
.card-index{font-family:Georgia,serif;font-size:16px;color:var(--coral);letter-spacing:.04em}
.question{margin:44px 0 0;font-family:Georgia,"Noto Serif SC","Songti SC",serif;font-size:clamp(28px,3.5vw,46px);font-weight:600;line-height:1.36;letter-spacing:-.02em;text-wrap:balance}
.rule{height:1px;background:var(--line);margin:32px 0 26px}
.answer-label{margin:0 0 14px;color:var(--coral);font-size:12px;font-weight:700;letter-spacing:.16em}
.answer{font-size:clamp(17px,1.75vw,21px);line-height:1.9;color:#35443e;white-space:normal;overflow-wrap:anywhere}
.answer code{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:.86em;padding:.18em .42em;border-radius:5px;background:var(--paper-2);color:var(--green-2)}
.answer strong{color:var(--ink)}
.hint{display:flex;align-items:center;gap:10px;margin-top:auto;padding-top:36px;color:var(--muted);font-size:14px}
.hint-dot{width:7px;height:7px;border-radius:50%;background:var(--gold)}
.actions{display:flex;align-items:center;gap:16px;padding:24px 6px 0}
.btn{border:0;border-radius:999px;padding:14px 24px;cursor:pointer;font-weight:700;font-size:14px;transition:transform .15s ease,background .15s ease,color .15s ease}
.btn:hover{transform:translateY(-1px)}
.btn:focus-visible{outline:3px solid rgba(196,93,69,.4);outline-offset:2px}
.btn-primary{background:var(--coral);color:#fff}
.btn-primary:hover{background:#b14d38}
.btn-ghost{background:var(--paper-2);color:var(--ink)}
.btn-ghost:hover{background:#dfd0b7}
.btn-green{background:var(--green);color:var(--white)}
.btn-green:hover{background:var(--green-2)}
.actions small{color:var(--muted);font-size:13px}
.review{margin-top:18px;padding:18px 20px;border-radius:16px;background:rgba(255,250,240,.68);border:1px solid var(--line);display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.review p{margin:0 auto 0 0;color:var(--muted);font-size:14px}
.nav-row{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:28px;color:var(--muted);font-size:13px}
.nav-btn{border:0;background:transparent;color:var(--green);padding:2px 0;cursor:pointer;font-weight:700}
.nav-btn:disabled{opacity:.3;cursor:not-allowed}
.finish{margin-top:8px;padding:56px 48px;border-radius:24px;background:var(--green);color:var(--white);text-align:center;box-shadow:0 34px 70px -38px rgba(23,59,52,.7)}
.finish-kicker{margin:0 0 12px;color:#f0c884;font-size:12px;font-weight:700;letter-spacing:.16em}
.finish h2{margin:0;font-family:Georgia,"Noto Serif SC",serif;font-size:clamp(32px,4vw,48px);font-weight:600}
.finish p{margin:16px auto 0;max-width:540px;color:#d9e2d8;line-height:1.8}
.finish .btn{margin-top:26px;background:#f3d28e;color:var(--green-2)}
.finish .btn:hover{background:#ffdf9c}
.footer{display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap;margin-top:34px;padding-top:20px;border-top:1px solid var(--line);color:var(--muted);font-size:12px;line-height:1.7}
[hidden]{display:none !important}
@media (max-width:700px){
  .page{width:min(100% - 28px,620px);padding-top:22px}
  .masthead-note{display:none}
  .intro{grid-template-columns:1fr;padding:38px 0 30px;gap:22px}
  .deck-stat{display:flex;align-items:center;gap:12px;min-width:0;width:max-content;padding:13px 18px}
  .deck-stat strong{font-size:28px}
  .deck-stat span{margin:0}
  .card-shell,.card-inner{min-height:440px}
  .card-inner{padding:28px 25px 32px 36px}
  .question{margin-top:34px}
  .actions{align-items:flex-start;flex-direction:column;padding-top:18px}
  .btn{padding:13px 21px}
  .review{padding:15px}
  .review p{flex-basis:100%}
  .finish{padding:42px 23px}
}
@media (prefers-reduced-motion:reduce){*{transition:none !important;scroll-behavior:auto !important}}
`

function deckScript() {
  return `
(() => {
  const dataEl = document.getElementById('deck-data')
  const deck = JSON.parse(dataEl.textContent)
  const el = id => document.getElementById(id)
  const status = new Map()
  let index = 0
  let revealed = false
  let finished = false
  const pad = n => String(n).padStart(2, '0')
  function setAnswer() {
    el('answer').hidden = !revealed
    el('flip').textContent = revealed ? '收起答案' : '显示答案'
    el('tag').textContent = revealed ? '对照答案，诚实自评' : '先想一想，再翻面'
    el('card').classList.toggle('is-revealed', revealed)
    el('review').hidden = !revealed || finished
  }
  function updateProgress() {
    const rated = [...status.values()].length
    el('progress-label').textContent = rated ? '已自评 ' + rated + ' / ' + deck.cards.length : '尚未开始自评'
    el('bar').style.width = Math.round(rated / deck.cards.length * 100) + '%'
  }
  function render() {
    if (finished) return
    const card = deck.cards[index]
    el('question').innerHTML = card.q
    el('back').innerHTML = card.a
    el('num').textContent = pad(index + 1)
    el('position').textContent = '第 ' + (index + 1) + ' / ' + deck.cards.length + ' 张'
    el('prev').disabled = index === 0
    el('next').disabled = index === deck.cards.length - 1
    const marked = status.get(index)
    el('tag').textContent = marked === 'known' ? '本轮已标记：已掌握' : marked === 'again' ? '本轮已标记：还需复习' : '先想一想，再翻面'
    setAnswer()
    updateProgress()
  }
  function flip() {
    if (finished) return
    revealed = !revealed
    setAnswer()
  }
  function go(step) {
    if (finished) return
    const next = index + step
    if (next < 0 || next >= deck.cards.length) return
    index = next
    revealed = false
    render()
  }
  function rate(kind) {
    if (!revealed || finished) return
    status.set(index, kind)
    if (status.size === deck.cards.length) {
      finished = true
      el('stage').hidden = true
      el('finish').hidden = false
      const known = [...status.values()].filter(x => x === 'known').length
      el('finish-count').textContent = '共 ' + deck.cards.length + ' 张 · 已掌握 ' + known + ' 张 · 待巩固 ' + (deck.cards.length - known) + ' 张'
      return
    }
    let next = index + 1
    while (next < deck.cards.length && status.has(next)) next++
    if (next >= deck.cards.length) {
      const first = deck.cards.findIndex((_, i) => !status.has(i))
      next = first === -1 ? index : first
    }
    index = next
    revealed = false
    render()
  }
  function restart() {
    status.clear()
    index = 0
    revealed = false
    finished = false
    el('stage').hidden = false
    el('finish').hidden = true
    render()
  }
  el('flip').addEventListener('click', event => { event.stopPropagation(); flip() })
  el('card').addEventListener('click', flip)
  el('card').addEventListener('keydown', event => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); flip() } })
  el('prev').addEventListener('click', () => go(-1))
  el('next').addEventListener('click', () => go(1))
  el('again').addEventListener('click', () => rate('again'))
  el('known').addEventListener('click', () => rate('known'))
  el('restart').addEventListener('click', restart)
  document.addEventListener('keydown', event => {
    if (event.target.closest && event.target.closest('button')) return
    if (event.key === 'ArrowLeft') go(-1)
    else if (event.key === 'ArrowRight') go(1)
    else if ((event.key === ' ' || event.key === 'Enter') && !el('card').matches(':focus')) { event.preventDefault(); flip() }
    else if (event.key === '1') rate('again')
    else if (event.key === '2') rate('known')
  })
  render()
})()
`
}

export function renderDeckHtml({ title, cards }) {
  const safeTitle = cleanTitle(title)
  if (!Array.isArray(cards) || cards.length === 0) {
    throw new StudyCardsError('cards 至少需要一张卡片')
  }
  const payload = {
    title: safeTitle,
    cards: cards.map(({ front, back }) => ({
      q: inlineMarkdown(front),
      a: inlineMarkdown(back),
    })),
  }
  const data = JSON.stringify(payload).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e').replaceAll('&', '\\u0026')
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="dsh-studycards 1.0.0">
<title>${escapeHtml(safeTitle)} · StudyCards</title>
<style>${DECK_CSS}</style>
</head>
<body>
<div class="page">
  <header class="masthead">
    <div class="brand"><span class="brand-mark">墨</span><span>墨笺 StudyCards</span></div>
    <div class="masthead-note">离线自测 · 无需联网</div>
  </header>
  <section class="intro">
    <div>
      <p class="kicker">今日卡组</p>
      <h1>${escapeHtml(safeTitle)}</h1>
      <p class="lead">先回忆，再翻面。用一次诚实的自评，决定下一张卡要停在哪里。</p>
    </div>
    <div class="deck-stat"><strong>${cards.length}</strong><span>张卡片</span></div>
  </section>
  <main>
    <section id="stage">
      <div class="progress-row"><span id="progress-label">尚未开始自评</span><div class="track"><div class="fill" id="bar"></div></div></div>
      <article class="card-shell" id="card" tabindex="0" aria-label="复习卡片，点击翻面">
        <div class="card-inner">
          <div class="card-meta"><span class="card-index">CARD <span id="num">01</span></span><span id="tag">先想一想，再翻面</span></div>
          <h2 class="question" id="question"></h2>
          <div id="answer" hidden><div class="rule"></div><p class="answer-label">参考答案</p><div class="answer" id="back"></div></div>
          <div class="hint"><span class="hint-dot"></span><span>点击卡片或按空格翻面</span></div>
        </div>
      </article>
      <div class="actions"><button class="btn btn-primary" id="flip" type="button">显示答案</button><small>别急着翻面，先在心里说出答案。</small></div>
      <div class="review" id="review" hidden><p>这张卡掌握了多少？</p><button class="btn btn-ghost" id="again" type="button">还需复习</button><button class="btn btn-green" id="known" type="button">已经掌握</button></div>
      <div class="nav-row"><button class="nav-btn" id="prev" type="button">← 上一张</button><span id="position"></span><button class="nav-btn" id="next" type="button">下一张 →</button></div>
    </section>
    <section class="finish" id="finish" hidden>
      <p class="finish-kicker">本轮完成</p>
      <h2>把不会的，再留一会儿。</h2>
      <p id="finish-count"></p>
      <p>这一页不会上传你的学习记录。可以合上网页，也可以按当前记忆再复习一轮。</p>
      <button class="btn" id="restart" type="button">再来一轮</button>
    </section>
  </main>
  <footer class="footer"><span>由 DSH 插件 <strong>dsh-studycards</strong> 生成</span><span>单文件 · 无外部依赖 · 可直接分享</span></footer>
</div>
<script id="deck-data" type="application/json">${data}</script>
<script>${deckScript()}</script>
</body>
</html>
`
}

export function buildDeck({ title, notes }) {
  const clean = cleanTitle(title)
  const cards = parseMarkdown(notes)
  return { title: clean, cards, html: renderDeckHtml({ title: clean, cards }) }
}
