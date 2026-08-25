import { readdir } from 'node:fs/promises'
import { extname } from 'node:path'
import { spawnSync } from 'node:child_process'

const sourceRoot = new URL('../src/', import.meta.url)

async function collectFiles(directoryUrl) {
  const entries = await readdir(directoryUrl, { withFileTypes: true })
  const files = []

  for (const entry of entries) {
    const fileUrl = new URL(entry.name + (entry.isDirectory() ? '/' : ''), directoryUrl)
    if (entry.isDirectory()) files.push(...await collectFiles(fileUrl))
    else files.push(fileUrl)
  }

  return files
}

const sourceFiles = await collectFiles(sourceRoot)
const javascriptFiles = sourceFiles.filter((file) => extname(file.pathname) === '.js')
let failed = false

for (const fileUrl of javascriptFiles) {
  const syntaxCheck = spawnSync(process.execPath, ['--check', fileUrl.pathname], { encoding: 'utf8' })
  if (syntaxCheck.status !== 0) {
    failed = true
    console.error(syntaxCheck.stderr.trim())
  }
}

if (failed) process.exit(1)
console.log(`Checked ${javascriptFiles.length} JavaScript files successfully.`)
