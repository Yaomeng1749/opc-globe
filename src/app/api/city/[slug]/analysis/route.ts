import { NextResponse } from 'next/server';
import { analyzeCity } from '@/lib/dataService';
import { getProviderErrorHealth } from '@/lib/runtime/opcAggregation';
import { ProviderConfig } from '@/lib/types';

export async function POST(
  request: Request,
  { params }: { params: { slug: string } }
) {
  try {
    const body = (await request.json()) as { provider?: ProviderConfig };
    if (!body.provider) {
      return NextResponse.json({ error: 'provider_required' }, { status: 400 });
    }
    if (body.provider.type !== 'codex-cli' && !body.provider.apiKey) {
      return NextResponse.json({ error: 'provider_required' }, { status: 400 });
    }
    const result = await analyzeCity(params.slug, body.provider);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to analyze city',
        health: getProviderErrorHealth(error),
      },
      { status: 500 }
    );
  }
}
