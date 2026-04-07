'use client';

import { useState } from 'react';
import { useProviderConfig } from '@/lib/runtime/useProviderConfig';
import { ProviderConfig } from '@/lib/types';

const DEFAULTS: Record<ProviderConfig['type'], Omit<ProviderConfig, 'apiKey'>> = {
  'openai-compatible': {
    type: 'openai-compatible',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4.1-mini',
  },
  anthropic: {
    type: 'anthropic',
    baseUrl: 'https://api.anthropic.com',
    model: 'claude-3-5-sonnet-latest',
  },
  'codex-cli': {
    type: 'codex-cli',
    baseUrl: 'local://codex-cli',
    model: 'gpt-5.4',
  },
};

export function ProviderForm() {
  const { config, saveConfig, clearConfig } = useProviderConfig();
  const [form, setForm] = useState<ProviderConfig>(
    config ?? { ...DEFAULTS['codex-cli'], apiKey: '' }
  );
  const [status, setStatus] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const onTypeChange = (type: ProviderConfig['type']) => {
    setForm((previous) => ({
      ...DEFAULTS[type],
      apiKey: previous.apiKey,
    }));
  };

  const testConnection = async () => {
    setLoading(true);
    setStatus('');
    try {
      const response = await fetch('/api/provider/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: form }),
      });
      const payload = (await response.json()) as { ok?: boolean; message?: string; error?: string };
      if (!response.ok) {
        throw new Error(payload.error ?? 'Connection test failed');
      }
      saveConfig(form);
      setStatus(payload.message ?? '已连接');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '连接失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,620px)_340px]">
      <div className="rounded-[28px] border border-white/12 bg-slate-950/55 p-6 backdrop-blur-xl">
        <p className="text-[11px] uppercase tracking-[0.3em] text-cyan-200/70">连接模型</p>
        <h2 className="mt-3 text-2xl font-semibold text-white">Codex CLI、OpenAI-compatible 或 Anthropic</h2>
        <p className="mt-2 text-sm leading-6 text-slate-300">
          这里不做网页登录账号体系，而是连接真实模型 provider。你可以直接复用本机已登录的 Codex CLI，会默认走 `gpt-5.4`。
        </p>

        <div className="mt-6 grid gap-4">
          <div className="flex flex-wrap gap-2">
            {(['codex-cli', 'openai-compatible', 'anthropic'] as const).map((type) => (
              <button
                key={type}
                onClick={() => onTypeChange(type)}
                className={`rounded-full border px-3 py-1.5 text-xs transition ${
                  form.type === type
                    ? 'border-cyan-300/25 bg-cyan-300/10 text-cyan-100'
                    : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'
                }`}
              >
                {type === 'codex-cli'
                  ? '使用本机 Codex 会话'
                  : type === 'openai-compatible'
                    ? 'OpenAI / Codex 预设'
                    : 'Anthropic 预设'}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                const next = { ...DEFAULTS['codex-cli'], apiKey: '' };
                setForm(next);
                void (async () => {
                  setLoading(true);
                  setStatus('');
                  try {
                    const response = await fetch('/api/provider/test', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ provider: next }),
                    });
                    const payload = (await response.json()) as { ok?: boolean; message?: string; error?: string };
                    if (!response.ok) {
                      throw new Error(payload.error ?? '连接测试失败');
                    }
                    saveConfig(next);
                    setStatus(payload.message ?? '已连接');
                  } catch (error) {
                    setStatus(error instanceof Error ? error.message : '连接失败');
                  } finally {
                    setLoading(false);
                  }
                })();
              }}
              disabled={loading}
              className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-4 py-2 text-sm text-cyan-100 transition hover:bg-cyan-300/18 disabled:opacity-60"
            >
              {loading && form.type === 'codex-cli' ? '正在连接本机 Codex...' : '一键连接本机 Codex gpt-5.4'}
            </button>
          </div>

          <label className="grid gap-2 text-sm text-slate-200">
            模型提供方
            <select
              value={form.type}
              onChange={(event) => onTypeChange(event.target.value as ProviderConfig['type'])}
              className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none"
            >
              <option value="codex-cli">本机 Codex CLI / ChatGPT 登录态</option>
              <option value="openai-compatible">OpenAI-compatible / Codex 预设</option>
              <option value="anthropic">Anthropic</option>
            </select>
          </label>

          {form.type === 'codex-cli' ? (
            <div className="rounded-2xl border border-cyan-300/20 bg-cyan-300/10 px-4 py-3 text-sm leading-6 text-cyan-50">
              这个模式不会要求你填 API key。应用会直接调用你本机已经登录的 `codex` CLI，并默认使用 `gpt-5.4`。
            </div>
          ) : (
            <label className="grid gap-2 text-sm text-slate-200">
              Base URL
              <input
                value={form.baseUrl}
                onChange={(event) => setForm((previous) => ({ ...previous, baseUrl: event.target.value }))}
                className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none"
              />
            </label>
          )}

          <label className="grid gap-2 text-sm text-slate-200">
            模型名称
            <input
              value={form.model}
              onChange={(event) => setForm((previous) => ({ ...previous, model: event.target.value }))}
              className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none"
            />
          </label>

          {form.type !== 'codex-cli' ? (
            <label className="grid gap-2 text-sm text-slate-200">
              API Key
              <input
                type="password"
                value={form.apiKey}
                onChange={(event) => setForm((previous) => ({ ...previous, apiKey: event.target.value }))}
                className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none"
              />
            </label>
          ) : null}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            onClick={() => void testConnection()}
            disabled={loading}
            className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-4 py-2 text-sm text-cyan-100 transition hover:bg-cyan-300/18 disabled:opacity-60"
          >
            {loading ? '测试中...' : '测试并保存'}
          </button>
          <button
            onClick={() => {
              clearConfig();
              setStatus('已清空配置');
            }}
            className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200 transition hover:bg-white/10"
          >
            清空
          </button>
          {status ? <p className="text-sm text-slate-300">{status}</p> : null}
        </div>
      </div>

      <div className="rounded-[28px] border border-white/12 bg-slate-950/45 p-6 backdrop-blur-xl">
        <p className="text-[11px] uppercase tracking-[0.3em] text-slate-400">当前状态</p>
        {config ? (
          <div className="mt-4 space-y-2 text-sm text-slate-200">
            <div className="font-medium text-emerald-300">已连接</div>
            <div>{config.type}</div>
            <div>{config.model}</div>
            {config.type === 'codex-cli' ? (
              <div className="text-slate-400">使用本机 `codex` 登录会话</div>
            ) : (
              <div className="break-all text-slate-400">{config.baseUrl}</div>
            )}
          </div>
        ) : (
          <div className="mt-4 text-sm leading-6 text-slate-300">
            当前没有已保存的模型配置。连接成功后，城市页和内嵌智能分析会立刻改为真实大模型分析。
          </div>
        )}
      </div>
    </div>
  );
}
