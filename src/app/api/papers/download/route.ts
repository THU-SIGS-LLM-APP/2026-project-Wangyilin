import { NextRequest, NextResponse } from 'next/server';
import { downloadPapers, Paper, CategoryKey } from '@/lib/arxiv';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { papers, category } = body as { 
      papers: Paper[]; 
      category: CategoryKey 
    };

    if (!papers || !Array.isArray(papers) || papers.length === 0) {
      return NextResponse.json(
        { error: 'Papers array is required' },
        { status: 400 }
      );
    }

    if (!category) {
      return NextResponse.json(
        { error: 'Category is required' },
        { status: 400 }
      );
    }

    // Transform papers back to Paper objects with Date instances
    const papersWithDates: Paper[] = papers.map(p => ({
      ...p,
      published: new Date(p.published),
      updated: new Date(p.updated)
    }));

    const result = await downloadPapers(papersWithDates, category);

    return NextResponse.json({
      success: true,
      ...result
    });
  } catch (error) {
    console.error('Download error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Download failed' },
      { status: 500 }
    );
  }
}
