import assert from 'node:assert/strict'
import test from 'node:test'
import { buildDeck, parseMarkdown, renderDeckHtml, StudyCardsError } from '../core.mjs'

test('parseMarkdown reads level-2 and level-3 headings as cards', () => {
  const cards = parseMarkdown('# 标题\n\n导语不算卡片。\n\n## 第一问\n第一答\n继续一行。\n\n### 第二问 ###\n第二答\n')
  assert.deepEqual(cards, [
    { front: '第一问', back: '第一答\n继续一行。' },
    { front: '第二问', back: '第二答' },
  ])
})

test('parseMarkdown supports CRLF and keeps headings inside code fences', () => {
  const source = '## 代码里的标题\r\n```markdown\r\n## 不是新卡片\r\n```\r\n真正的答案。\r\n\r\n## 下一题\r\n完成。\r\n'
  const cards = parseMarkdown(source)
  assert.equal(cards.length, 2)
  assert.match(cards[0].back, /## 不是新卡片/)
})

test('parseMarkdown reports actionable errors', () => {
  assert.throws(() => parseMarkdown('没有二级标题'), error => {
    assert.ok(error instanceof StudyCardsError)
    assert.match(error.message, /没有找到卡片/)
    return true
  })
  assert.throws(() => parseMarkdown('## 只有问题\n\n## 下一题\n有答案'), /缺少答案正文/)
  assert.throws(() => parseMarkdown('## 问题\n' + '答'.repeat(12001)), /答案过长/)
})

test('renderDeckHtml escapes card content and inline code', () => {
  const html = renderDeckHtml({
    title: '测试 <卡组>',
    cards: [{ front: '如何写 <tag>？', back: '使用 **加粗** 和 `code`，不要执行 </script><script>alert(1)</script>。' }],
  })
  assert.match(html, /测试 &lt;卡组&gt;/)
  assert.match(html, /如何写 \\u0026lt;tag\\u0026gt;？/)
  assert.match(html, /\\u003cstrong\\u003e加粗\\u003c\/strong\\u003e/)
  assert.match(html, /\\u003ccode\\u003ecode\\u003c\/code\\u003e/)
  assert.doesNotMatch(html, /<\/script><script>alert\(1\)/)
  assert.match(html, /\\u0026lt;\/script\\u0026gt;/)
  assert.match(html, /StudyCards/)
})

test('buildDeck rejects empty titles and keeps a bounded card set', () => {
  assert.throws(() => buildDeck({ title: '   ', notes: '## Q\nA' }), /title 必须是非空字符串/)
  const cards = Array.from({ length: 101 }, (_, i) => `## Q${i}\nA${i}`).join('\n')
  assert.throws(() => parseMarkdown('## first\nok\n' + cards), /一次最多生成 100 张卡片/)
})
