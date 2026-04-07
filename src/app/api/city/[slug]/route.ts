import { NextResponse } from 'next/server';
import { getCitySnapshot } from '@/lib/dataService';

export async function GET(
  _request: Request,
  { params }: { params: { slug: string } }
) {
  try {
    const snapshot = await getCitySnapshot(params.slug);
    if (!snapshot) {
      return NextResponse.json({ error: 'City not found' }, { status: 404 });
    }
    return NextResponse.json({ snapshot });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to load city snapshot' },
      { status: 500 }
    );
  }
}
