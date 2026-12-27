#!/usr/bin/env node
// A guard for git. Two ways to use it, one or both:
//   1. Before every command Claude runs. In .claude/settings.json:
//      { "hooks": { "PreToolUse": [ { "matcher": "Bash|PowerShell", "hooks": [ { "type": "command",
//        "command": "node", "args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/guard.mjs"], "timeout": 10 } ] } ] } }
//   2. Before every commit, whoever makes it: a file .githooks/pre-commit with
//        #!/bin/sh
//        exec node .claude/hooks/guard.mjs --staged
//      and once per clone: git config core.hooksPath .githooks
// It is a seat belt, not a lock: a rule on GitHub is the lock (references/github-settings.md).
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { basename, resolve } from 'node:path'

const DIRECT_TO_MAIN = ['ideas', 'nomos', 'ops'] // notes and tools, where a push to main breaks nobody
const LIVE = ['main', 'master']
const SHARED = [...LIVE, 'develop']

const SECRETS = [
  ['a private key', /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----|AGE-SECRET-KEY-1[0-9A-Z]{20,}/],
  ['a Supabase secret key', /\bsb_secret_[\w-]{20,}|\bsbp_[a-f0-9]{40}\b/],
  ['a GitHub token', /\bgh[pousr]_[A-Za-z0-9]{36,}\b|\bgithub_pat_\w{60,}\b/],
  ['a cloud key', /\bAKIA[0-9A-Z]{16}\b|\bAIza[\w-]{35}\b/],
  ['an AI key', /\bsk-(?:ant-|proj-)?[\w-]{32,}/],
  ['a chat bot token', /\b\d{8,10}:AA[\w-]{33}\b|\bxox[abprs]-[\w-]{20,}/],
  ['a payment key', /\b[sr]k_live_\w{20,}/],
  ['a database address with a password', /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^\s:@/'"]+:(?!\[|<|\$|\*|postgres@|password@)[^\s@'"]+@(?!localhost|127\.)/i],
]
const SECRET_FILES = /(^|\/)(\.env(\.(?!example$|sample$|template$)[\w.-]+)?|id_(rsa|ed25519|ecdsa)|backup-key\.txt|.+\.(pem|p12|pfx|jks|keystore))$/

const git = (cwd, ...args) => {
  try { return execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 64e6, stdio: ['ignore', 'pipe', 'ignore'] }).trimEnd() } catch { return '' }
}

function isServiceRole(line) {
  for (const [, body] of line.matchAll(/\beyJ[\w-]+\.(eyJ[\w-]+)\.[\w-]+/g)) {
    try { if (JSON.parse(Buffer.from(body, 'base64url')).role === 'service_role') return true } catch { /* not a token */ }
  }
  return false
}

function secretsIn(cwd, stagedOnly) {
  const root = git(cwd, 'rev-parse', '--show-toplevel')
  if (!root) return []
  const found = []
  const look = (file, number, line) => {
    if (line.includes('guard:allow')) return
    const kind = SECRETS.find(([, pattern]) => pattern.test(line))?.[0] ?? (isServiceRole(line) && 'a service_role key')
    if (kind) found.push(`${file}:${number} looks like ${kind}`)
  }
  const base = stagedOnly ? ['--cached'] : git(root, 'rev-parse', '--verify', '-q', 'HEAD') ? ['HEAD'] : ['--cached']
  const names = git(root, '-c', 'core.quotepath=off', 'diff', ...base, '--name-only', '--diff-filter=ACMR').split('\n').filter(Boolean)
  const untracked = stagedOnly ? [] : git(root, '-c', 'core.quotepath=off', 'ls-files', '--others', '--exclude-standard').split('\n').filter(Boolean)
  for (const file of [...names, ...untracked]) if (SECRET_FILES.test(file)) found.push(`${file} should not be in git`)

  let file = '', number = 0
  for (const line of git(root, '-c', 'core.quotepath=off', 'diff', ...base, '--unified=0', '--no-color', '--no-ext-diff').split('\n')) {
    if (line.startsWith('+++ ')) file = line.slice(6)
    else if (line.startsWith('@@')) number = Number(line.match(/\+(\d+)/)[1])
    else if (line.startsWith('+')) look(file, number++, line)
  }
  for (const name of untracked.slice(0, 300)) {
    const path = resolve(root, name)
    if (!existsSync(path) || statSync(path).size > 1e6) continue
    readFileSync(path, 'utf8').split('\n').forEach((line, i) => look(name, i + 1, line))
  }
  return found
}

