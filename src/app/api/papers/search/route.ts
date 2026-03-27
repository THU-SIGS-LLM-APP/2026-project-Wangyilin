import { NextRequest, NextResponse } from 'next/server';
import { fetchPapers, CategoryKey } from '@/lib/arxiv';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { category, days, specificDate, maxResults } = body;

    if (!category) {
      return NextResponse.json(
        { error: 'Category is required' },
        { status: 400 }
      );
    }

    const papers = await fetchPapers(category as CategoryKey, {
      days: days ? parseInt(days) : undefined,
      specificDate,
      maxResults: maxResults ? parseInt(maxResults) : 50
    });

    return NextResponse.json({
      success: true,
      papers: papers.map(p => ({
        ...p,
        published: p.published.toISOString(),
        updated: p.updated.toISOString()
      })),
      count: papers.length
    });
  } catch (error) {
    console.error('Search error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Search failed' },
      { status: 500 }
    );
  }
}
