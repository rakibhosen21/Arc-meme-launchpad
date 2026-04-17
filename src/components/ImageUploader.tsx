import { useRef, useState, useCallback } from 'react';
import { Upload, Loader2, ImageIcon, X, Link as LinkIcon } from 'lucide-react';
import { hasIpfsUpload, uploadToIPFS, resolveImageURI } from '../lib/ipfs';
import { cn } from '../lib/utils';

interface Props {
  value: string;
  onChange: (uri: string) => void;
}

type Mode = 'upload' | 'url';

export default function ImageUploader({ value, onChange }: Props) {
  const [mode, setMode] = useState<Mode>(hasIpfsUpload() ? 'upload' : 'url');
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    setError(null);
    if (!file.type.startsWith('image/')) {
      setError('Images only.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Max 5 MB.');
      return;
    }
    try {
      setUploading(true);
      const url = await uploadToIPFS(file);
      onChange(url);
    } catch (e: any) {
      setError(e?.message ?? 'Upload failed');
    } finally {
      setUploading(false);
    }
  }, [onChange]);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-[10px] font-mono text-arc-muted uppercase tracking-widest">Image</label>
        {hasIpfsUpload() && (
          <div className="flex gap-1 text-[10px] font-mono">
            <button
              type="button"
              onClick={() => setMode('upload')}
              className={cn('px-2 py-0.5 rounded', mode === 'upload' ? 'bg-arc-primary text-arc-bg' : 'text-arc-muted hover:text-arc-text')}
            >UPLOAD</button>
            <button
              type="button"
              onClick={() => setMode('url')}
              className={cn('px-2 py-0.5 rounded', mode === 'url' ? 'bg-arc-primary text-arc-bg' : 'text-arc-muted hover:text-arc-text')}
            >URL</button>
          </div>
        )}
      </div>

      {mode === 'upload' ? (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className={cn(
            'relative aspect-video rounded-xl border border-dashed border-arc-border bg-arc-bg/50 overflow-hidden cursor-pointer transition-colors',
            dragging && 'border-arc-primary bg-arc-primary/5',
            value && 'border-solid border-arc-border'
          )}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
          />
          {value ? (
            <>
              <img src={resolveImageURI(value)} alt="preview" className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onChange(''); }}
                className="absolute top-2 right-2 p-1 bg-black/60 rounded-full hover:bg-arc-danger text-white"
              ><X className="w-3 h-3" /></button>
            </>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-arc-muted gap-2">
              {uploading ? (
                <>
                  <Loader2 className="w-6 h-6 animate-spin text-arc-primary" />
                  <span className="text-xs font-mono">Pinning to IPFS…</span>
                </>
              ) : (
                <>
                  <ImageIcon className="w-6 h-6" />
                  <span className="text-xs font-mono">Drop or click to upload</span>
                  <span className="text-[10px] font-mono opacity-60">PNG / JPG / GIF — 5 MB max</span>
                </>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="relative">
          <input
            type="text"
            placeholder="https:// or ipfs://"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full bg-arc-bg border border-arc-border rounded-lg pl-8 pr-3 py-2 text-sm focus:outline-none focus:border-arc-accent transition-colors"
          />
          <LinkIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-arc-muted" />
        </div>
      )}

      {!hasIpfsUpload() && (
        <p className="text-[10px] text-arc-muted font-mono">
          Set <code className="text-arc-accent">VITE_PINATA_JWT</code> in <code>.env.local</code> to enable IPFS upload.
        </p>
      )}
      {error && <p className="text-[10px] text-arc-danger font-mono">{error}</p>}
    </div>
  );
}
