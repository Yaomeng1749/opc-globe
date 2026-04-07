'use client';

import Link from 'next/link';
import { ProviderStatus } from '@/lib/types';

interface AppShellProps {
  title: string;
  subtitle: string;
  providerStatus: ProviderStatus;
  children: React.ReactNode;
}

export function AppShell({ title, subtitle, providerStatus, children }: AppShellProps) {
  return (
    <main className="min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top,#0f335f_0%,#06111f_38%,#02050b_100%)] text-white">
      <div className="absolute inset-0 opacity-40 [background-image:linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] [background-size:64px_64px]" />
      <div className="relative z-10 mx-auto max-w-[1600px] px-4 pb-8 pt-6 md:px-6 lg:px-8">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.34em] text-cyan-200/70">OPC Globe</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white md:text-4xl">{title}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">{subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/" className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-100 transition hover:bg-white/10">
              全球地图
            </Link>
            <a href="#inline-analyst" className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-100 transition hover:bg-white/10">
              智能分析
            </a>
            <Link href="/settings/provider" className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-4 py-2 text-sm text-cyan-50 transition hover:bg-cyan-300/18">
              {providerStatus.connected ? `模型：${providerStatus.model}` : '连接模型'}
            </Link>
          </div>
        </header>
        {children}
      </div>
    </main>
  );
}
