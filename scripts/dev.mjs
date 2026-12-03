import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const python = existsSync('.venv/bin/python') ? '.venv/bin/python' : '.venv/Scripts/python.exe'

const children = []
let stopping = false

function stop(code = 0) {
  if (stopping) return
  stopping = true
  for (const child of children) {
    if (!child.killed) child.kill()
  }
  process.exitCode = code
}

for (const [command, args] of [
  [python, ['backend/run.py']],
  [npm, ['run', 'dev:vite']],
]) {
  const child = spawn(command, args, { stdio: 'inherit' })
  children.push(child)
  child.on('error', (error) => {
    console.error(error)
    stop(1)
  })
  child.on('exit', (code, signal) => {
    if (!stopping) stop(code ?? (signal ? 1 : 0))
  })
}

process.on('SIGINT', () => stop())
process.on('SIGTERM', () => stop())
