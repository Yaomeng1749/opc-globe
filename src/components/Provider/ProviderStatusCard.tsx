'use client';

import Link from 'next/link';
import { ProviderStatus } from '@/lib/types';

export function ProviderStatusCard({ status }: { status: ProviderStatus }) {
  return (
    <div className="rounded-[24px] border border-white/12 bg-slate-950/55 p-4 backdrop-blur-xl">
      <p className="text-[11px] uppercase tracking-[0.3em] text-slate-400">模型运行时</p>
      {status.connected ? (
        <div className="mt-3 space-y-2 text-sm text-slate-200">
          <div className="font-medium text-emerald-300">已连接</div>
          <div>{status.type}</div>
          <div>{status.model}</div>
          <div className="truncate text-slate-400">{status.baseUrl}</div>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          <p className="text-sm leading-6 text-slate-300">
            城市排序和智能分析都依赖真实模型，当前还没有连接模型提供方。
          </p>
          <Link
            href="/settings/provider"
            className="inline-flex rounded-full border border-cyan-300/25 bg-cyan-300/10 px-4 py-2 text-sm text-cyan-100 transition hover:bg-cyan-300/18"
          >
            连接模型
          </Link>
        </div>
      )}
    </div>
  );
}
