// Gives every release into main a number, a tag and a page under Releases on GitHub.
// Copied from nomos (skills/git/assets/version). Do not change it here: change it there and update all repos.
//
//   node .github/version.mjs next               the number for this commit, as the output `version`
//   node .github/version.mjs release [number]   the tag and the release, after the app is live
//
// No commit is made. After a release `develop` is moved forward to `main`, so that it is not shown as one commit behind.
import { appendFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const TAG = /^v(20\d\d)\.(\d{1,2})\.(\d+)$/
const parts = (tag) => TAG.exec(tag)?.slice(1).map(Number)
const compare = (a, b) => { const x = parts(a), y = parts(b); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2] }

/** `tags`: [{ name, sha }]. The same commit keeps its number, so a second run changes nothing. */
export function nextVersion(tags, sha, now = new Date()) {
  const known = tags.filter((tag) => TAG.test(tag.name)).sort((a, b) => compare(a.name, b.name))
  const same = known.findLast((tag) => tag.sha === sha)
  if (same) return same.name.slice(1)
  const [year, month] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Sofia', year: 'numeric', month: 'numeric' })
    .formatToParts(now).filter((part) => part.type !== 'literal').map((part) => Number(part.value))
  const numbers = known.map((tag) => parts(tag.name)).filter(([y, m]) => y === year && m === month).map(([, , n]) => n)
  return `${year}.${month}.${Math.max(0, ...numbers) + 1}`
}

/** The version before this one, or nothing for the first. */
export const previousTag = (tags, version) =>
  tags.map((tag) => tag.name).filter((name) => TAG.test(name) && compare(name, `v${version}`) < 0).sort(compare).at(-1)

/** The pull requests in these commits, without the releases themselves (develop into main) and without calling anybody by @name. */
export function pullRequests(messages) {
  const found = new Map()
  for (const message of messages) {
    const [first, ...rest] = message.split(/\r?\n/)
    const merge = /^Merge pull request #(\d+) from [^/\s]+\/(\S+)/.exec(first)
    const squash = /^(.+) \(#(\d+)\)$/.exec(first)
    if (merge && !['develop', 'main'].includes(merge[2])) found.set(Number(merge[1]), rest.find((line) => line.trim())?.trim() || merge[2])
    else if (!merge && squash) found.set(Number(squash[2]), squash[1])
  }
  return [...found].map(([number, title]) => `- ${title.replaceAll('@', '@\u200b')} (#${number})`)
}

export function notes({ repo, version, before, messages }) {
  if (!before) return 'The first version with a number.'
  const list = pullRequests(messages)
  return [...(list.length ? list : ['No pull requests in this version.']), '',
    `[All changes](https://github.com/${repo}/compare/${before}...v${version})`].join('\n')
}

/** Only forward, never forced: when develop already has newer work, GitHub refuses and it stays as it is. */
export async function levelDevelop(call, sha) {
  try {
    await call('git/refs/heads/develop', { sha, force: false }, 'PATCH')
    return 'develop is level with main.'
  } catch (error) {
    return `develop stays as it is: ${error.message}`
  }
}

class Refused extends Error { constructor(status, text) { super(`GitHub answered ${status}: ${text.slice(0, 300)}`); this.status = status } }

function client({ GITHUB_API_URL = 'https://api.github.com', GITHUB_REPOSITORY, GITHUB_TOKEN }) {
  const call = async (path, body, method = body ? 'POST' : 'GET') => {
    const response = await fetch(`${GITHUB_API_URL}/repos/${GITHUB_REPOSITORY}/${path}`, {
      method,
      headers: { authorization: `Bearer ${GITHUB_TOKEN}`, accept: 'application/vnd.github+json', 'content-type': 'application/json' },
      ...(body && { body: JSON.stringify(body) }),
    })
    const text = await response.text()
    if (!response.ok) throw new Refused(response.status, text)
    return JSON.parse(text)
  }
  const all = async (path, pick) => {
    const found = []
    for (let page = 1; ; page++) {
      const part = pick(await call(`${path}${path.includes('?') ? '&' : '?'}per_page=100&page=${page}`))
      found.push(...part)
      if (part.length < 100) return found
    }
  }
  return {
    call,
    tags: () => all('tags', (list) => list.map((tag) => ({ name: tag.name, sha: tag.commit.sha }))),
    messages: (from, to) => all(`compare/${from}...${to}`, (answer) => answer.commits.map((item) => item.commit.message)),
  }
}

export async function run([command, given], env = process.env) {
  const { call, tags: readTags, messages } = client(env)
  const { GITHUB_REPOSITORY: repo, GITHUB_SHA: sha } = env
  const tags = await readTags()
  const version = given || nextVersion(tags, sha)
  const tag = `v${version}`
  if (!TAG.test(tag)) throw new Error(`Not a version: ${version}`)
  if (command === 'next') {
    if (env.GITHUB_OUTPUT) appendFileSync(env.GITHUB_OUTPUT, `version=${version}\n`)
    return version
  }
  if (command !== 'release') throw new Error('Use: next, or release [number]')

  const there = tags.find((item) => item.name === tag)
  if (there && there.sha !== sha) throw new Error(`${tag} already belongs to another commit. Run the whole workflow again.`)
  const before = previousTag(tags, version)
  const body = notes({ repo, version, before, messages: before ? await messages(before, sha) : [] })
  try {
    if (!there) await call('git/refs', { ref: `refs/tags/${tag}`, sha })
    await call('releases', { tag_name: tag, target_commitish: sha, name: version, body })
  } catch (error) {
    if (error.status === 422 && error.message.includes('already_exists')) { // made by an earlier run
      console.log(await levelDevelop(call, sha))
      return version
    }
    if ([403, 404].includes(error.status)) {
      throw new Error(`${error.message}\nThe app is live, only the number is missing. GitHub refuses it when the files in .github/workflows differ ` +
        'between main and the default branch. Make them the same, then: Actions > this run > Re-run failed jobs.')
    }
    throw error
  }
  console.log(await levelDevelop(call, sha))
  if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, `## ${version}\n\n${body}\n`)
  return version
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  run(process.argv.slice(2)).then(console.log, (error) => { console.error(error.message); process.exitCode = 1 })
}
