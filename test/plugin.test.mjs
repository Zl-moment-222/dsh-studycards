import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { apply, createStudyCardsTool } from '../index.js'

test('apply registers a study_cards tool on the plugin context', () => {
  const registered = []
  apply({ tools: { register(def) { registered.push(def); return () => {} } }, workingDirectory: {} })
  assert.equal(registered.length, 1)
  assert.equal(registered[0].name, 'study_cards')
  assert.deepEqual(registered[0].parameters.required, ['title', 'notes', 'outputPath'])
})

test('study_cards executes inside the agent workspace and renders a result summary', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'studycards-plugin-'))
  try {
    const ctx = { workingDirectory: { get: () => dir } }
    const tool = createStudyCardsTool(ctx)
    const args = {
      title: '插件实测卡组',
      notes: '## 第一问\n第一答，含 `code`。\n\n## 第二问\n第二答。',
      outputPath: 'notes/deck.html',
    }
    const result = await tool.execute(args, { agent: { id: 'test-agent' } })
    assert.deepEqual(result, {
      title: '插件实测卡组',
      count: 2,
      outputPath: 'notes/deck.html',
      firstQuestion: '第一问',
    })
    const html = await readFile(path.join(dir, 'notes', 'deck.html'), 'utf8')
    assert.match(html, /插件实测卡组/)
    assert.match(html, /\\u003ccode\\u003ecode\\u003c\/code\\u003e/)
    const rendered = tool.output.render(args, result)
    assert.match(rendered[0].text, /2 张卡/)
    assert.match(tool.presentCall(args).title, /插件实测卡组/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('study_cards rejects unsafe output paths', async () => {
  const ctx = { workingDirectory: { get: () => path.resolve('.') } }
  const tool = createStudyCardsTool(ctx)
  await assert.rejects(
    tool.execute({ title: '卡组', notes: '## Q\nA', outputPath: '../escape.html' }, { agent: {} }),
    /不能跳出当前工作区/
  )
  await assert.rejects(
    tool.execute({ title: '卡组', notes: '## Q\nA', outputPath: 'deck.txt' }, { agent: {} }),
    /必须以 \.html 或 \.htm 结尾/
  )
  await assert.rejects(
    tool.execute({ title: '卡组', notes: '## Q\nA', outputPath: 'C:\\temp\\deck.html' }, { agent: {} }),
    /不能使用绝对路径/
  )
})
