import { useState, useRef, useEffect, useCallback } from 'react'

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

interface Doc {
  document_id: string
  filename: string
  total_chunks: number
}

export default function Sidebar() {
  const [docs, setDocs] = useState<Doc[]>([])
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [status, setStatus] = useState<{ msg: string; ok: boolean } | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const fetchDocs = useCallback(async () => {
    try {
      const res = await fetch(`${API}/ingest/documents`)
      const data = await res.json()
      setDocs(data.documents || [])
    } catch {}
  }, [])

  useEffect(() => { fetchDocs() }, [fetchDocs])

  const upload = async (file: File) => {
    const allowed = ['.pdf', '.docx', '.txt', '.md', '.html']
    const ext = '.' + file.name.split('.').pop()?.toLowerCase()
    if (!allowed.includes(ext)) {
      setStatus({ msg: `${ext} not supported. Use PDF, DOCX, TXT, MD, HTML.`, ok: false })
      return
    }
    setUploading(true)
    setStatus(null)
    const form = new FormData()
    form.append('file', file)
    try {
      const res = await fetch(`${API}/ingest/`, { method: 'POST', body: form })
      const data = await res.json()
      if (res.ok) {
        setStatus({ msg: `Indexed ${data.chunk_count} chunks`, ok: true })
        fetchDocs()
      } else {
        setStatus({ msg: data.detail || 'Upload failed', ok: false })
      }
    } catch {
      setStatus({ msg: 'Could not reach backend', ok: false })
    } finally {
      setUploading(false)
    }
  }

  const deleteDoc = async (id: string) => {
    try {
      await fetch(`${API}/ingest/documents/${id}`, { method: 'DELETE' })
      setDocs(d => d.filter(doc => doc.document_id !== id))
    } catch {}
  }

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) upload(file)
  }

  return (
    <aside className="sidebar">
      <div className="section-label">Documents</div>

      {/* Drop zone */}
      <div
        className={`dropzone ${dragOver ? 'dragover' : ''} ${uploading ? 'uploading' : ''}`}
        onClick={() => !uploading && inputRef.current?.click()}
        onDragOver={e => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx,.txt,.md,.html"
          style={{ display: 'none' }}
          onChange={e => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = '' }}
        />
        {uploading ? (
          <><div className="spinner" /><span>Indexing…</span></>
        ) : (
          <>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/>
            </svg>
            <span>Drop a file or click to upload</span>
            <small>PDF · DOCX · TXT · MD · HTML</small>
          </>
        )}
      </div>

      {/* Status */}
      {status && (
        <div className={`status ${status.ok ? 'ok' : 'err'}`}>
          {status.ok ? '✓' : '✗'} {status.msg}
        </div>
      )}

      {/* Document list */}
      <div className="doc-list">
        {docs.length === 0 ? (
          <div className="empty">No documents indexed yet</div>
        ) : (
          docs.map(doc => (
            <div key={doc.document_id} className="doc-item">
              <div className="doc-info">
                <span className="doc-icon">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/>
                  </svg>
                </span>
                <div>
                  <div className="doc-name">{doc.filename}</div>
                  <div className="doc-meta">{doc.total_chunks} chunks</div>
                </div>
              </div>
              <button className="del-btn" onClick={() => deleteDoc(doc.document_id)} title="Remove">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6m5 0V4h4v2"/>
                </svg>
              </button>
            </div>
          ))
        )}
      </div>

      <style jsx>{`
        .sidebar {
          width: 280px;
          flex-shrink: 0;
          border-right: 1px solid var(--border);
          display: flex;
          flex-direction: column;
          gap: 12px;
          padding: 20px 16px;
          overflow-y: auto;
          background: var(--surface);
        }
        .section-label {
          font-size: 11px;
          font-weight: 600;
          letter-spacing: .08em;
          text-transform: uppercase;
          color: var(--muted);
        }
        .dropzone {
          border: 1.5px dashed var(--border2);
          border-radius: 10px;
          padding: 20px 12px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
          cursor: pointer;
          color: var(--muted);
          transition: border-color .15s, background .15s;
          text-align: center;
        }
        .dropzone:hover, .dropzone.dragover {
          border-color: var(--accent);
          background: var(--accent-dim);
          color: var(--text);
        }
        .dropzone.uploading { cursor: default; opacity: .7; }
        .dropzone span { font-size: 13px; }
        .dropzone small { font-size: 11px; color: var(--muted); }
        .spinner {
          width: 18px; height: 18px;
          border: 2px solid var(--border2);
          border-top-color: var(--accent);
          border-radius: 50%;
          animation: spin .7s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        .status {
          font-size: 12px;
          padding: 8px 12px;
          border-radius: 7px;
          font-family: var(--mono);
        }
        .status.ok { background: #22c55e18; color: var(--green); border: 1px solid #22c55e33; }
        .status.err { background: #ef444418; color: var(--red); border: 1px solid #ef444433; }
        .doc-list { display: flex; flex-direction: column; gap: 6px; flex: 1; }
        .empty { font-size: 12px; color: var(--muted); text-align: center; padding: 20px 0; }
        .doc-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 9px 10px;
          background: var(--surface2);
          border-radius: 8px;
          border: 1px solid var(--border);
          gap: 8px;
        }
        .doc-info { display: flex; align-items: center; gap: 8px; min-width: 0; }
        .doc-icon { color: var(--accent); flex-shrink: 0; }
        .doc-name {
          font-size: 12px;
          font-weight: 500;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          max-width: 160px;
        }
        .doc-meta { font-size: 11px; color: var(--muted); font-family: var(--mono); }
        .del-btn {
          background: none;
          border: none;
          color: var(--muted);
          padding: 4px;
          border-radius: 5px;
          flex-shrink: 0;
          transition: color .15s, background .15s;
        }
        .del-btn:hover { color: var(--red); background: #ef444418; }
      `}</style>
    </aside>
  )
}
