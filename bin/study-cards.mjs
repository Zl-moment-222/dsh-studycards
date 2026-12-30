#!/usr/bin/env node
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import { buildDeck, StudyCardsError } from '../core.mjs'

function usage() {
  return `墨笺 StudyCards

用法：
  node bin/study-cards.mjs <notes.md> --title <卡组标题> --out <deck.html>

示例：
  node bin/study-cards.mjs examples/dsh-notes.md --title "DSH 入门六问" --out demo/deck.html
`
}

async function main() {
  const argv = process.argv.slice(2)
  if (argv.includes('--help') || argv.includes('-h') || argv.length === 0) {
    console.log(usage())
    return 0
  }
  let notesPath = null
  let title = null
  let outputPath = null
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--title') title = argv[++i]
    else if (arg === '--out') outputPath = argv[++i]
    else if (!arg.startsWith('-') && !notesPath) notesPath = arg
    else throw new StudyCardsError(`无法识别的参数：${arg}`)
  }
  if (!notesPath || !title || !outputPath) {
    throw new StudyCardsError('缺少参数。请提供 <notes.md>、--title 和 --out；使用 --help 查看示例。')
  }
  const notes = await readFile(path.resolve(notesPath), 'utf8')
  const deck = buildDeck({ title, notes })
  const target = path.resolve(outputPath)
  await mkdir(path.dirname(target), { recursive: true })
  await writeFile(target, deck.html, 'utf8')
  console.log(`已生成：${target}`)
  console.log(`卡组：${deck.title}`)
  console.log(`卡片：${deck.cards.length} 张`)
  console.log(`首问：${deck.cards[0].front}`)
  return 0
}

main().then(code => { process.exitCode = code }).catch(error => {
  console.error(error instanceof StudyCardsError ? `StudyCards：${error.message}` : error.stack || error)
  process.exitCode = 1
})
