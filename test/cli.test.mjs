import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import test from 'node:test'

const run = promisify(execFile)
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

test('CLI turns the example notes into a self-contained HTML deck', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'studycards-cli-'))
  try {
    const out = path.join(dir, 'nested', 'deck.html')
    const { stdout } = await run(process.execPath, [
      path.join(root, 'bin', 'study-cards.mjs'),
      path.join(root, 'examples', 'dsh-notes.md'),
      '--title',
      'DSH 入门六问',
      '--out',
      out,
    ])
    assert.match(stdout, /卡片：6 张/)
    assert.match(stdout, /首问：DSH 中的插件以什么形式交付？/)
    const html = await readFile(out, 'utf8')
    assert.match(html, /<title>DSH 入门六问 · StudyCards<\/title>/)
    assert.equal((html.match(/class="card-shell"/g) ?? []).length, 1)
    assert.match(html, /id="deck-data"/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('CLI exits non-zero with a clear message for invalid notes', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'studycards-invalid-'))
  try {
    const invalid = path.join(dir, 'notes.md')
    await writeFile(invalid, '这里没有问答标题。', 'utf8')
    await assert.rejects(
      run(process.execPath, [path.join(root, 'bin', 'study-cards.mjs'), invalid, '--title', '无效', '--out', path.join(dir, 'x.html')]),
      error => {
        assert.equal(error.code, 1)
        assert.match(error.stderr, /没有找到卡片/)
        return true
      }
    )
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
