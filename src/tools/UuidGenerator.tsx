import { useState } from 'react'
import CopyButton from '../components/CopyButton'
import { RefreshCw, Copy, Check } from 'lucide-react'

// Both versions use the browser's CSPRNG; Math.random() is not suitable for IDs
// that must be unguessable.
function uuidv4() {
  return crypto.randomUUID()
}

// RFC 9562 UUIDv7: 48-bit Unix ms timestamp, version 7, variant 10, 74 random bits.
function uuidv7() {
  const b = crypto.getRandomValues(new Uint8Array(16))
  let ts = Date.now()
  for (let i = 5; i >= 0; i--) { b[i] = ts % 256; ts = Math.floor(ts / 256) }
  b[6] = (b[6]! & 0x0f) | 0x70
  b[8] = (b[8]! & 0x3f) | 0x80
  const h = Array.from(b, x => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

export default function UuidGenerator() {
  const [version, setVersion] = useState<'v4' | 'v7'>('v4')
  const [count, setCount] = useState(5)
  const [uuids, setUuids] = useState<string[]>([])
  const [copiedAll, setCopiedAll] = useState(false)

  const generate = () => {
    const fn = version === 'v4' ? uuidv4 : uuidv7
    setUuids(Array.from({ length: count }, fn))
  }

  const copyAll = async () => {
    await navigator.clipboard.writeText(uuids.join('\n'))
    setCopiedAll(true)
    setTimeout(() => setCopiedAll(false), 2000)
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4 flex-wrap">
        <div className="tool-tabs">
          {(['v4', 'v7'] as const).map(v => (
            <button key={v} onClick={() => setVersion(v)}
              className={`tool-tab ${version === v ? 'active' : ''}`}>
              UUID {v}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-600 dark:text-gray-400">Count:</label>
          <select value={count} onChange={e => setCount(+e.target.value)} className="text-sm bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded px-2 py-1 text-gray-700 dark:text-gray-300">
            {[1, 5, 10, 20, 50].map(n => <option key={n}>{n}</option>)}
          </select>
        </div>
        <button onClick={generate} className="btn-primary flex items-center gap-2">
          <RefreshCw size={14} /> Generate
        </button>
      </div>

      {uuids.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-gray-400">{uuids.length} UUIDs generated</span>
            <button onClick={copyAll} className="btn-ghost flex items-center gap-1 text-xs">
              {copiedAll ? <Check size={12} className="text-green-500" /> : <Copy size={12} />}
              {copiedAll ? 'Copied!' : 'Copy All'}
            </button>
          </div>
          <div className="space-y-1.5">
            {uuids.map((id, i) => (
              <div key={i} className="flex items-center gap-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2">
                <span className="font-mono text-sm text-gray-700 dark:text-gray-300 flex-1">{id}</span>
                <CopyButton text={id} toast="UUID copied" />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 text-xs text-gray-500 dark:text-gray-400 space-y-1">
        <p><strong className="text-gray-700 dark:text-gray-300">UUID v4:</strong> Random — 122 bits of randomness. Most common choice.</p>
        <p><strong className="text-gray-700 dark:text-gray-300">UUID v7:</strong> Time-ordered — Unix timestamp + random. Better for database indexing.</p>
      </div>
    </div>
  )
}
