 "use client";

import { useCallback, useRef, useState } from "react";
import { upload } from "@vercel/blob/client";
import { CloudUpload, FileImage, FileVideo, FileText, Link2, Copy, Check, X, UploadCloud, ShieldCheck, Zap, FolderOpen } from "lucide-react";

type Uploaded = { url: string; pathname: string; contentType?: string; downloadUrl?: string };
const MAX_SIZE = 500 * 1024 * 1024;
const ACCEPT = "image/*,video/*,.pdf,.txt,.zip,.rar,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.mp3,.wav,.apk";

function prettySize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
function kind(file: File) {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("video/")) return "video";
  return "file";
}

export default function Home() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [results, setResults] = useState<Uploaded[]>([]);
  const [copied, setCopied] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);

  const addFiles = useCallback((incoming: FileList | File[]) => {
    setError("");
    const list = Array.from(incoming);
    const valid = list.filter(f => {
      if (f.size > MAX_SIZE) { setError(`${f.name}: ukuran melebihi batas 500 MB.`); return false; }
      return true;
    });
    setFiles(prev => [...prev, ...valid].slice(0, 10));
  }, []);

  const removeFile = (index: number) => setFiles(prev => prev.filter((_, i) => i !== index));

  async function startUpload() {
    if (!files.length || busy) return;
    setBusy(true); setError(""); setProgress(0);
    const uploaded: Uploaded[] = [];
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const safeName = file.name.replace(/[^\w.\-() ]/g, "_");
        const blob = await upload(`${Date.now()}-${safeName}`, file, {
          access: "public",
          handleUploadUrl: "/api/upload",
          onUploadProgress: (event) => {
            const overall = Math.round(((i + event.percentage / 100) / files.length) * 100);
            setProgress(overall);
          }
        });
        uploaded.push({ url: blob.url, pathname: blob.pathname, contentType: file.type, downloadUrl: blob.downloadUrl });
      }
      setResults(prev => [...uploaded, ...prev]);
      setFiles([]);
      setProgress(100);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload gagal. Periksa konfigurasi Vercel Blob.");
    } finally {
      setBusy(false);
    }
  }

  async function copyLink(url: string, index: number) {
    try { await navigator.clipboard.writeText(url); setCopied(index); setTimeout(() => setCopied(null), 1800); }
    catch { setError("Tidak dapat menyalin link. Salin URL secara manual."); }
  }

  return (
    <main className="shell">
      <nav className="nav">
        <a className="brand" href="#"><span className="brand-icon"><CloudUpload size={21}/></span>file<span>link</span></a>
        <div className="nav-tag"><span className="live-dot"/> CLOUD STORAGE</div>
      </nav>

      <section className="hero">
        <div className="eyebrow"><span/> SIMPLE FILE SHARING</div>
        <h1>Upload sekali.<br/><span>Bagikan di mana saja.</span></h1>
        <p className="subtitle">Simpan foto, video, dan berbagai file ke cloud. Dapatkan link langsung untuk dibagikan.</p>
      </section>

      <section className="upload-card">
        <div className={`dropzone ${dragging ? "dragging" : ""}`}
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={e => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }}>
          <input ref={inputRef} type="file" multiple accept={ACCEPT} hidden onChange={e => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }}/>
          <div className="upload-icon"><UploadCloud size={31}/></div>
          <h2>Letakkan file di sini</h2>
          <p>atau pilih file dari perangkat kamu</p>
          <button className="choose-btn" onClick={() => inputRef.current?.click()}><FolderOpen size={17}/> Pilih File</button>
          <div className="limits">Maks. 10 file sekaligus <span>•</span> 500 MB per file</div>
        </div>

        <div className="supported">
          <span><FileImage size={15}/> FOTO</span><span><FileVideo size={15}/> VIDEO</span><span><FileText size={15}/> DOKUMEN & LAINNYA</span>
        </div>

        {files.length > 0 && <div className="queue">
          <div className="section-heading"><b>File dipilih</b><span>{files.length} file</span></div>
          {files.map((file, i) => <div className="file-row" key={`${file.name}-${i}`}>
            <div className="file-type">{kind(file) === "image" ? <FileImage/> : kind(file) === "video" ? <FileVideo/> : <FileText/>}</div>
            <div className="file-info"><b>{file.name}</b><small>{prettySize(file.size)}</small></div>
            <button className="remove" onClick={() => removeFile(i)} disabled={busy}><X size={17}/></button>
          </div>)}
          {busy && <div className="progress-wrap"><div className="progress-label"><span>Mengunggah file...</span><b>{progress}%</b></div><div className="progress"><i style={{width: `${progress}%`}}/></div></div>}
          <button className="upload-btn" onClick={startUpload} disabled={busy}>{busy ? "Sedang mengunggah..." : <><CloudUpload size={18}/> Upload {files.length} File</>}</button>
        </div>}

        {error && <div className="error">{error}</div>}
      </section>

      {results.length > 0 && <section className="results">
        <div className="section-heading"><h2>Link berhasil dibuat</h2><span>{results.length} file</span></div>
        {results.map((item, i) => <div className="result-row" key={item.url}>
          <div className="result-symbol">{item.contentType?.startsWith("image/") ? <FileImage/> : item.contentType?.startsWith("video/") ? <FileVideo/> : <FileText/>}</div>
          <div className="result-info"><b>{item.pathname.split("/").pop()}</b><a href={item.url} target="_blank" rel="noreferrer">{item.url}</a></div>
          <button className="copy-btn" onClick={() => copyLink(item.url, i)}>{copied === i ? <Check size={16}/> : <Copy size={16}/>} {copied === i ? "Tersalin" : "Copy"}</button>
        </div>)}
      </section>}

      <section className="benefits">
        <div><ShieldCheck/><b>Link publik</b><small>Bagikan file dengan mudah</small></div>
        <div><Zap/><b>Upload praktis</b><small>Langsung dari browser</small></div>
        <div><Link2/><b>URL langsung</b><small>Bisa dibuka dari perangkat lain</small></div>
      </section>
      <footer>© {new Date().getFullYear()} FileLink <span>•</span> Powered by Vercel Blob</footer>
    </main>
  );
}
