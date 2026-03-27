import { db } from '@/lib/db';
import https from 'https';
import { parseString as xml2jsParseString } from 'xml2js';

// Paper categories configuration
export const CATEGORIES = {
  LLM: {
    query: '((ti:"Large Language Model" OR ti:LLM OR ti:"Instruction Tuning") OR (abs:"Large Language Model" OR abs:LLM)) AND (cat:cs.CL OR cat:cs.AI OR cat:cs.LG)',
    description: '大语言模型, 指令微调'
  },
  CV: {
    query: '((ti:"Computer Vision" OR ti:CV OR ti:"Object Detection" OR ti:"Image Recognition") OR (abs:"Computer Vision" OR abs:CV)) AND (cat:cs.CV OR cat:cs.AI OR cat:cs.LG)',
    description: '计算机视觉, 目标检测, 图像识别'
  },
  VLA: {
    query: '((ti:"Vision-Language-Action" OR ti:VLA OR ti:"Visual-Language-Action" OR ti:"Robotic Transformer") OR (abs:"Vision-Language-Action" OR abs:VLA)) AND (cat:cs.CV OR cat:cs.RO OR cat:cs.AI)',
    description: '视觉-语言-动作, 机器人视觉'
  }
} as const;

export type CategoryKey = keyof typeof CATEGORIES;

export interface Paper {
  id: string;
  title: string;
  authors: string[];
  summary: string;
  published: Date;
  updated: Date;
  pdfUrl: string;
  entryId: string;
  primaryCategory: string;
  categories: string[];
}

// Clean filename by removing illegal characters
function cleanFilename(title: string): string {
  return title.replace(/[\\/*?:"<>|]/g, '');
}

// Get processed paper IDs from database
async function getProcessedIds(): Promise<Set<string>> {
  const papers = await db.processedPaper.findMany({
    select: { arxivId: true }
  });
  return new Set(papers.map(p => p.arxivId));
}

// ArXiv API response types
interface ArxivLink {
  href: string;
  title?: string;
}

interface ArxivAuthor {
  name: string;
}

interface ArxivEntry {
  id: string;
  updated: Date;
  published: Date;
  title: string;
  summary: string;
  links: ArxivLink[];
  authors: ArxivAuthor[];
  categories: string[];
}

interface ArxivSearchResult {
  items: ArxivEntry[];
  total: number;
}

// Promisify the arxiv search
function searchArxiv(query: string, maxResults: number): Promise<ArxivSearchResult> {
  return new Promise((resolve, reject) => {
    // Build the search URL directly with our query - use HTTPS
    const url = `https://export.arxiv.org/api/query?sortBy=submittedDate&sortOrder=descending&max_results=${maxResults}&search_query=${encodeURIComponent(query)}`;
    
    https.get(url, (resp) => {
      let data = '';
      
      resp.on('data', (chunk) => {
        data += chunk;
      });
      
      resp.on('end', () => {
        xml2jsParseString(data, (err, parsed) => {
          if (err) {
            reject(err);
            return;
          }
          
          const entries = parsed?.feed?.entry || [];
          const items = entries.map((entry: any) => ({
            id: entry.id[0],
            updated: new Date(entry.updated[0]),
            published: new Date(entry.published[0]),
            title: entry.title[0].trim().replace(/\s+/g, ' '),
            summary: (entry.summary[0] || '').trim().replace(/\s+/g, ' '),
            links: (entry.link || []).map((link: any) => ({
              href: link['$']['href'],
              title: link['$']['title']
            })),
            authors: (entry.author || []).map((author: any) => ({
              name: author['name'][0]
            })),
            categories: (entry.category || []).map((cat: any) => cat['$']['term'])
          }));
          
          resolve({
            items,
            total: parseInt(parsed?.feed?.['opensearch:totalResults']?.[0]?.['_'] || '0', 10)
          });
        });
      });
    }).on('error', (err: Error) => {
      reject(err);
    });
  });
}

// Transform arxiv entry to our Paper interface
function transformEntry(entry: ArxivEntry): Paper {
  // Find PDF link
  const pdfLink = entry.links.find(link => 
    link.href.includes('.pdf') || link.title === 'pdf'
  );
  
  return {
    id: entry.id,
    title: entry.title,
    authors: entry.authors.map(a => a.name),
    summary: entry.summary,
    published: entry.published,
    updated: entry.updated,
    pdfUrl: pdfLink?.href || `${entry.id.replace('/abs/', '/pdf/')}.pdf`,
    entryId: entry.id,
    primaryCategory: entry.categories[0] || '',
    categories: entry.categories
  };
}

// Fetch papers from arXiv
export async function fetchPapers(
  categoryKey: CategoryKey,
  options: {
    days?: number;
    specificDate?: string;
    maxResults?: number;
  } = {}
): Promise<Paper[]> {
  const { days, specificDate, maxResults = 50 } = options;

  if (!(categoryKey in CATEGORIES)) {
    throw new Error(`Unknown category: ${categoryKey}`);
  }

  const processedIds = await getProcessedIds();
  
  // Search arXiv
  const result = await searchArxiv(CATEGORIES[categoryKey].query, maxResults);
  const newPapers: Paper[] = [];

  // Calculate date thresholds
  let thresholdDate: Date | null = null;
  let targetStart: Date | null = null;
  let targetEnd: Date | null = null;

  if (specificDate) {
    targetStart = new Date(specificDate);
    targetStart.setHours(0, 0, 0, 0);
    targetEnd = new Date(specificDate);
    targetEnd.setHours(23, 59, 59, 999);
  } else if (days) {
    thresholdDate = new Date();
    thresholdDate.setDate(thresholdDate.getDate() - days);
  }

  for (const entry of result.items) {
    // Skip already processed papers
    if (processedIds.has(entry.id)) {
      continue;
    }

    // Date filtering
    if (targetStart && targetEnd) {
      const published = new Date(entry.published);
      if (published >= targetStart && published <= targetEnd) {
        newPapers.push(transformEntry(entry));
      }
    } else if (thresholdDate) {
      const published = new Date(entry.published);
      if (published >= thresholdDate) {
        newPapers.push(transformEntry(entry));
      }
    } else {
      newPapers.push(transformEntry(entry));
    }
  }

  return newPapers;
}

// Download a single paper
export async function downloadPaper(paper: Paper): Promise<{ success: boolean; error?: string }> {
  try {
    // Mark as processed in database
    await db.processedPaper.create({
      data: {
        arxivId: paper.entryId,
        title: paper.title
      }
    });

    return { success: true };
  } catch (error) {
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

// Download multiple papers and return download URLs
export async function downloadPapers(
  papers: Paper[],
  category: CategoryKey
): Promise<{ 
  successCount: number; 
  failedCount: number;
  downloadUrls: { title: string; url: string }[];
}> {
  let successCount = 0;
  let failedCount = 0;
  const downloadUrls: { title: string; url: string }[] = [];

  for (const paper of papers) {
    const result = await downloadPaper(paper);
    if (result.success) {
      successCount++;
      downloadUrls.push({
        title: cleanFilename(paper.title),
        url: paper.pdfUrl
      });
    } else {
      failedCount++;
    }
  }

  // Record download history
  if (successCount > 0) {
    await db.downloadHistory.create({
      data: {
        category,
        paperCount: successCount
      }
    });
  }

  return { successCount, failedCount, downloadUrls };
}
