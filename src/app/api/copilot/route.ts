import { NextResponse } from 'next/server';
import { askCopilot } from '@/lib/dataService';
import { getProviderErrorHealth } from '@/lib/runtime/opcAggregation';
import { CopilotMessage, ProviderConfig } from '@/lib/types';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      message?: string;
      history?: CopilotMessage[];
      provider?: ProviderConfig;
      focusCity?: string;
    };

    if (!body.provider) {
      return NextResponse.json({ error: 'provider_required' }, { status: 400 });
    }
    if (body.provider.type !== 'codex-cli' && !body.provider.apiKey) {
      return NextResponse.json({ error: 'provider_required' }, { status: 400 });
    }
    if (!body.message?.trim()) {
      return NextResponse.json({ error: 'message_required' }, { status: 400 });
    }

    const result = await askCopilot(body.message, body.history ?? [], body.provider, body.focusCity);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Copilot failed',
        health: getProviderErrorHealth(error),
      },
      { status: 500 }
    );
  }
}
