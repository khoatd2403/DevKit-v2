import { useState } from 'react'
import { usePersistentState } from '../hooks/usePersistentState'
import CopyButton from '../components/CopyButton'
import FileDropTextarea from '../components/FileDropTextarea'
import { md5 } from 'js-md5'
import { useShareableState } from '../hooks/useShareableState'

// js-md5 hashes the UTF-8 bytes; the old hand-rolled version truncated
// non-ASCII characters to one byte and produced wrong digests.
async function sha(input: string, algo: string) {
  const buf = await crypto.subtle.digest(algo, new TextEncoder().encode(input))
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('')
}

export default function HashGenerator() {
  const [input, setInput] = usePersistentState('tool-hash-input', 'Hello, World!')
  useShareableState(input, setInput)
  const [hashes, setHashes] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)

  const generate = async () => {
    if (!input) return
    setLoading(true)
    const [sha1, sha256, sha512] = await Promise.all([
      sha(input, 'SHA-1'),
      sha(input, 'SHA-256'),
      sha(input, 'SHA-512'),
    ])
    setHashes({ MD5: md5(input), SHA1: sha1, SHA256: sha256, SHA512: sha512 })
    setLoading(false)
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="tool-label block mb-1">Input Text</label>
        <FileDropTextarea className="h-32" placeholder="Enter text to hash..." value={input} onChange={setInput} accept="text/*" />
      </div>
      <button onClick={generate} disabled={loading} className="btn-primary">
        {loading ? 'Generating...' : 'Generate Hashes'}
      </button>
      {Object.keys(hashes).length > 0 && (
        <div className="space-y-3">
          {Object.entries(hashes).map(([algo, hash]) => (
            <div key={algo} className="tool-result-card">
              <div className="tool-result-card-header">
                <span className="text-xs font-semibold text-primary-600 dark:text-primary-400">{algo}</span>
                <CopyButton text={hash} toast={`${algo} hash copied`} />
              </div>
              <p className="font-mono text-xs text-gray-700 dark:text-gray-300 break-all">{hash}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
