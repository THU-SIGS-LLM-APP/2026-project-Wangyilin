'use client'

import { useState, useCallback } from 'react'
import { format } from 'date-fns'
import { 
  Search, 
  Download, 
  FileText, 
  Calendar as CalendarIcon, 
  Clock, 
  ExternalLink,
  Loader2,
  BookOpen,
  CheckCircle2,
  AlertCircle
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

// Categories configuration (matches backend)
const CATEGORIES = {
  LLM: {
    description: '大语言模型, 指令微调',
    color: 'bg-purple-500'
  },
  CV: {
    description: '计算机视觉, 目标检测, 图像识别',
    color: 'bg-green-500'
  },
  VLA: {
    description: '视觉-语言-动作, 机器人视觉',
    color: 'bg-orange-500'
  }
} as const

type CategoryKey = keyof typeof CATEGORIES

interface Paper {
  id: string
  title: string
  authors: string[]
  summary: string
  published: string
  updated: string
  pdfUrl: string
  entryId: string
  primaryCategory: string
  categories: string[]
}

export default function Home() {
  // Search state
  const [category, setCategory] = useState<CategoryKey>('LLM')
  const [daysToLookBack, setDaysToLookBack] = useState(3)
  const [useSpecificDate, setUseSpecificDate] = useState(false)
  const [specificDate, setSpecificDate] = useState<Date>()
  const [maxResults, setMaxResults] = useState(50)
  
  // Papers state
  const [papers, setPapers] = useState<Paper[]>([])
  const [selectedPapers, setSelectedPapers] = useState<Set<string>>(new Set())
  const [isSearching, setIsSearching] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [downloadProgress, setDownloadProgress] = useState(0)

  // Search papers
  const handleSearch = useCallback(async () => {
    setIsSearching(true)
    setPapers([])
    setSelectedPapers(new Set())

    try {
      const response = await fetch('/api/papers/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          days: useSpecificDate ? undefined : daysToLookBack,
          specificDate: useSpecificDate && specificDate ? format(specificDate, 'yyyy-MM-dd') : undefined,
          maxResults
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Search failed')
      }

      setPapers(data.papers)
      // Select all papers by default
      setSelectedPapers(new Set(data.papers.map((p: Paper) => p.id)))
      
      if (data.papers.length === 0) {
        toast.info('今日暂无该领域的新论文')
      } else {
        toast.success(`找到 ${data.papers.length} 篇新论文`)
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '检索失败')
    } finally {
      setIsSearching(false)
    }
  }, [category, daysToLookBack, useSpecificDate, specificDate, maxResults])

  // Toggle paper selection
  const togglePaper = (paperId: string) => {
    const newSelected = new Set(selectedPapers)
    if (newSelected.has(paperId)) {
      newSelected.delete(paperId)
    } else {
      newSelected.add(paperId)
    }
    setSelectedPapers(newSelected)
  }

  // Toggle all papers
  const toggleAll = () => {
    if (selectedPapers.size === papers.length) {
      setSelectedPapers(new Set())
    } else {
      setSelectedPapers(new Set(papers.map(p => p.id)))
    }
  }

  // Download selected papers
  const handleDownload = useCallback(async () => {
    if (selectedPapers.size === 0) {
      toast.warning('请至少选择一篇论文')
      return
    }

    setIsDownloading(true)
    setDownloadProgress(0)

    const papersToDownload = papers.filter(p => selectedPapers.has(p.id))
    const totalPapers = papersToDownload.length
    let downloadedCount = 0

    try {
      // Download papers one by one to show progress
      const downloadUrls: { title: string; url: string }[] = []
      
      for (const paper of papersToDownload) {
        const response = await fetch('/api/papers/download', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            papers: [paper],
            category
          })
        })

        const data = await response.json()
        
        if (response.ok && data.success) {
          downloadedCount++
          if (data.downloadUrls && data.downloadUrls[0]) {
            downloadUrls.push(data.downloadUrls[0])
          }
        }

        setDownloadProgress(Math.round((downloadedCount / totalPapers) * 100))
      }

      toast.success(`下载完成！共处理 ${downloadedCount} 篇论文`)

      // Open download links for each paper
      downloadUrls.forEach(({ url }) => {
        window.open(url, '_blank')
      })

      // Reset state after successful download
      setPapers([])
      setSelectedPapers(new Set())
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '下载失败')
    } finally {
      setIsDownloading(false)
      setDownloadProgress(0)
    }
  }, [papers, selectedPapers, category])

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      {/* Header */}
      <header className="border-b bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl">
              <BookOpen className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent">
                arXiv 论文下载器
              </h1>
              <p className="text-sm text-muted-foreground">
                快速获取 LLM、CV 和 VLA 领域的最新研究论文
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <div className="grid lg:grid-cols-[320px_1fr] gap-6">
          {/* Sidebar - Search Configuration */}
          <Card className="h-fit sticky top-24">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="w-5 h-5" />
                搜索配置
              </CardTitle>
              <CardDescription>
                选择领域和日期范围来检索论文
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Category Selection */}
              <div className="space-y-2">
                <Label>选择领域</Label>
                <Select value={category} onValueChange={(v) => setCategory(v as CategoryKey)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(CATEGORIES).map(([key, value]) => (
                      <SelectItem key={key} value={key}>
                        <div className="flex items-center gap-2">
                          <span className={cn('w-2 h-2 rounded-full', value.color)} />
                          <span>{key}</span>
                          <span className="text-muted-foreground text-xs">
                            ({value.description})
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Date Options */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>使用特定日期</Label>
                  <Switch
                    checked={useSpecificDate}
                    onCheckedChange={setUseSpecificDate}
                  />
                </div>

                {useSpecificDate ? (
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          'w-full justify-start text-left font-normal',
                          !specificDate && 'text-muted-foreground'
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {specificDate ? format(specificDate, 'PPP') : '选择日期'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={specificDate}
                        onSelect={setSpecificDate}
                        disabled={(date) => date > new Date() || date < new Date('2020-01-01')}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label>最近几天</Label>
                      <span className="text-sm font-medium text-amber-600">
                        {daysToLookBack} 天
                      </span>
                    </div>
                    <Slider
                      value={[daysToLookBack]}
                      onValueChange={([v]) => setDaysToLookBack(v)}
                      min={1}
                      max={30}
                      step={1}
                    />
                  </div>
                )}
              </div>

              {/* Max Results */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>最大检索数量</Label>
                  <span className="text-sm font-medium text-amber-600">
                    {maxResults}
                  </span>
                </div>
                <Slider
                  value={[maxResults]}
                  onValueChange={([v]) => setMaxResults(v)}
                  min={10}
                  max={200}
                  step={10}
                />
              </div>

              {/* Search Button */}
              <Button
                className="w-full bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700"
                onClick={handleSearch}
                disabled={isSearching}
              >
                {isSearching ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    检索中...
                  </>
                ) : (
                  <>
                    <Search className="mr-2 h-4 w-4" />
                    检索论文
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Main Content - Paper List */}
          <div className="space-y-4">
            {papers.length > 0 ? (
              <>
                {/* Results Header */}
                <Card>
                  <CardContent className="py-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          <Checkbox
                            checked={selectedPapers.size === papers.length}
                            onCheckedChange={toggleAll}
                          />
                          <span className="text-sm font-medium">
                            全选 ({selectedPapers.size}/{papers.length})
                          </span>
                        </div>
                        <Badge variant="secondary" className="gap-1">
                          <FileText className="w-3 h-3" />
                          {papers.length} 篇论文
                        </Badge>
                      </div>
                      <Button
                        onClick={handleDownload}
                        disabled={isDownloading || selectedPapers.size === 0}
                        className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
                      >
                        {isDownloading ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            下载中...
                          </>
                        ) : (
                          <>
                            <Download className="mr-2 h-4 w-4" />
                            下载选中论文 ({selectedPapers.size})
                          </>
                        )}
                      </Button>
                    </div>
                    {isDownloading && (
                      <div className="mt-4">
                        <Progress value={downloadProgress} className="h-2" />
                        <p className="text-xs text-muted-foreground mt-1 text-center">
                          正在下载... {downloadProgress}%
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Paper List */}
                <div className="space-y-3">
                  {papers.map((paper) => (
                    <Card
                      key={paper.id}
                      className={cn(
                        'transition-all duration-200 hover:shadow-md cursor-pointer',
                        selectedPapers.has(paper.id) && 'ring-2 ring-amber-500/50 bg-amber-50/50 dark:bg-amber-950/20'
                      )}
                      onClick={() => togglePaper(paper.id)}
                    >
                      <CardContent className="py-4">
                        <div className="flex gap-4">
                          <Checkbox
                            checked={selectedPapers.has(paper.id)}
                            onCheckedChange={() => togglePaper(paper.id)}
                            className="mt-1"
                          />
                          <div className="flex-1 min-w-0 space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="font-medium text-sm leading-snug">
                                {paper.title}
                              </h3>
                              <a
                                href={paper.pdfUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="flex-shrink-0"
                              >
                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                  <ExternalLink className="h-4 w-4" />
                                </Button>
                              </a>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <CalendarIcon className="w-3 h-3" />
                                {format(new Date(paper.published), 'yyyy-MM-dd')}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {format(new Date(paper.published), 'HH:mm')}
                              </span>
                              <Badge variant="outline" className="text-xs">
                                {paper.primaryCategory}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground line-clamp-2">
                              {paper.authors.slice(0, 3).join(', ')}
                              {paper.authors.length > 3 && ` +${paper.authors.length - 3} more`}
                            </p>
                            <p className="text-xs text-muted-foreground line-clamp-2">
                              {paper.summary}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </>
            ) : (
              <Card className="flex items-center justify-center min-h-[400px]">
                <CardContent className="text-center py-12">
                  <div className="mx-auto w-16 h-16 bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-900/30 dark:to-orange-900/30 rounded-full flex items-center justify-center mb-4">
                    <BookOpen className="w-8 h-8 text-amber-600" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">开始检索论文</h3>
                  <p className="text-muted-foreground text-sm max-w-md">
                    在左侧选择研究领域和日期范围，然后点击"检索论文"按钮来获取最新的 arXiv 论文
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t mt-auto bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <p className="text-center text-sm text-muted-foreground">
            基于 arxiv-python 库开发 | 自动过滤已下载论文
          </p>
        </div>
      </footer>
    </div>
  )
}
