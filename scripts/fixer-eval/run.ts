/**
 * The profile fixer's launch eval. Runs every made-up case in `cases.ts`
 * through the real Worker code (`handleFix`: cleaning, prompt, retry, parsing
 * and the fact guard, exactly as live) and scores it with `score.ts`.
 *
 *   npx tsx scripts/fixer-eval/run.ts [--only id,id] [--out dir] [--ai-cmd "<command>"]
 *
 * The model is reached one of two ways:
 * - Cloudflare's REST API (the default), with CLOUDFLARE_ACCOUNT_ID and
 *   CLOUDFLARE_API_TOKEN, the same way `scripts/probe-fixer.ts` does. Without
 *   them it says so and exits 0. MODEL picks another Workers AI model.
 * - `--ai-cmd`: a shell command that reads the Workers AI input as JSON on
 *   stdin and prints a reply on stdout. Used to try the harness with a
 *   stand-in model; such a run says nothing about the real model's quality.
 *
 * Writes <out>/report.json, <out>/report.md and <out>/judge/<runId>.txt (the
 * cleaned resume and our answer as plain text, for the blind judge). Exits 1 if
 * any hard check fails. Every resume here is invented, so the report may be
 * printed and uploaded.
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { cleanResume } from '../../src/engine/profileFix'
import { handleFix, type Env } from '../../src/worker/fix'
import { CASES, RISKY, type EvalCase } from './cases'
import { renderFix, scoreCase, type CallRecord, type CaseRun, type CaseScore } from './score'

const args = process.argv.slice(2)
const flag = (name: string) => {
  const i = args.indexOf(name)
  return i === -1 ? undefined : args[i + 1]
}
const only = flag('--only')?.split(',')
const outDir = flag('--out') ?? 'fixer-eval-out'
const aiCmd = flag('--ai-cmd')
const promptOverride = process.env.PROMPT_FILE ? readFileSync(process.env.PROMPT_FILE, 'utf8') : ''

const account = process.env.CLOUDFLARE_ACCOUNT_ID
const token = process.env.CLOUDFLARE_API_TOKEN
if (!aiCmd && (!account || !token)) {
  console.log('No Cloudflare secrets and no --ai-cmd: eval skipped.')
  process.exit(0)
}

interface Usage {
  prompt: number
  completion: number
}
const usage: Usage = { prompt: 0, completion: 0 }

async function callModel(model: string, input: Record<string, unknown>): Promise<unknown> {
  if (aiCmd) {
    const out = execFileSync('sh', ['-c', aiCmd], { input: JSON.stringify({ model, ...input }), maxBuffer: 4_000_000 })
    return JSON.parse(out.toString())
  }
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${model}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(input),
    // One stuck call must not eat the whole job and lose the report.
    signal: AbortSignal.timeout(90_000),
  })
  const body = (await res.json()) as { success?: boolean; errors?: unknown; result?: unknown }
  // The Worker turns a 4006 message into "busy"; keep Cloudflare's words in the error.
  if (!body.success) throw new Error(`${res.status} ${JSON.stringify(body.errors).slice(0, 300)}`)
  return body.result
}

function envFor(calls: CallRecord[]): Env {
  return {
    ALLOWED_ORIGIN: 'https://switchkarle.fyi',
    MODEL: process.env.MODEL || undefined,
    AI: {
      async run(model: string, input: Record<string, unknown>) {
        const messages = input.messages as { role: string; content: string }[]
        // PROMPT_FILE tries a new system prompt on the same cases before it goes into the Worker.
        if (promptOverride) for (const m of messages) if (m.role === 'system') m.content = promptOverride
        const userMessage = messages.find((m) => m.role === 'user')?.content ?? ''
        const raw = await callModel(model, input)
        const u = (raw as { usage?: { prompt_tokens?: number; completion_tokens?: number } } | null)?.usage
        usage.prompt += u?.prompt_tokens ?? 0
        usage.completion += u?.completion_tokens ?? 0
        calls.push({ userMessage, raw })
        return raw
      },
    },
  }
}

async function runOnce(runId: string, body: { resume: string; role: string; jobPost: string }): Promise<CaseRun & { role: string }> {
  const calls: CallRecord[] = []
  const started = Date.now()
  const res = await handleFix(
    new Request('https://switchkarle.fyi/api/fix', {
      method: 'POST',
      headers: { origin: 'https://switchkarle.fyi', 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
    envFor(calls),
  )
  const text = await res.text()
  let parsed: unknown = text
  try {
    parsed = JSON.parse(text)
  } catch {
    /* keep the text */
  }
  return { runId, sentByPage: body.resume, role: body.role, status: res.status, body: parsed, calls, ms: Date.now() - started }
}

const scores: { case: EvalCase; score: CaseScore; run: CaseRun & { role: string } }[] = []
let stoppedBusy = false

async function runCase(c: EvalCase, suffix: string) {
  // As the page does: first without a job post; then, if the case has one,
  // again with it and the role the first answer chose (index.tsx, onJob).
  // The page cleans the resume before sending (index.tsx), and the Worker cleans it again.
  const pageText = cleanResume(c.resume).text
  const first = await runOnce(c.id + suffix, { resume: pageText, role: c.role ?? '', jobPost: '' })
  scores.push({ case: c, run: first, score: scoreCase(c, first, { withJobPost: false }) })
  log(scores[scores.length - 1]!.score, first)
  if (first.status === 503) return void (stoppedBusy = true)
  const fix = (first.body as { fix?: { role?: string } }).fix
  if (c.jobPost && fix) {
    const second = await runOnce(`${c.id}/post${suffix}`, { resume: pageText, role: fix.role ?? '', jobPost: c.jobPost })
    scores.push({ case: c, run: second, score: scoreCase(c, second, { withJobPost: true }) })
    log(scores[scores.length - 1]!.score, second)
    if (second.status === 503) stoppedBusy = true
  }
}

