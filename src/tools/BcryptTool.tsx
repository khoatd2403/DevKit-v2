import { useState } from 'react'
import bcrypt from 'bcryptjs'
import CopyButton from '../components/CopyButton'

const ROUND_OPTIONS = [8, 10, 12, 14]
const HASH_RE = /^\$2[abxy]\$\d{2}\$[./A-Za-z0-9]{53}$/
// bcrypt only uses the first 72 bytes of the password (UTF-8); anything after is ignored.
const MAX_BYTES = 72

function byteLength(s: string) {
  return new TextEncoder().encode(s).length
}

export default function BcryptTool() {
  const [input, setInput] = useState('')
  const [hash, setHash] = useState('')
  const [elapsed, setElapsed] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [rounds, setRounds] = useState(10)

  const [verifyInput, setVerifyInput] = useState('')
  const [verifyHash, setVerifyHash] = useState('')
  const [verifyResult, setVerifyResult] = useState<boolean | null>(null)
  const [verifyError, setVerifyError] = useState('')
  const [verifying, setVerifying] = useState(false)

  const generate = async () => {
    if (!input) return
    setBusy(true)
    const start = performance.now()
    try {
      const salt = await bcrypt.genSalt(rounds)
      setHash(await bcrypt.hash(input, salt))
      setElapsed(Math.round(performance.now() - start))
    } finally {
      setBusy(false)
    }
  }

  const verify = async () => {
    setVerifyResult(null)
    setVerifyError('')
    if (!verifyInput || !verifyHash) return
    const h = verifyHash.trim()
    if (!HASH_RE.test(h)) {
      setVerifyError('Not a valid bcrypt hash. Expected 60 characters like $2b$10$ followed by a 22-char salt and 31-char hash.')
      return
    }
    setVerifying(true)
    try {
      setVerifyResult(await bcrypt.compare(verifyInput, h))
    } finally {
      setVerifying(false)
    }
  }

  const inputBytes = byteLength(input)

  return (
    <div className="space-y-4">
      {/* Hash */}
      <div className="tool-panel space-y-3">
        <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">Generate Hash</h3>
        <div>
          <label className="tool-label block mb-1">Password</label>
          <input type="password" className="tool-textarea h-auto py-2" placeholder="Enter password..." value={input} onChange={e => setInput(e.target.value)} />
          {inputBytes > MAX_BYTES && (
            <p className="tool-msg tool-msg--warning mt-2">
              This password is {inputBytes} bytes. bcrypt only uses the first {MAX_BYTES} bytes — the rest is ignored.
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <label className="tool-label">Cost (rounds):</label>
          <div className="tool-tabs">
            {ROUND_OPTIONS.map(r => (
              <button key={r} onClick={() => setRounds(r)} className={`tool-tab ${rounds === r ? 'active' : ''}`}>
                {r}
              </button>
            ))}
          </div>
        </div>
        <button onClick={generate} disabled={busy || !input} className="btn-primary">
          {busy ? 'Hashing…' : 'Generate Hash'}
        </button>
        {hash && (
          <>
            <div className="tool-result-row">
              <span className="font-mono text-xs break-all flex-1 text-gray-700 dark:text-gray-300">{hash}</span>
              <CopyButton text={hash} toast="Hash copied" />
            </div>
            {elapsed !== null && (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Took {elapsed} ms in this browser at cost {hash.slice(4, 6)}. Each +1 to the cost doubles the time.
              </p>
            )}
          </>
        )}
      </div>

      {/* Verify */}
      <div className="tool-panel space-y-3">
        <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">Verify Hash</h3>
        <div>
          <label className="tool-label block mb-1">Password</label>
          <input type="password" className="tool-textarea h-auto py-2" placeholder="Enter password to verify..." value={verifyInput} onChange={e => setVerifyInput(e.target.value)} />
        </div>
        <div>
          <label className="tool-label block mb-1">Hash</label>
          <input type="text" className="tool-textarea h-auto py-2 font-mono text-xs" placeholder="$2b$10$..." value={verifyHash} onChange={e => setVerifyHash(e.target.value)} />
        </div>
        <button onClick={verify} disabled={verifying} className="btn-primary">
          {verifying ? 'Checking…' : 'Verify'}
        </button>
        {verifyError && <p className="tool-msg tool-msg--error">{verifyError}</p>}
        {verifyResult !== null && (
          <p className={`tool-msg ${verifyResult ? 'tool-msg--success' : 'tool-msg--error'}`}>
            {verifyResult ? '✅ Password matches!' : '❌ Password does not match'}
          </p>
        )}
      </div>
    </div>
  )
}
