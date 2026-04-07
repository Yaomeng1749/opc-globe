'use client';

import { AppShell } from '@/components/Layout/AppShell';
import { ProviderForm } from '@/components/Provider/ProviderForm';
import { useProviderConfig } from '@/lib/runtime/useProviderConfig';

export default function ProviderSettingsPage() {
  const { status } = useProviderConfig();

  return (
    <AppShell
      title="模型连接"
      subtitle="这里用于连接真实模型服务。配置会保存在本地浏览器中，并供城市分析与内嵌智能分析共用。"
      providerStatus={status}
    >
      <section className="mt-8">
        <ProviderForm />
      </section>
    </AppShell>
  );
}
