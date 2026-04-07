import { NextResponse } from 'next/server';
import { getHotspots } from '@/lib/dataService';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const force = searchParams.get('force') === '1';
    const snapshot = await getHotspots(force);
    return NextResponse.json({ snapshot });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to load hotspots' },
      { status: 500 }
    );
  }
}
