import { useState } from 'react';
import JSZip from 'jszip';
import { Archive, Download, File as FileIcon, Loader2, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { DropZone } from '../DropZone';
import { Notice } from '../Notice';
import { downloadBlob, formatBytes, stripExtension, uid } from '../../utils/file';

type ZipMode = 'create' | 'extract';

interface ExtractedEntry {
  path: string;
  size: number;
  entry: JSZip.JSZipObject;
}

export function ZipTool() {
  const [mode, setMode] = useState<ZipMode>('create');

  // Create state
  const [filesToZip, setFilesToZip] = useState<{ id: string; file: File }[]>([]);
  const [zipName, setZipName] = useState('archivo-comprimido.zip');

  // Extract state
  const [archiveFile, setArchiveFile] = useState<File | null>(null);
  const [entries, setEntries] = useState<ExtractedEntry[]>([]);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleAddFiles = (files: File[]) => {
    setError(null);
    setSuccess(null);
    setFilesToZip((prev) => [...prev, ...files.map((file) => ({ id: uid('zf'), file }))]);
  };

  const handleCreateZip = async () => {
    if (filesToZip.length === 0) return;
    setBusy(true);
    setError(null);
    setSuccess(null);

    try {
      const zip = new JSZip();
      for (const item of filesToZip) {
        zip.file(item.file.name, item.file);
      }
      const blob = await zip.generateAsync({
        type: 'blob',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 },
      });
      const finalName = zipName.trim().toLowerCase().endsWith('.zip')
        ? zipName.trim()
        : `${zipName.trim() || 'archivo'}.zip`;
      downloadBlob(blob, finalName);
      setSuccess(
        `ZIP creado con ${filesToZip.length} ${filesToZip.length === 1 ? 'archivo' : 'archivos'} (${formatBytes(blob.size)}).`
      );
    } catch {
      setError('No se pudo crear el archivo ZIP.');
    } finally {
      setBusy(false);
    }
  };

  const handleOpenZip = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError(null);
    setSuccess(null);
    setBusy(true);

    try {
      const zip = await JSZip.loadAsync(await f.arrayBuffer());
      const list: ExtractedEntry[] = [];
      zip.forEach((relativePath, entry) => {
        if (!entry.dir) {
          // JSZip stores uncompressed size under _data if available
          const rawSize = (entry as unknown as { _data?: { uncompressedSize?: number } })._data
            ?.uncompressedSize;
          list.push({
            path: relativePath,
            size: typeof rawSize === 'number' ? rawSize : 0,
            entry,
          });
        }
      });
      setArchiveFile(f);
      setEntries(list);
      setZipName(stripExtension(f.name));
    } catch {
      setArchiveFile(null);
      setEntries([]);
      setError('No se pudo abrir este archivo ZIP. Verifica que no esté dañado o cifrado.');
    } finally {
      setBusy(false);
    }
  };

  const handleExtractOne = async (item: ExtractedEntry) => {
    try {
      const blob = await item.entry.async('blob');
      const filename = item.path.split('/').pop() || item.path;
      downloadBlob(blob, filename);
    } catch {
      setError(`No se pudo extraer ${item.path}.`);
    }
  };

  const totalRawBytes = filesToZip.reduce((acc, i) => acc + i.file.size, 0);

  return (
    <div className="space-y-5">
      <div className="inline-flex rounded-lg bg-[#16161b] p-1">
        <button
          type="button"
          onClick={() => {
            setMode('create');
            setError(null);
            setSuccess(null);
          }}
          className={`rounded-md px-4 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
            mode === 'create'
              ? 'bg-[#26262e] text-[#f4f4f6]'
              : 'text-[#9a9aa6] hover:text-[#f4f4f6]'
          }`}
        >
          Crear ZIP
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('extract');
            setError(null);
            setSuccess(null);
          }}
          className={`rounded-md px-4 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
            mode === 'extract'
              ? 'bg-[#26262e] text-[#f4f4f6]'
              : 'text-[#9a9aa6] hover:text-[#f4f4f6]'
          }`}
        >
          Extraer ZIP
        </button>
      </div>

      {mode === 'create' ? (
        filesToZip.length === 0 ? (
          <DropZone
            accept="*"
            multiple
            title="Arrastra los archivos que quieres empaquetar"
            subtitle="Agrupa documentos, imágenes o carpetas sueltas en un único archivo ZIP comprimido."
            buttonLabel="Elegir archivos"
            onFiles={handleAddFiles}
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
            <div className="overflow-hidden rounded-xl border border-[#222229] bg-[#0e0e11]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#222229] px-5 py-3.5">
                <p className="text-[13px] text-[#9a9aa6] tabular-nums">
                  <span className="font-semibold text-[#f4f4f6]">
                    {filesToZip.length} {filesToZip.length === 1 ? 'archivo' : 'archivos'}
                  </span>{' '}
                  · {formatBytes(totalRawBytes)} sin comprimir
                </p>
                <div className="flex items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#222229] bg-[#0e0e11] px-3 py-1.5 text-[12px] font-medium text-[#f4f4f6] hover:bg-[#16161b] whitespace-nowrap">
                    <Plus className="h-3.5 w-3.5" />
                    <span>Añadir más</span>
                    <input
                      type="file"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files) handleAddFiles(Array.from(e.target.files));
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setFilesToZip([]);
                      setSuccess(null);
                    }}
                    className="rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#9a9aa6] hover:bg-[#16161b] hover:text-[#f26b6b]"
                  >
                    Vaciar
                  </button>
                </div>
              </div>
              <ul className="divide-y divide-[#1f1f26]">
                {filesToZip.map((item) => (
                  <li key={item.id} className="flex items-center gap-3 px-5 py-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#16161b] text-[#9a9aa6]">
                      <FileIcon className="h-4 w-4" strokeWidth={1.75} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-medium text-[#f4f4f6]">
                        {item.file.name}
                      </p>
                      <p className="font-mono text-[11.5px] text-[#9a9aa6] tabular-nums">
                        {formatBytes(item.file.size)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFilesToZip((prev) => prev.filter((x) => x.id !== item.id))}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-[#9a9aa6] hover:bg-[#261212] hover:text-[#f26b6b]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <aside className="space-y-4 rounded-xl border border-[#222229] bg-[#0e0e11] p-5">
              <h2 className="font-display text-[15px] font-semibold text-[#f4f4f6]">
                Paquete ZIP
              </h2>
              <div>
                <label htmlFor="zip-name" className="block text-[12.5px] font-medium text-[#f4f4f6]">
                  Nombre del archivo
                </label>
                <input
                  id="zip-name"
                  type="text"
                  value={zipName}
                  onChange={(e) => setZipName(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#30303a] px-3 py-2 text-[13px] text-[#f4f4f6] focus:border-[#f05a3e] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleCreateZip}
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#f05a3e] px-4 py-2.5 text-[13.5px] font-medium text-white hover:bg-[#dc4a2f] disabled:opacity-50"
              >
                {busy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Comprimiendo…</span>
                  </>
                ) : (
                  <>
                    <Archive className="h-4 w-4" />
                    <span>Crear y descargar ZIP</span>
                  </>
                )}
              </button>
            </aside>
          </div>
        )
      ) : !archiveFile ? (
        <DropZone
          accept=".zip,application/zip"
          title="Suelta un archivo ZIP para explorar su contenido"
          subtitle="Visualiza la lista de archivos y descarga únicamente los que necesites."
          buttonLabel={busy ? 'Abriendo…' : 'Elegir archivo ZIP'}
          onFiles={handleOpenZip}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#222229] bg-[#0e0e11]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#222229] px-5 py-3.5">
            <div>
              <p className="text-[13.5px] font-semibold text-[#f4f4f6]">{archiveFile.name}</p>
              <p className="font-mono text-[12px] text-[#9a9aa6] tabular-nums">
                {entries.length} {entries.length === 1 ? 'archivo' : 'archivos'} ·{' '}
                {formatBytes(archiveFile.size)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setArchiveFile(null);
                setEntries([]);
                setError(null);
                setSuccess(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#9a9aa6] hover:bg-[#16161b] hover:text-[#f4f4f6]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Abrir otro ZIP</span>
            </button>
          </div>

          <ul className="divide-y divide-[#1f1f26]">
            {entries.length === 0 ? (
              <li className="px-5 py-10 text-center text-[13px] text-[#9a9aa6]">
                Este archivo ZIP no contiene archivos.
              </li>
            ) : (
              entries.map((item) => (
                <li key={item.path} className="flex items-center gap-3 px-5 py-3">
                  <FileIcon className="h-4 w-4 shrink-0 text-[#9a9aa6]" strokeWidth={1.75} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-[12.5px] text-[#f4f4f6]">{item.path}</p>
                    {item.size > 0 && (
                      <p className="font-mono text-[11px] text-[#787886] tabular-nums">
                        {formatBytes(item.size)}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleExtractOne(item)}
                    className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-[#222229] px-3 text-[12px] font-medium text-[#f4f4f6] hover:bg-[#16161b]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Extraer</span>
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      )}

      {error && <Notice variant="error" message={error} />}
      {success && <Notice variant="success" message={success} />}
    </div>
  );
}
