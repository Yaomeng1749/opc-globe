'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CopilotAnswer, CopilotMessage, ProviderConfig, ProviderStatus, SourceAttribution } from '@/lib/types';

interface CopilotWorkbenchProps {
  providerConfig: ProviderConfig | null;
  providerStatus: ProviderStatus;
  allSources: SourceAttribution[];
}

const QUICK_QUESTIONS = [
  'Which city currently looks strongest for AI-native founder momentum?',
  'Compare Singapore and San Francisco for agent tooling projects.',
  'What public evidence supports Beijing as a serious OPC hotspot?',
];

function CitationList({ ids, sources }: { ids: string[]; sources: SourceAttribution[] }) {
  const items = sources.filter((source) => ids.includes(source.id));
  if (items.length === 0) {
    return null;
  }
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {items.map((source) => (
        <Link
          key={source.id}
          href={source.url}
          target="_blank"
          className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-200 transition hover:bg-white/10"
        >
          {source.label}
        </Link>
      ))}
    </div>
  );
}

export function CopilotWorkbench({
  providerConfig,
  providerStatus,
  allSources,
}: CopilotWorkbenchProps) {
  const [history, setHistory] = useState<CopilotMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [latestAnswer, setLatestAnswer] = useState<CopilotAnswer | null>(null);
  const [error, setError] = useState('');

  const send = async (question: string) => {
    if (!providerConfig || loading || !question.trim()) {
      return;
    }
    setError('');
    const userMessage: CopilotMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: question,
      createdAt: new Date().toISOString(),
    };
    const nextHistory = [...history, userMessage];
    setHistory(nextHistory);
    setInput('');
    setLoading(true);
    try {
      const response = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: question,
          history: nextHistory,
          provider: providerConfig,
        }),
      });
      const payload = (await response.json()) as { answer?: CopilotAnswer; error?: string };
      if (!response.ok || !payload.answer) {
        throw new Error(payload.error ?? 'Copilot failed');
      }
      const assistantMessage: CopilotMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: payload.answer.answer,
        createdAt: payload.answer.analyzedAt,
        citations: payload.answer.citations,
      };
      setHistory((current) => [...current, assistantMessage]);
      setLatestAnswer(payload.answer);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Copilot failed');
    } finally {
      setLoading(false);
    }
  };

  if (!providerConfig) {
    return (
      <div className="rounded-[28px] border border-white/12 bg-slate-950/55 p-6 backdrop-blur-xl">
        <p className="text-[11px] uppercase tracking-[0.3em] text-slate-400">Copilot Locked</p>
        <h2 className="mt-3 text-2xl font-semibold text-white">Connect model to continue</h2>
        <p className="mt-3 text-sm leading-7 text-slate-300">
          当前没有已连接的 provider。按你的要求，这里不会给任何预生成或伪造的分析结果。
        </p>
        <Link
          href="/settings/provider"
          className="mt-5 inline-flex rounded-full border border-cyan-300/25 bg-cyan-300/10 px-4 py-2 text-sm text-cyan-100 transition hover:bg-cyan-300/18"
        >
          Connect local Codex or API model
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="rounded-[28px] border border-white/12 bg-slate-950/55 p-6 backdrop-blur-xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.3em] text-cyan-200/70">Founder Copilot</p>
            <h2 className="mt-3 text-2xl font-semibold text-white">Ask with real model calls</h2>
            <p className="mt-2 text-sm leading-7 text-slate-300">
              当前连接：{providerStatus.type} · {providerStatus.model}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {QUICK_QUESTIONS.map((prompt) => (
            <button
              key={prompt}
              onClick={() => void send(prompt)}
              className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-100 transition hover:bg-white/10"
            >
              {prompt}
            </button>
          ))}
        </div>

        <div className="mt-6 space-y-4">
          {history.map((message) => (
            <div
              key={message.id}
              className={`rounded-2xl px-4 py-3 text-sm leading-7 ${
                message.role === 'user'
                  ? 'ml-auto max-w-[88%] bg-cyan-300/12 text-cyan-50'
                  : 'max-w-[92%] border border-white/8 bg-white/5 text-slate-200'
              }`}
            >
              <p>{message.content}</p>
              {message.citations ? <CitationList ids={message.citations} sources={allSources} /> : null}
            </div>
          ))}

          {loading ? (
            <div className="rounded-2xl border border-white/8 bg-white/5 px-4 py-4 text-sm text-slate-300">
              Analyzing hotspot data, checking sources, and asking the connected model...
            </div>
          ) : null}

          {error ? <div className="text-sm text-rose-300">{error}</div> : null}
        </div>

        <div className="mt-6 flex items-center gap-3 rounded-[24px] border border-white/10 bg-white/5 px-4 py-3">
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                void send(input);
              }
            }}
            placeholder="Ask about a city, project, or evidence source..."
            className="h-10 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
          />
          <button
            onClick={() => void send(input)}
            className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-4 py-2 text-sm text-cyan-100 transition hover:bg-cyan-300/18"
          >
            Send
          </button>
        </div>
      </div>

      <div className="space-y-5">
        <div className="rounded-[28px] border border-white/12 bg-slate-950/55 p-6 backdrop-blur-xl">
          <p className="text-[11px] uppercase tracking-[0.3em] text-slate-400">Latest Answer</p>
          {latestAnswer ? (
            <div className="mt-4 space-y-3 text-sm text-slate-200">
              <div>{latestAnswer.provider}</div>
              <div>{latestAnswer.model}</div>
              <div className="text-slate-500">{new Date(latestAnswer.analyzedAt).toLocaleString()}</div>
              <CitationList ids={latestAnswer.citations} sources={allSources} />
            </div>
          ) : (
            <p className="mt-4 text-sm leading-7 text-slate-300">这里会显示最近一次真实回答的来源引用。</p>
          )}
        </div>
      </div>
    </div>
  );
}
