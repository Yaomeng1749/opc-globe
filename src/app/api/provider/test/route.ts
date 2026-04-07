import { NextResponse } from 'next/server';
import { verifyProvider } from '@/lib/dataService';
import { getProviderErrorHealth } from '@/lib/runtime/opcAggregation';
import { ProviderConfig } from '@/lib/types';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { provider?: ProviderConfig };
    if (!body.provider) {
      return NextResponse.json({ error: 'Provider config required' }, { status: 400 });
    }
    if (body.provider.type !== 'codex-cli' && !body.provider.apiKey) {
      return NextResponse.json({ error: 'API key required' }, { status: 400 });
    }
    const result = await verifyProvider(body.provider);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Provider test failed',
        health: getProviderErrorHealth(error),
      },
      { status: 500 }
    );
  }
}
