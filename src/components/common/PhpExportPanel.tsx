import React, { useEffect, useState } from 'react';
import { Download, FileCode2, FolderOpen, Copy, Check } from 'lucide-react';

interface ExportFileItem {
  path: string;
  size: number;
  group: string;
}

export function PhpExportPanel() {
  const [files, setFiles] = useState<ExportFileItem[]>([]);
  const [selectedPath, setSelectedPath] = useState<string>('');
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch('/api/export/files')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.files) && data.files.length > 0) {
          setFiles(data.files);
          const sql = data.files.find((f: ExportFileItem) => f.path.endsWith('database.sql'));
          const first = sql ? sql.path : data.files[0].path;
          loadFile(first);
        }
      })
      .catch(() => {
        setFiles([]);
      });
  }, []);

  const loadFile = (filePath: string) => {
    setSelectedPath(filePath);
    setLoading(true);
    setCopied(false);
    fetch(`/api/export/file?path=${encodeURIComponent(filePath)}`)
      .then((r) => r.json())
      .then((data) => {
        setContent(typeof data.content === 'string' ? data.content : 'Unable to load file.');
      })
      .catch(() => setContent('Error fetching file content.'))
      .finally(() => setLoading(false));
  };

  const handleCopy = () => {
    if (!content) return;
    navigator.clipboard?.writeText(content).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-[#142B4A] dark:text-white flex items-center gap-2">
            <FolderOpen className="w-4 h-4 text-[#14B8A6]" />
            PHP 8+, MySQL & XAMPP Source Package
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Inspect or download production PHP backend files, 16-table <span className="font-mono">database.sql</span>, and deployment guides.
          </p>
        </div>
        {selectedPath && (
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 hover:border-[#14B8A6]"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <a
              href={`/api/export/download?path=${encodeURIComponent(selectedPath)}`}
              className="px-3 py-1.5 rounded-lg bg-[#142B4A] dark:bg-[#14B8A6] text-white dark:text-[#0B192C] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Download File
            </a>
          </div>
        )}
      </div>
      <div className="grid lg:grid-cols-12 min-h-[420px]">
        <div className="lg:col-span-4 border-r border-slate-200 dark:border-slate-800 max-h-[520px] overflow-y-auto p-3 space-y-1">
          {files.length === 0 ? (
            <p className="text-xs text-slate-500 p-3">No backend export files detected yet.</p>
          ) : (
            files.map((f) => (
              <button
                key={f.path}
                onClick={() => loadFile(f.path)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors flex items-center justify-between gap-2 ${
                  selectedPath === f.path
                    ? 'bg-[#142B4A] text-white dark:bg-[#14B8A6]/20 dark:text-[#2DD4BF] font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span className="inline-flex items-center gap-2 truncate font-mono">
                  <FileCode2 className="w-3.5 h-3.5 shrink-0 opacity-75" />
                  <span className="truncate">{f.path}</span>
                </span>
                <span className="text-[10px] opacity-70 tabular-nums shrink-0">{Math.max(1, Math.round(f.size / 1024))} KB</span>
              </button>
            ))
          )}
        </div>
        <div className="lg:col-span-8 bg-[#0F172A] text-slate-100 max-h-[520px] overflow-auto">
          {loading ? (
            <p className="p-6 text-xs text-slate-400">Loading source file...</p>
          ) : (
            <pre className="p-5 text-xs font-mono leading-relaxed whitespace-pre">{content}</pre>
          )}
        </div>
      </div>
    </div>
  );
}
