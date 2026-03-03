import { useState } from 'react'
import AirlockMark from '../branding/AirlockMark'
import type { CommitMessageSettings } from '../../utils/settings'
import { Accordion } from './Accordion'
import './Sidebar.css'

export type SidebarFile = {
  key: string
  path: string
  additions: number
  deletions: number
}

export type FileStatus = 'staged' | 'unstaged'

type SidebarProps = {
  stagedFiles: SidebarFile[]
  unstagedFiles: SidebarFile[]
  selectedFile: { path: string; status: FileStatus } | null
  repoPath: string | null
  hasQuizResult: boolean
  quizStatus: 'ready' | 'missing' | 'stale'
  strictMode: boolean
  hasHumanApproval: boolean
  humanApprovalRequired: boolean
  recommendedNextAction: string
  onToggleStrictMode: () => void
  onToggleHumanApproval: () => void
  strictModeNotice: string | null
  commitMessageSettings: CommitMessageSettings
  onSelectFile: (selection: { path: string; status: FileStatus }) => void
  onStageFile: (filePath: string) => void
  onUnstageFile: (filePath: string) => void
  onCommit: (message: string) => Promise<void>
  onPush: () => Promise<void>
  onStash: () => Promise<void>
}

export function Sidebar({
  stagedFiles,
  unstagedFiles,
  selectedFile,
  repoPath,
  hasQuizResult,
  quizStatus,
  strictMode,
  hasHumanApproval,
  humanApprovalRequired,
  recommendedNextAction,
  onToggleStrictMode,
  onToggleHumanApproval,
  strictModeNotice,
  commitMessageSettings,
  onSelectFile,
  onStageFile,
  onUnstageFile,
  onCommit,
  onPush,
  onStash,
}: SidebarProps) {
  const totalFiles = stagedFiles.length + unstagedFiles.length
  const [commitOpen, setCommitOpen] = useState(false)
  const [commitMessage, setCommitMessage] = useState('')
  const [commitLoading, setCommitLoading] = useState(false)
  const [commitError, setCommitError] = useState<string | null>(null)
  const [pushLoading, setPushLoading] = useState(false)
  const [pushError, setPushError] = useState<string | null>(null)
  const [autoGenerateLoading, setAutoGenerateLoading] = useState(false)
  const [stashLoading, setStashLoading] = useState(false)
  const [stashError, setStashError] = useState<string | null>(null)
  const [stashConfirmOpen, setStashConfirmOpen] = useState(false)
  const canCommit = Boolean(repoPath) && stagedFiles.length > 0
  const canCommitStrict = canCommit && (!strictMode || (hasQuizResult && hasHumanApproval))
  const canPush = Boolean(repoPath) && (!strictMode || (hasQuizResult && hasHumanApproval))
  const hasChanges = totalFiles > 0
  const quizStatusLabel =
    quizStatus === 'ready' ? 'Ready' : quizStatus === 'stale' ? 'Stale' : 'Missing'
  const strictBlockReason = !hasQuizResult
    ? 'Complete a quiz for the current change set.'
    : !hasHumanApproval
      ? 'Grant clearance for the current change set.'
      : null
  const commitDisabledReason = !repoPath
    ? 'Repository not selected.'
    : stagedFiles.length === 0
      ? 'Stage changes before committing.'
      : strictMode
        ? strictBlockReason || 'Launch Control checks are required before committing.'
        : 'Commit staged changes'
  const pushDisabledReason = !repoPath
    ? 'Repository not selected.'
    : strictMode
      ? strictBlockReason || 'Launch Control checks are required before pushing.'
      : 'Push to remote'

  const handleCommit = async () => {
    const message = commitMessage.trim()
    if (!message) {
      setCommitError('Commit message is required.')
      return
    }
    setCommitLoading(true)
    setCommitError(null)
    try {
      await onCommit(message)
      setCommitMessage('')
      setCommitOpen(false)
    } catch (error) {
      setCommitError(error instanceof Error ? error.message : 'Failed to commit.')
    } finally {
      setCommitLoading(false)
    }
  }

  const handlePush = async () => {
    setPushLoading(true)
    setPushError(null)
    try {
      await onPush()
    } catch (error) {
      setPushError(error instanceof Error ? error.message : 'Failed to push.')
    } finally {
      setPushLoading(false)
    }
  }

  const handleAutoGenerate = async () => {
    if (!hasChanges) return
    setAutoGenerateLoading(true)
    setCommitError(null)
    try {
      const response = await fetch('http://localhost:3001/ai/commit-message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          commitConfig: {
            followPreviousStyle: commitMessageSettings.followPreviousStyle,
            style: commitMessageSettings.style,
            includeBody: commitMessageSettings.includeBody,
            customRules: commitMessageSettings.customRules,
          },
        }),
      })
      if (!response.ok) {
        const data = (await response.json()) as { error?: string }
        throw new Error(data.error || `Failed to generate commit message (${response.status})`)
      }
      const data = (await response.json()) as { subject?: string; body?: string | null }
      if (typeof data.subject === 'string') {
        const fullMessage = data.body
          ? `${data.subject}\n\n${data.body}`
          : data.subject
        setCommitMessage(fullMessage)
      } else {
        throw new Error('Invalid response from server')
      }
    } catch (error) {
      setCommitError(error instanceof Error ? error.message : 'Failed to generate commit message.')
    } finally {
      setAutoGenerateLoading(false)
    }
  }

  const handleStash = async () => {
    setStashLoading(true)
    setStashError(null)
    try {
      await onStash()
      setStashConfirmOpen(false)
    } catch (error) {
      setStashError(error instanceof Error ? error.message : 'Failed to stash.')
    } finally {
      setStashLoading(false)
    }
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-brand" aria-label="Airlock">
          <AirlockMark className="sidebar-brand-icon" />
          <div className="sidebar-brand-text">
            <span className="sidebar-brand-kicker">Repository Bay</span>
            <div className="sidebar-title">Airlock</div>
            <p>The last checkpoint before AI code ships.</p>
          </div>
        </div>
      </div>
      {repoPath ? (
        <div className="sidebar-cwd">
          <span className="sidebar-cwd-label">Live Repository</span>
          <code>{repoPath}</code>
        </div>
      ) : null}
      <div className="sidebar-content">
        <div className="sidebar-bay-title">Repository Bay</div>
        {totalFiles === 0 ? (
          <div className="sidebar-empty">No updates detected.</div>
        ) : (
          <>
            <Accordion title="Staged Updates" count={stagedFiles.length} defaultOpen={true}>
              {stagedFiles.length === 0 ? (
                <div className="sidebar-empty-section">No staged updates</div>
              ) : (
                stagedFiles.map((file) => (
                  <div
                    key={file.key}
                    className={`file-card ${
                      selectedFile?.path === file.path && selectedFile.status === 'staged'
                        ? 'is-active'
                        : ''
                    }`}
                  >
                    <button
                      type="button"
                      className="file-card-main"
                      onClick={() => onSelectFile({ path: file.path, status: 'staged' })}
                    >
                      <div className="file-row">
                        <div className="file-name">{file.path}</div>
                        <div className="file-stats">
                          <span className="file-add">+{file.additions}</span>
                          <span className="file-del">-{file.deletions}</span>
                        </div>
                      </div>
                    </button>
                    <div className="file-actions">
                      <button
                        type="button"
                        className="file-action"
                        onClick={(event) => {
                          event.stopPropagation()
                          onUnstageFile(file.path)
                        }}
                        aria-label="Unstage file"
                        title="Unstage file"
                      >
                        −
                      </button>
                    </div>
                  </div>
                ))
              )}
            </Accordion>

            <Accordion title="Unstaged Updates" count={unstagedFiles.length} defaultOpen={true}>
              {unstagedFiles.length === 0 ? (
                <div className="sidebar-empty-section">No unstaged updates</div>
              ) : (
                unstagedFiles.map((file) => (
                  <div
                    key={file.key}
                    className={`file-card ${
                      selectedFile?.path === file.path && selectedFile.status === 'unstaged'
                        ? 'is-active'
                        : ''
                    }`}
                  >
                    <button
                      type="button"
                      className="file-card-main"
                      onClick={() => onSelectFile({ path: file.path, status: 'unstaged' })}
                    >
                      <div className="file-row">
                        <div className="file-name">{file.path}</div>
                        <div className="file-stats">
                          <span className="file-add">+{file.additions}</span>
                          <span className="file-del">-{file.deletions}</span>
                        </div>
                      </div>
                    </button>
                    <div className="file-actions">
                      <button
                        type="button"
                        className="file-action"
                        onClick={(event) => {
                          event.stopPropagation()
                          onStageFile(file.path)
                        }}
                        aria-label="Stage file"
                        title="Stage file"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))
              )}
            </Accordion>
          </>
        )}
      </div>
      <div className="sidebar-actions">
        <div className="sidebar-separator" />
        <button
          type="button"
          className="sidebar-strict-mode"
          aria-pressed={strictMode}
          onClick={onToggleStrictMode}
          title={
            strictMode
              ? 'Launch Control is on. Commit and push require quiz readiness and clearance.'
              : 'Launch Control is off. Click to require a final flight check before shipping.'
          }
          aria-label="Launch control"
        >
          <span>LAUNCH CONTROL</span>
          <span className="strict-toggle" aria-hidden="true">
            <span className="strict-toggle-track">
              <span className="strict-toggle-thumb" />
            </span>
            <span className="strict-toggle-label">{strictMode ? 'ON' : 'OFF'}</span>
          </span>
        </button>
        <section className="sidebar-governance" aria-label="Flight check">
          <div className="sidebar-governance-title">Flight Check</div>
          <div className="sidebar-governance-grid">
            <div className={strictMode ? 'metric-ready' : 'metric-idle'}>
              <span>Launch Control</span>
              <strong>{strictMode ? 'ON' : 'OFF'}</strong>
            </div>
            <div
              className={
                quizStatus === 'ready'
                  ? 'metric-ready'
                  : quizStatus === 'stale'
                    ? 'metric-stale'
                    : 'metric-warning'
              }
            >
              <span>Quiz Status</span>
              <strong>{quizStatusLabel}</strong>
            </div>
            <div className={humanApprovalRequired ? 'metric-warning' : 'metric-idle'}>
              <span>Clearance Required</span>
              <strong>{humanApprovalRequired ? 'Yes' : 'No'}</strong>
            </div>
            <div className={hasHumanApproval ? 'metric-ready' : 'metric-warning'}>
              <span>Clearance Given</span>
              <strong>{hasHumanApproval ? 'Yes' : 'No'}</strong>
            </div>
          </div>
          <div className="sidebar-governance-next">
            <span>Next move</span>
            <p>{recommendedNextAction}</p>
          </div>
          <button
            type="button"
            className="sidebar-approval-btn"
            onClick={onToggleHumanApproval}
            disabled={!repoPath}
            title={
              hasHumanApproval
                ? 'Revoke clearance for the current change set.'
                : 'Clear this change set for launch.'
            }
          >
            {hasHumanApproval ? 'Revoke Clearance' : 'Clear for Launch'}
          </button>
        </section>
        {strictModeNotice ? (
          <div className="sidebar-strict-notice" role="status" aria-live="polite">
            {strictModeNotice}
          </div>
        ) : null}
        <div className="sidebar-action-row">
          <button
            type="button"
            className="sidebar-action-btn"
            onClick={() => {
              if (!canCommitStrict) return
              setCommitOpen(true)
              setCommitError(null)
            }}
            disabled={!canCommitStrict || commitLoading}
            title={
              canCommitStrict
                ? 'Commit staged changes'
                : commitDisabledReason
            }
          >
            Commit
          </button>
          <button
            type="button"
            className="sidebar-action-btn"
            onClick={() => void handlePush()}
            disabled={!canPush || pushLoading}
            title={
              canPush
                ? 'Push to remote'
                : pushDisabledReason
            }
          >
            Push
          </button>
          <button
            type="button"
            className="sidebar-action-btn"
            onClick={() => {
              if (!hasChanges) return
              setStashConfirmOpen(true)
              setStashError(null)
            }}
            disabled={!hasChanges || stashLoading}
          >
            Stash
          </button>
        </div>
        {pushError ? <div className="sidebar-action-error">{pushError}</div> : null}
        {stashError ? <div className="sidebar-action-error">{stashError}</div> : null}
        {commitOpen ? (
          <div className="sidebar-commit">
            <label className="sidebar-commit-label" htmlFor="sidebar-commit-message">
              Commit message
            </label>
            <textarea
              id="sidebar-commit-message"
              rows={3}
              value={commitMessage}
              onChange={(event) => setCommitMessage(event.target.value)}
              placeholder="Describe what changed"
              disabled={commitLoading}
            />
            {commitError ? <div className="sidebar-action-error">{commitError}</div> : null}
            <div className="sidebar-commit-actions">
              <button type="button" onClick={() => void handleCommit()} disabled={commitLoading}>
                {commitLoading ? 'Committing…' : 'Commit'}
              </button>
              <button
                type="button"
                onClick={() => void handleAutoGenerate()}
                disabled={autoGenerateLoading || !hasChanges}
              >
                {autoGenerateLoading ? 'Generating…' : 'Auto-generate'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCommitOpen(false)
                  setCommitError(null)
                }}
                disabled={commitLoading}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : null}
        {stashConfirmOpen ? (
          <div className="sidebar-commit">
            <div className="sidebar-stash-confirm">
              Are you sure you want to stash all changes? This will save your current changes and revert to a clean working directory.
            </div>
            <div className="sidebar-commit-actions">
              <button
                type="button"
                onClick={() => void handleStash()}
                disabled={stashLoading}
              >
                {stashLoading ? 'Stashing…' : 'Yes, Stash'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStashConfirmOpen(false)
                  setStashError(null)
                }}
                disabled={stashLoading}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </aside>
  )
}
