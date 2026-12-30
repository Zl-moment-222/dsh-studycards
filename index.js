import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import { buildDeck, StudyCardsError } from './core.mjs'

export const name = 'study-cards'
export const inject = ['tools', 'workingDirectory']

function safeOutputPath(outputPath, base) {
  if (typeof outputPath !== 'string' || outputPath.trim() === '') {
    throw new StudyCardsError('outputPath 必须是非空的相对路径')
  }
  const clean = outputPath.trim()
  if (path.isAbsolute(clean)) {
    throw new StudyCardsError('outputPath 必须是当前工作区内的相对路径，不能使用绝对路径')
  }
  if (!clean.toLowerCase().endsWith('.html') && !clean.toLowerCase().endsWith('.htm')) {
    throw new StudyCardsError('outputPath 必须以 .html 或 .htm 结尾')
  }
  const root = path.resolve(base)
  const target = path.resolve(root, clean)
  if (target !== root && !target.startsWith(root + path.sep)) {
    throw new StudyCardsError('outputPath 不能跳出当前工作区')
  }
  if (target === root) {
    throw new StudyCardsError('outputPath 必须是文件路径')
  }
  return { root, target, relative: path.relative(root, target).split(path.sep).join('/') }
}

export function createStudyCardsTool(ctx) {
  return {
    name: 'study_cards',
    host: 'independent',
    description: '把结构化 Markdown 问答笔记生成一页可离线自测的抽认卡 HTML。每张卡用 “## 问题” 开头，标题后的正文为答案；适合把已有复习笔记整理成可翻面、自评的卡组。',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        title: { type: 'string', description: '卡组标题，1–80 个字符。' },
        notes: { type: 'string', description: 'Markdown 笔记。用二级或三级标题写问题，标题后的正文写答案；最多 100 张卡。' },
        outputPath: { type: 'string', description: '相对当前工作区的输出文件路径，例如 study-cards/deck.html；必须以 .html 或 .htm 结尾。' },
      },
      required: ['title', 'notes', 'outputPath'],
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          title: { type: 'string' },
          count: { type: 'integer' },
          outputPath: { type: 'string' },
          firstQuestion: { type: 'string' },
        },
        required: ['title', 'count', 'outputPath', 'firstQuestion'],
      },
      render(args, value) {
        return [{
          type: 'text',
          text: `已生成《${value.title}》：${value.count} 张卡，保存至 ${value.outputPath}。首问：${value.firstQuestion}`,
        }]
      },
    },
    async execute(args, exec) {
      if (!args || typeof args !== 'object' || Array.isArray(args)) {
        throw new StudyCardsError('study_cards 需要一个对象参数')
      }
      const deck = buildDeck({ title: args.title, notes: args.notes })
      const base = exec?.agent && ctx.workingDirectory?.get
        ? ctx.workingDirectory.get(exec.agent)
        : process.cwd()
      const output = safeOutputPath(args.outputPath, base)
      await mkdir(path.dirname(output.target), { recursive: true })
      await writeFile(output.target, deck.html, 'utf8')
      return {
        title: deck.title,
        count: deck.cards.length,
        outputPath: output.relative,
        firstQuestion: deck.cards[0].front,
      }
    },
    presentCall(args) {
      return {
        card: 'generic',
        title: `生成复习卡：${typeof args?.title === 'string' ? args.title : 'StudyCards'}`,
        kind: 'other',
        rawInput: { title: args?.title, outputPath: args?.outputPath, notesChars: typeof args?.notes === 'string' ? args.notes.length : 0 },
      }
    },
    isConcurrencySafe(args) {
      return typeof args?.outputPath === 'string'
    },
  }
}

export function apply(ctx) {
  ctx.tools.register(createStudyCardsTool(ctx))
}
