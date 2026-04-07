'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  CopilotAnswer,
  CopilotMessage,
  ProviderConfig,
  ProviderStatus,
  SourceAttribution,
} from '@/lib/types';

interface InlineAnalystPanelProps {
  title: string;
  subtitle: string;
  providerConfig: ProviderConfig | null;
  providerStatus: ProviderStatus;
  allSources: SourceAttribution[];
  quickQuestions: string[];
  placeholder: string;
  focusCity?: string;
}

function CitationList({ ids, sources }: { ids: string[]; sources: SourceAttribution[] }) {
  const items = sources.filter((source) => ids.includes(source.id));
  if (items.length === 0) {
    return null;
  }
  return (
    <div className="mt-3 rounded-2xl border border-white/8 bg-slate-950/35 px-3 py-3">
      <div className="text-[11px] uppercase tracking-[0.22em] text-slate-500">来源链路 · 引用 {items.length} 条</div>
      <div className="mt-3 flex flex-wrap gap-2">
        {items.map((source) => {
          let domain = source.label;
          try {
            domain = new URL(source.url).hostname.replace(/^www\./, '');
          } catch {
            domain = source.label;
          }
          return (
            <Link
              key={source.id}
              href={source.url}
              target="_blank"
              className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-200 transition hover:bg-white/10"
            >
              {domain}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function LoadingPipeline({ focusCity }: { focusCity?: string }) {
  const steps = [
    focusCity ? `正在收集 ${focusCity} 的公开来源` : '正在收集热点城市公开来源',
    '正在计算项目分数与信号上下文',
    '正在生成智能分析结果',
  ];
  return (
    <div className="rounded-2xl border border-white/8 bg-white/5 px-4 py-4 text-sm text-slate-300">
      <div className="text-[11px] uppercase tracking-[0.24em] text-cyan-200/70">分析流程</div>
      <div className="mt-3 space-y-2">
        {steps.map((step, index) => (
          <div key={step} className="flex items-center gap-3 rounded-2xl border border-white/8 bg-slate-950/35 px-3 py-2">
            <div className="h-2.5 w-2.5 animate-pulse rounded-full bg-cyan-200" />
            <div className="flex-1">{step}</div>
            <div className="text-xs text-slate-500">步骤 {index + 1}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function InlineAnalystPanel({
  title,
  subtitle,
  providerConfig,
  providerStatus,
  allSources,
  quickQuestions,
  placeholder,
  focusCity,
}: InlineAnalystPanelProps) {
  const [history, setHistory] = useState<CopilotMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [latestAnswer, setLatestAnswer] = useState<CopilotAnswer | null>(null);
  const [error, setError] = useState('');
  const [errorHealth, setErrorHealth] = useState<string | null>(null);

  const send = async (question: string) => {
    if (!providerConfig || loading || !question.trim()) {
      return;
    }
    const userMessage: CopilotMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: question,
      createdAt: new Date().toISOString(),
    };
    const nextHistory = [...history, userMessage];
    setHistory(nextHistory);
    setInput('');
    setError('');
    setErrorHealth(null);
    setLoading(true);

    try {
      const response = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: question,
          history: nextHistory,
          provider: providerConfig,
          focusCity,
        }),
      });
      const payload = (await response.json()) as {
        answer?: CopilotAnswer;
        error?: string;
        health?: string;
      };
      if (!response.ok || !payload.answer) {
        setErrorHealth(payload.health ?? 'schema_invalid');
        throw new Error(payload.error ?? 'Inline analyst failed');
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
      setError(err instanceof Error ? err.message : 'Inline analyst failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-[28px] border border-white/12 bg-slate-950/55 p-6 backdrop-blur-xl">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.3em] text-cyan-200/70">内嵌智能分析</p>
          <h2 className="mt-3 text-2xl font-semibold text-white">{title}</h2>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-300">{subtitle}</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200">
          {providerConfig ? (
            <>
              <div className="font-medium text-emerald-300">模型已就绪</div>
              <div className="mt-1 text-slate-400">
                {providerStatus.type} · {providerStatus.model}
              </div>
            </>
          ) : (
            <>
              <div className="font-medium text-slate-100">需要连接模型</div>
              <div className="mt-1 text-slate-400">连接后才能启用智能排序和智能问答。</div>
            </>
          )}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {quickQuestions.map((prompt) => (
          <button
            key={prompt}
            onClick={() => void send(prompt)}
            disabled={!providerConfig || loading}
            className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-100 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {!providerConfig ? (
        <div className="mt-6 rounded-[24px] border border-cyan-300/20 bg-cyan-300/10 p-4 text-sm leading-7 text-cyan-50">
          当前没有连接真实模型。按你的要求，这里不会给预生成或伪造回答。
          <Link href="/settings/provider" className="ml-2 underline underline-offset-4">
            连接模型
          </Link>
        </div>
      ) : null}

      <div className="mt-6 space-y-4">
        {history.map((message) => (
          <div
            key={message.id}
            className={`rounded-2xl px-4 py-3 text-sm leading-7 ${
              message.role === 'user'
                ? 'ml-auto max-w-[90%] bg-cyan-300/12 text-cyan-50'
                : 'max-w-[95%] border border-white/8 bg-white/5 text-slate-200'
            }`}
          >
            <p>{message.content}</p>
            {message.citations ? <CitationList ids={message.citations} sources={allSources} /> : null}
          </div>
        ))}

        {loading ? (
          <LoadingPipeline focusCity={focusCity} />
        ) : null}

        {error ? (
          <div className="rounded-2xl border border-rose-300/25 bg-rose-300/10 px-4 py-3 text-sm text-rose-100">
            <div>{error}</div>
            {errorHealth ? (
              <div className="mt-2 text-[11px] uppercase tracking-[0.22em] text-rose-100/60">
                状态：{errorHealth}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex items-center gap-3 rounded-[24px] border border-white/10 bg-white/5 px-4 py-3">
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                void send(input);
              }
            }}
            placeholder={placeholder}
            className="h-10 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
            disabled={!providerConfig || loading}
          />
          <button
            onClick={() => void send(input)}
            disabled={!providerConfig || loading}
            className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-4 py-2 text-sm text-cyan-100 transition hover:bg-cyan-300/18 disabled:opacity-50"
          >
            {loading ? '分析中...' : '提问'}
          </button>
        </div>

        <div className="rounded-[24px] border border-white/10 bg-white/5 p-4">
          <p className="text-[11px] uppercase tracking-[0.28em] text-slate-400">最近一次回答</p>
          {latestAnswer ? (
            <div className="mt-3 text-sm text-slate-200">
              <div>{latestAnswer.model}</div>
              <div className="mt-1 text-slate-500">{new Date(latestAnswer.analyzedAt).toLocaleString()}</div>
              <CitationList ids={latestAnswer.citations} sources={allSources} />
            </div>
          ) : (
            <p className="mt-3 text-sm leading-7 text-slate-300">这里会显示最近一次真实分析的引用来源。</p>
          )}
        </div>
      </div>
    </div>
  );
}
