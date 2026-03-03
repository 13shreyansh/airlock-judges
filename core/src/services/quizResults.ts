import { promises as fs } from 'fs'
import path from 'path'
import { createHash } from 'node:crypto'

type QuizQuestion = {
  id: string
  prompt: string
  options: string[]
  answerIndex?: number
  explanation?: string
}

export type QuizResult = {
  id: number
  score: number
  total: number
  answered: number
  completedAt: string
  questions: QuizQuestion[]
  answers: Record<string, number | null>
  diffHash?: string
}

const RESULTS_DIR_NAME = 'quiz-results'
const RESULTS_FILE_NAME = 'results.json'
const lastKnownGoodByRepo = new Map<string, QuizResult[]>()
const writeChainByRepo = new Map<string, Promise<unknown>>()

function getResultsDir(repoPath: string) {
  return path.join(repoPath, RESULTS_DIR_NAME)
}

function getResultsFile(repoPath: string) {
  return path.join(getResultsDir(repoPath), RESULTS_FILE_NAME)
}

function getCachedResults(repoPath: string): QuizResult[] {
  const cached = lastKnownGoodByRepo.get(repoPath)
  return cached ? [...cached] : []
}

function setCachedResults(repoPath: string, results: QuizResult[]) {
  lastKnownGoodByRepo.set(repoPath, [...results])
}

function asErrnoCode(error: unknown): string | undefined {
  if (!error || typeof error !== 'object') return undefined
  const maybeCode = (error as NodeJS.ErrnoException).code
  return typeof maybeCode === 'string' ? maybeCode : undefined
}

async function writeResultsAtomic(repoPath: string, results: QuizResult[]) {
  const dir = getResultsDir(repoPath)
  const filePath = getResultsFile(repoPath)
  await fs.mkdir(dir, { recursive: true })

  const tempPath = path.join(
    dir,
    `${RESULTS_FILE_NAME}.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2)}.tmp`
  )
  const payload = JSON.stringify(results, null, 2)

  try {
    await fs.writeFile(tempPath, payload, 'utf-8')
    await fs.rename(tempPath, filePath)
  } finally {
    await fs.unlink(tempPath).catch(() => undefined)
  }
}

function enqueueWrite<T>(repoPath: string, task: () => Promise<T>): Promise<T> {
  const previous = writeChainByRepo.get(repoPath) ?? Promise.resolve()
  const next = previous.catch(() => undefined).then(task)
  writeChainByRepo.set(repoPath, next)

  return next.finally(() => {
    if (writeChainByRepo.get(repoPath) === next) {
      writeChainByRepo.delete(repoPath)
    }
  })
}

export async function readQuizResults(repoPath: string): Promise<QuizResult[]> {
  const filePath = getResultsFile(repoPath)
  try {
    const data = await fs.readFile(filePath, 'utf-8')
    try {
      const parsed = JSON.parse(data)
      const results = Array.isArray(parsed) ? (parsed as QuizResult[]) : []
      setCachedResults(repoPath, results)
      return results
    } catch (error) {
      console.warn('Invalid quiz results JSON. Falling back to cache:', error)
      return getCachedResults(repoPath)
    }
  } catch (error) {
    const code = asErrnoCode(error)
    if (code === 'ENOENT') {
      const cached = getCachedResults(repoPath)
      return cached.length > 0 ? cached : []
    }
    console.warn('Failed to read quiz results. Falling back to cache:', error)
    return getCachedResults(repoPath)
  }
}

export async function appendQuizResult(repoPath: string, result: QuizResult): Promise<QuizResult> {
  return enqueueWrite(repoPath, async () => {
    const existing = await readQuizResults(repoPath)
    const next = [result, ...existing]
    await writeResultsAtomic(repoPath, next)
    setCachedResults(repoPath, next)
    return result
  })
}

export function computeDiffHash(diff: string): string {
  return createHash('sha256').update(diff).digest('hex')
}
