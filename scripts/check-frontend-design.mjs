import { readdir, readFile } from 'node:fs/promises'
import { extname, join, relative } from 'node:path'
import process from 'node:process'

const root = process.cwd()
const sourceRoot = join(root, 'client', 'src')
const allowedExtensions = new Set(['.vue', '.scss', '.css'])
const violations = []

async function collectFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const nested = await Promise.all(entries.map((entry) => {
    const path = join(directory, entry.name)
    return entry.isDirectory() ? collectFiles(path) : [path]
  }))
  return nested.flat()
}

function isAllowed(lines, lineIndex) {
  return lines[Math.max(0, lineIndex - 1)]?.includes('design-check-allow:')
}

function report(file, line, rule, message) {
  violations.push({ file: relative(root, file), line, rule, message })
}

function durationInMilliseconds(value, unit) {
  const duration = Number(value)
  return unit === 's' ? duration * 1000 : duration
}

function checkSource(file, source) {
  const lines = source.split(/\r?\n/)

  lines.forEach((line, index) => {
    if (isAllowed(lines, index)) return
    const lineNumber = index + 1

    if (/\btransition-all\b|transition\s*:\s*all\b/.test(line)) {
      report(file, lineNumber, 'no-transition-all', '请只声明实际需要变化的属性。')
    }

    if (/animation(?:-iteration-count)?\s*:[^;]*\binfinite\b/.test(line)) {
      report(file, lineNumber, 'no-infinite-animation', '产品界面禁止无限循环动画。')
    }

    if (/(?:transform\s*:[^;]*)?scale(?:3d|X|Y)?\(\s*0(?:[,\s)]|$)|\bscale\s*:\s*0\b/.test(line)) {
      report(file, lineNumber, 'no-scale-zero', '入场缩放不得从 0 开始，请使用 .88–.95。')
    }

    if (/(?:transition|animation)(?:-timing-function)?\s*:[^;]*\bease-in(?!-out)\b/.test(line)) {
      report(file, lineNumber, 'no-ease-in', '界面反馈禁止使用 ease-in，请使用设计缓动令牌。')
    }

    if (/(?:transition|animation)(?:-duration)?\s*:/.test(line)) {
      for (const match of line.matchAll(/(\d*\.?\d+)(ms|s)\b/g)) {
        if (durationInMilliseconds(match[1], match[2]) > 300) {
          report(file, lineNumber, 'motion-duration', `动效时长 ${match[0]} 超过 300ms。`)
        }
      }
    }
  })
}

const files = (await collectFiles(sourceRoot)).filter((file) => allowedExtensions.has(extname(file)))
for (const file of files) {
  checkSource(file, await readFile(file, 'utf8'))
}

const globalStylesPath = join(sourceRoot, 'styles', 'global.scss')
const globalStyles = await readFile(globalStylesPath, 'utf8')
const requiredSnippets = [
  '--color-bg:',
  '--color-primary:',
  '--color-border:',
  '--shadow-card:',
  '--shadow-overlay:',
  '--ease-out:',
  '--ease-drawer:',
  '@media (prefers-reduced-motion: reduce)',
  '@media (hover: hover) and (pointer: fine)',
]

for (const snippet of requiredSnippets) {
  if (!globalStyles.includes(snippet)) {
    report(globalStylesPath, 1, 'required-design-foundation', `缺少强制设计基础：${snippet}`)
  }
}

if (violations.length) {
  console.error('\n前台设计规范检查失败：\n')
  for (const violation of violations) {
    console.error(`${violation.file}:${violation.line} [${violation.rule}] ${violation.message}`)
  }
  console.error(`\n共 ${violations.length} 个问题。规范见 docs/FRONTEND_DESIGN_SYSTEM.md\n`)
  process.exit(1)
}

console.log(`前台设计规范检查通过（已检查 ${files.length} 个样式与 Vue 文件）。`)