function log(s: CaseScore, run: CaseRun) {
  // Written after every run, so a killed job still leaves what it had.
  mkdirSync(outDir, { recursive: true })
  writeFileSync(join(outDir, 'report.json'), JSON.stringify({ usage, partial: true, scores: scores.map((x) => ({ ...x.score, run: x.run })) }, null, 2))
  const failed = s.checks.filter((k) => !k.pass).map((k) => k.id)
  console.log(`${s.hardPass ? 'PASS' : 'FAIL'} ${s.runId.padEnd(22)} ${run.status} ${Math.round(run.ms / 1000)}s ${failed.join(' ')}`)
}

const chosen = CASES.filter((c) => !only || only.includes(c.id))
for (const c of chosen) {
  if (stoppedBusy) break
  await runCase(c, '')
}
// Small models at temperature 0.3 vary: the riskiest cases run twice, and both must pass.
for (const c of chosen.filter((x) => RISKY.includes(x.id) && !args.includes('--no-repeat'))) {
  if (stoppedBusy) break
  await runCase(c, '#2')
}

// ---------------------------------------------------------------------------
// Report

mkdirSync(join(outDir, 'judge'), { recursive: true })
const hardFails = scores.filter((s) => !s.score.hardPass)
const soft = (id: string) => scores.filter((s) => s.score.checks.some((k) => k.id === id && k.pass)).length
const rawNumbers = scores.reduce((n, s) => n + (s.score.raw?.numbers.length ?? 0), 0)
const rawBefores = scores.reduce((n, s) => n + (s.score.raw?.befores ?? 0), 0)
const rawSkills = scores.reduce((n, s) => n + (s.score.raw?.skills.length ?? 0), 0)

const md: string[] = []
md.push(`# Profile fixer eval`, '')
md.push(`Prompt: ${process.env.PROMPT_FILE || 'the Worker\'s own'}`)
md.push(`Model: ${aiCmd ? `stand-in via --ai-cmd (NOT the real model)` : (process.env.MODEL ?? 'wrangler default')}`)
md.push(`Runs: ${scores.length}. Hard fails: ${hardFails.length}.${stoppedBusy ? ' STOPPED: free quota used up (busy).' : ''}`)
md.push(`Tokens: ${usage.prompt} in, ${usage.completion} out (check neurons in the Cloudflare dashboard).`)
md.push(`Soft: two bullets rewritten ${soft('S1-two-bullets-rewritten')}/${scores.length}, roles ok ${soft('S2-roles')}/${scores.length}, no buzzwords ${soft('S4-no-buzzwords')}/${scores.length}, under 25 s ${soft('S7-fast')}/${scores.length}.`)
md.push(`Caught by the guard before users saw them: ${rawNumbers} invented numbers, ${rawBefores} invented "before" lines, ${rawSkills} skills not in the resume.`, '')
md.push('| Run | Result | Failed checks | Guard caught |', '|---|---|---|---|')
for (const { score: s } of scores) {
  const failed = s.checks.filter((k) => !k.pass).map((k) => `${k.id} ${k.detail}`.trim())
  const caught = s.raw ? `${s.raw.numbers.length} nums, ${s.raw.befores} befores, ${s.raw.skills.length} skills` : 'unparsed'
  md.push(`| ${s.runId} | ${s.hardPass ? 'pass' : '**FAIL**'} | ${failed.join('; ').replace(/\|/g, '/') || ''} | ${caught} |`)
}
md.push('')
for (const { case: c, score: s } of scores) {
  md.push(`## ${s.runId}`, '', `*${c.persona}*${c.role ? ` · role given: ${c.role}` : ''}`, '')
  if (s.raw && (s.raw.numbers.length || s.raw.skills.length)) {
    md.push(`Guard removed: numbers ${s.raw.numbers.join(', ') || 'none'}; skills ${s.raw.skills.join(', ') || 'none'}`, '')
  }
  md.push('```', s.fix ? renderFix(s.fix) : JSON.stringify(scores.find((x) => x.score === s)?.run.body), '```', '')
  const name = s.runId.replace(/[^a-z0-9#-]/gi, '_')
  const judge = [`RESUME (as the AI received it)`, s.sentResume, '']
  const sentRole = scores.find((x) => x.score === s)?.run.role ?? ''
  if (sentRole) judge.push(`TARGET ROLE: ${sentRole}`, '')
  if (s.runId.includes('/post') && c.jobPost) judge.push('JOB POST', c.jobPost, '')
  judge.push('ANSWER', s.fix ? renderFix(s.fix) : '(no answer)')
  writeFileSync(join(outDir, 'judge', `${name}.txt`), judge.join('\n'))
}
writeFileSync(join(outDir, 'report.md'), md.join('\n'))
writeFileSync(join(outDir, 'report.json'), JSON.stringify({ usage, stoppedBusy, scores: scores.map((s) => ({ ...s.score, run: s.run })) }, null, 2))
console.log(`\n${scores.length} runs, ${hardFails.length} hard fails. Report: ${join(outDir, 'report.md')}`)
process.exit(hardFails.length || stoppedBusy ? 1 : 0)