// Splits a command line into separate commands, and each into words. Knows quotes, not every trick of the shell.
function commands(text) {
  text = text.replace(/<<-?\s*(['"]?)(\w+)\1([^\n]*)\n[\s\S]*?\n[ \t]*\2(?=\s|$)/g, '$3') // the text of a commit message is no command
  const list = [[]]
  let word = null, quote = ''
  const end = () => { if (word !== null) list.at(-1).push(word); word = null }
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quote) {
      if (c === quote) quote = ''
      else word += c === '\\' && quote === '"' ? text[++i] ?? '' : c
    } else if (c === '"' || c === "'") { quote = c; word ??= '' }
    else if (c === '\\') { if (text[i + 1] === '\n') i++; else word = (word ?? '') + (text[++i] ?? '') }
    else if (';&|\n(){}'.includes(c)) { end(); list.push([]) }
    else if (/\s/.test(c)) end()
    else word = (word ?? '') + c
  }
  end()
  return list.filter(words => words.length)
}

function check(command, cwd) {
  const result = { deny: [], ask: [] }
  for (let words of commands(command)) {
    while (/^(\w+=.*|sudo|command|env|time|exec|nohup)$/.test(words[0] ?? '')) words = words.slice(1)
    if (words[0] === 'cd' && words[1]) { cwd = resolve(cwd, words[1]); continue }
    const line = words.join(' ')
    if (/^gh (pr merge|repo (delete|edit|archive)|release delete|secret (set|delete))\b/.test(line)) result.ask.push(`"${words.slice(0, 3).join(' ')}" changes something for everybody.`)
    if (/\bsupabase\b.* (db (push|reset)\b.*--(remote|linked)|projects delete)/.test(line)) result.ask.push('This changes the live database.')
    if (basename(words[0] ?? '').replace(/\.exe$/, '') !== 'git') continue

    let dir = cwd, at = 1
    while (words[at]?.startsWith('-')) {
      if (words[at] === '-C') dir = resolve(dir, words[at + 1] ?? '.')
      at += ['-C', '-c', '--git-dir', '--work-tree'].includes(words[at]) ? 2 : 1
    }
    const [action, ...rest] = words.slice(at)
    const short = letter => rest.some(word => new RegExp(`^-[a-zA-Z]*${letter}`).test(word))
    const has = (...names) => rest.some(word => names.includes(word.split('=')[0]))
    const branch = git(dir, 'rev-parse', '--abbrev-ref', 'HEAD')
    const repo = basename(git(dir, 'remote', 'get-url', 'origin') || git(dir, 'rev-parse', '--show-toplevel')).replace(/\.git$/, '')
    const direct = DIRECT_TO_MAIN.includes(repo)

    if (has('--no-verify') || (action === 'commit' && short('n'))) result.deny.push('--no-verify skips the checks. Fix what they say instead.')
    if (action === 'push') {
      const refs = rest.filter(word => !word.startsWith('-')).slice(1)
      if (has('--force', '--force-with-lease', '--mirror') || short('f') || refs.some(ref => ref.startsWith('+'))) result.deny.push('A forced push can delete work of others. Merge or revert instead.')
      if (has('--delete') || short('d') || refs.some(ref => ref.startsWith(':'))) result.ask.push('This deletes a branch on GitHub.')
      const targets = has('--all') ? LIVE : refs.length ? refs.map(ref => ref.split(':').at(-1).replace(/^refs\/heads\//, '')).map(ref => ref === 'HEAD' ? branch : ref) : [branch]
      if (!direct && targets.some(target => LIVE.includes(target))) result.ask.push(`A push to ${targets.find(t => LIVE.includes(t))} goes live. That is the user's step.`)
    }
    if (action === 'commit') {
      if (!direct && SHARED.includes(branch)) result.ask.push(`You are on ${branch}. Normally: git switch -c feature/<name>.`)
      for (const problem of secretsIn(dir, false)) result.deny.push(problem)
    }
    if (action === 'merge' && LIVE.includes(branch) && !direct) result.ask.push(`A merge into ${branch} is a release. That is the user's step.`)
    if ((action === 'reset' && has('--hard')) || (action === 'clean' && short('f')) || (action === 'branch' && short('D')) || (action === 'stash' && /^(drop|clear)$/.test(rest[0])) ||
      (['checkout', 'restore'].includes(action) && rest.includes('.'))) result.ask.push(`"git ${[action, ...rest].join(' ')}" throws away work that is not saved anywhere else.`)
  }
  return result
}

if (process.argv.includes('--staged')) {
  const problems = secretsIn(process.cwd(), true)
  if (problems.length) {
    console.error(`Not committed.\n  ${problems.join('\n  ')}\nMove it out of the repo. A false alarm? Put "guard:allow" in a comment on that line.`)
    process.exit(1)
  }
} else {
  const input = JSON.parse(readFileSync(0, 'utf8'))
  const { deny, ask } = check(input.tool_input?.command ?? '', input.cwd ?? process.cwd())
  if (deny.length || ask.length) {
    console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: deny.length ? 'deny' : 'ask', permissionDecisionReason: [...new Set(deny.length ? deny : ask)].join(' ') } }))
  }
}
