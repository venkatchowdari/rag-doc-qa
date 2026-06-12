import { useState, useEffect, useRef } from 'react'
import Head from 'next/head'
import Sidebar from '../components/Sidebar'
import Chat from '../components/Chat'

export default function Home() {
  return (
    <>
      <Head>
        <title>DocMind — RAG Document Q&A</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <div className="layout">
        <header className="header">
          <span className="logo">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <rect x="2" y="2" width="7" height="9" rx="1.5" fill="#6c63ff" opacity=".9"/>
              <rect x="11" y="2" width="7" height="5" rx="1.5" fill="#6c63ff" opacity=".5"/>
              <rect x="2" y="13" width="16" height="5" rx="1.5" fill="#6c63ff" opacity=".7"/>
            </svg>
            DocMind
          </span>
          <span className="header-tag">RAG · Groq · ChromaDB</span>
        </header>
        <main className="main">
          <Sidebar />
          <Chat />
        </main>
      </div>

      <style jsx>{`
        .layout {
          display: flex;
          flex-direction: column;
          height: 100vh;
          overflow: hidden;
        }
        .header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 24px;
          height: 52px;
          border-bottom: 1px solid var(--border);
          flex-shrink: 0;
        }
        .logo {
          display: flex;
          align-items: center;
          gap: 8px;
          font-weight: 600;
          font-size: 15px;
          letter-spacing: -0.3px;
        }
        .header-tag {
          font-family: var(--mono);
          font-size: 11px;
          color: var(--muted);
          background: var(--surface2);
          padding: 3px 10px;
          border-radius: 20px;
          border: 1px solid var(--border);
        }
        .main {
          display: flex;
          flex: 1;
          overflow: hidden;
        }
      `}</style>
    </>
  )
}
