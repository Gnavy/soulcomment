import React, { useState, useRef } from 'react';
import { Download, Copy, MessageSquare, User, MapPin, Smartphone, Tag, SlidersHorizontal, Play, AlertCircle, Loader2, Sparkles, Terminal, ImagePlus, X } from 'lucide-react';
import { generateCommentsStream, CommentResult, MediaFile } from './services/qwenService';

export default function App() {
  const [article, setArticle] = useState('');
  const [direction, setDirection] = useState('');
  const [soulLevel, setSoulLevel] = useState(80);
  const [count, setCount] = useState(5);
  const [commentLength, setCommentLength] = useState<'short' | 'medium' | 'long' | 'random'>('random');
  const [includeTypos, setIncludeTypos] = useState(false);
  const [dialectMode, setDialectMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<(CommentResult & { system: string, soul_level: number }) | null>(null);
  const [error, setError] = useState('');
  
  const [mediaFiles, setMediaFiles] = useState<MediaFile[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    
    Array.from(files).forEach((file: File) => {
      if (file.size > 15 * 1024 * 1024) {
        alert(`文件 ${file.name} 太大。请上传小于 15MB 的文件。`);
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64String = (event.target?.result as string).split(',')[1];
        setMediaFiles(prev => [...prev, {
          mimeType: file.type,
          data: base64String,
          name: file.name
        }]);
      };
      reader.readAsDataURL(file);
    });
    
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeFile = (index: number) => {
    setMediaFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleGenerate = async () => {
    if (!article.trim() && mediaFiles.length === 0) {
      setError('请填写文章内容或上传附件');
      return;
    }
    if (!direction.trim()) {
      setError('请填写引导方向');
      return;
    }
    setError('');
    setLoading(true);
    setResult(null);
    try {
      const stream = generateCommentsStream(article, direction, soulLevel, count, includeTypos, dialectMode, commentLength, mediaFiles);
      for await (const partialResult of stream) {
        setResult({
          system: "SoulComment Studio",
          article_summary: partialResult.article_summary || '生成中...',
          global_bias: partialResult.global_bias || '生成中...',
          soul_level: soulLevel,
          comments: partialResult.comments || []
        });
      }
    } catch (err: any) {
      setError(err.message || '生成失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const copyJson = () => {
    if (result) {
      navigator.clipboard.writeText(JSON.stringify(result, null, 2));
      alert('已复制 JSON 数据');
    }
  };

  const copyComments = () => {
    if (result && result.comments) {
      const text = result.comments.map(c => `${c.persona?.name || '匿名'}: ${c.comment_body || ''}`).join('\n\n');
      navigator.clipboard.writeText(text);
      alert('已复制全部评论');
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-gray-200 font-sans selection:bg-indigo-500/30">
      {/* Header */}
      <header className="border-b border-gray-800 bg-[#111] px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-500/10 p-2 rounded-lg border border-indigo-500/20">
            <Sparkles className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white tracking-tight">灵魂评论机 <span className="text-gray-500 font-normal text-sm ml-2">SoulComment Studio v0.9.1</span></h1>
            <p className="text-xs text-gray-400">去AI化评论生成系统</p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2 text-emerald-400 bg-emerald-400/10 px-3 py-1.5 rounded-full border border-emerald-400/20">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
            System Online
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Panel: Controls */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-[#111] border border-gray-800 rounded-xl p-5 shadow-xl">
            <h2 className="text-sm font-semibold text-white mb-4 flex items-center gap-2 uppercase tracking-wider">
              <Terminal className="w-4 h-4 text-indigo-400" />
              任务配置
            </h2>

            <div className="space-y-5">
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-xs font-medium text-gray-400">文章内容 / 话题背景</label>
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs flex items-center gap-1 text-indigo-400 hover:text-indigo-300 transition-colors"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    添加图片/视频
                  </button>
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileChange} 
                    className="hidden" 
                    multiple 
                    accept="image/*,video/*"
                  />
                </div>
                <textarea
                  value={article}
                  onChange={(e) => setArticle(e.target.value)}
                  placeholder="粘贴需要评论的文章、帖子或话题背景..."
                  className="w-full h-32 bg-[#050505] border border-gray-800 rounded-lg p-3 text-sm focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none resize-none transition-all placeholder:text-gray-700"
                />
                {mediaFiles.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {mediaFiles.map((file, idx) => (
                      <div key={idx} className="flex items-center gap-1.5 bg-gray-800/50 border border-gray-700 rounded px-2 py-1 text-xs text-gray-300">
                        <span className="truncate max-w-[120px]">{file.name}</span>
                        <button onClick={() => removeFile(idx)} className="text-gray-500 hover:text-red-400 ml-1">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-2">引导方向 / 核心立场</label>
                <textarea
                  value={direction}
                  onChange={(e) => setDirection(e.target.value)}
                  placeholder="例如：一边倒吐槽产品太贵、或者现身说法表示确实好用..."
                  className="w-full h-20 bg-[#050505] border border-gray-800 rounded-lg p-3 text-sm focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none resize-none transition-all placeholder:text-gray-700"
                />
              </div>

              <div className="pt-2 border-t border-gray-800">
                <div className="flex justify-between items-center mb-2">
                  <label className="text-xs font-medium text-gray-400 flex items-center gap-2">
                    <SlidersHorizontal className="w-3 h-3" />
                    灵魂浓度 (Soul Level)
                  </label>
                  <span className="text-xs font-mono text-indigo-400">{soulLevel}%</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="100"
                  value={soulLevel}
                  onChange={(e) => setSoulLevel(Number(e.target.value))}
                  className="w-full accent-indigo-500 h-1 bg-gray-800 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-gray-600 mt-1">
                  <span>理性客观</span>
                  <span>键盘侠模式</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-xs font-medium text-gray-400">评论长度</label>
                  <span className="text-xs font-mono text-gray-300">
                    {commentLength === 'short' ? '短' : commentLength === 'medium' ? '中' : commentLength === 'long' ? '长' : '随机'}
                  </span>
                </div>
                <div className="flex gap-2">
                  {[
                    { id: 'short', label: '短' },
                    { id: 'medium', label: '中' },
                    { id: 'long', label: '长' },
                    { id: 'random', label: '随机' }
                  ].map(len => (
                    <button
                      key={len.id}
                      onClick={() => setCommentLength(len.id as any)}
                      className={`flex-1 py-1.5 text-xs rounded border transition-colors ${commentLength === len.id ? 'bg-indigo-500/20 border-indigo-500/50 text-indigo-300' : 'bg-[#050505] border-gray-800 text-gray-500 hover:border-gray-600'}`}
                    >
                      {len.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-xs font-medium text-gray-400">生成数量</label>
                  <span className="text-xs font-mono text-gray-300">{count} 条</span>
                </div>
                <div className="flex gap-2">
                  {[5, 6, 8, 10].map(num => (
                    <button
                      key={num}
                      onClick={() => setCount(num)}
                      className={`flex-1 py-1.5 text-xs rounded border transition-colors ${count === num ? 'bg-indigo-500/20 border-indigo-500/50 text-indigo-300' : 'bg-[#050505] border-gray-800 text-gray-500 hover:border-gray-600'}`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-gray-800 grid grid-cols-2 gap-4">
                <label className="flex items-center justify-between cursor-pointer group bg-[#050505] border border-gray-800 rounded-lg p-3 hover:border-gray-700 transition-colors">
                  <div className="flex flex-col">
                    <span className="text-xs font-medium text-gray-300">错别字与标点模拟</span>
                    <span className="text-[10px] text-gray-600">错字、漏字、混乱标点</span>
                  </div>
                  <div className="relative inline-flex items-center">
                    <input type="checkbox" checked={includeTypos} onChange={(e) => setIncludeTypos(e.target.checked)} className="sr-only peer" />
                    <div className="w-7 h-4 bg-gray-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-gray-400 peer-checked:after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-indigo-500"></div>
                  </div>
                </label>

                <label className="flex items-center justify-between cursor-pointer group bg-[#050505] border border-gray-800 rounded-lg p-3 hover:border-gray-700 transition-colors">
                  <div className="flex flex-col">
                    <span className="text-xs font-medium text-gray-300">方言模式</span>
                    <span className="text-[10px] text-gray-600">根据IP生成地域方言</span>
                  </div>
                  <div className="relative inline-flex items-center">
                    <input type="checkbox" checked={dialectMode} onChange={(e) => setDialectMode(e.target.checked)} className="sr-only peer" />
                    <div className="w-7 h-4 bg-gray-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-gray-400 peer-checked:after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-indigo-500"></div>
                  </div>
                </label>
              </div>

              {error && (
                <div className="flex items-start gap-2 text-red-400 bg-red-400/10 p-3 rounded-lg border border-red-400/20 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p>{error}</p>
                </div>
              )}

              <button
                onClick={handleGenerate}
                disabled={loading}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2.5 rounded-lg text-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_20px_rgba(79,70,229,0.3)] hover:shadow-[0_0_25px_rgba(79,70,229,0.5)]"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    正在注入灵魂...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    生成数字人评论
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Right Panel: Results */}
        <div className="lg:col-span-8 space-y-6">
          {/* Status Bar */}
          <div className="bg-[#111] border border-gray-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-sm">
            <div className="flex-1 min-w-[200px]">
              <h3 className="text-xs text-gray-500 uppercase tracking-wider mb-1">当前任务状态</h3>
              {result ? (
                <div className="text-sm text-gray-300">
                  <span className="text-indigo-400 font-medium">摘要：</span>{result.article_summary}
                </div>
              ) : (
                <div className="text-sm text-gray-600 italic">等待接收任务...</div>
              )}
            </div>
            {result && (
              <div className="flex gap-2">
                <button onClick={copyComments} className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-md text-xs transition-colors">
                  <Copy className="w-3.5 h-3.5" />
                  复制全部
                </button>
                <button onClick={copyJson} className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-md text-xs transition-colors">
                  <Download className="w-3.5 h-3.5" />
                  导出 JSON
                </button>
              </div>
            )}
          </div>

          {/* Comments Feed */}
          {result ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <MessageSquare className="w-4 h-4 text-gray-400" />
                <h3 className="text-sm font-medium text-gray-300">
                  生成的数字人评论 ({result.comments?.length || 0} 条)
                  {loading && <Loader2 className="w-3 h-3 animate-spin inline ml-2 text-indigo-400" />}
                </h3>
              </div>
              
              <div className="grid gap-4">
                {result.comments?.map((comment, idx) => (
                  <div key={comment.id || idx} className="bg-[#111] border border-gray-800 rounded-xl p-5 hover:border-gray-700 transition-colors group relative overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
                    {/* Decorative side accent */}
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-indigo-500/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                    
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gray-700 to-gray-900 flex items-center justify-center border border-gray-700">
                          <User className="w-4 h-4 text-gray-400" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm text-gray-200">{comment.persona?.name || '...'}</span>
                            {comment.persona?.background && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-800 text-gray-400 border border-gray-700">
                                {comment.persona.background}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-[11px] text-gray-500 mt-1">
                            {comment.persona?.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {comment.persona.location}</span>}
                            {comment.persona?.device && <span className="flex items-center gap-1"><Smartphone className="w-3 h-3" /> {comment.persona.device}</span>}
                          </div>
                        </div>
                      </div>
                      <div className="text-[10px] font-mono text-gray-600">#{idx + 1}</div>
                    </div>

                    <div className="pl-11">
                      <p className="text-sm text-gray-300 leading-relaxed mb-4 whitespace-pre-wrap">
                        {comment.comment_body || '...'}
                      </p>
                      
                      <div className="flex items-center gap-4 text-[11px]">
                        {comment.strategy && (
                          <div className="flex items-center gap-1.5 text-indigo-400/80 bg-indigo-500/10 px-2 py-1 rounded border border-indigo-500/20">
                            <Tag className="w-3 h-3" />
                            策略：{comment.strategy}
                          </div>
                        )}
                        {comment.soul_match && (
                          <div className="text-gray-500">
                            灵魂匹配度：<span className="text-amber-400/80">{comment.soul_match}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* JSON Output */}
              <div className="mt-8">
                <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <Terminal className="w-4 h-4" />
                  JSON Payload
                </h3>
                <div className="bg-[#050505] border border-gray-800 rounded-xl p-4 overflow-x-auto">
                  <pre className="text-[11px] font-mono text-gray-400">
                    {JSON.stringify(result, null, 2)}
                  </pre>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-64 border border-dashed border-gray-800 rounded-xl flex flex-col items-center justify-center text-gray-600 bg-[#111]/50">
              <MessageSquare className="w-8 h-8 mb-3 opacity-20" />
              <p className="text-sm">在左侧输入内容并点击生成</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
