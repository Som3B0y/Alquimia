import { useState } from 'react';
import * as XLSX from 'xlsx';
import { Check, Copy, Download, RefreshCw } from 'lucide-react';
import { DropZone } from '../DropZone';
import { Notice } from '../Notice';
import { copyToClipboard, downloadBlob, downloadText, getExtension, stripExtension } from '../../utils/file';

type DataTarget = 'json' | 'csv' | 'xlsx';

export function DataConverterTool() {
  const [sourceName, setSourceName] = useState('datos');
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [target, setTarget] = useState<DataTarget>('json');
  const [prettyJson, setPrettyJson] = useState(true);
  const [csvDelimiter, setCsvDelimiter] = useState<',' | ';' | '\t'>(',');
  const [rawInput, setRawInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadRecords = (records: Record<string, unknown>[], name: string, defaultTarget: DataTarget) => {
    const colSet = new Set<string>();
    records.forEach((r) => Object.keys(r).forEach((k) => colSet.add(k)));
    setRows(records);
    setColumns(Array.from(colSet));
    setSourceName(stripExtension(name) || 'datos');
    setTarget(defaultTarget);
    setError(null);
    setSuccess(null);
  };

  const handleFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError(null);
    setSuccess(null);

    const ext = getExtension(f.name);
    try {
      if (ext === 'json') {
        const text = await f.text();
        const parsed = JSON.parse(text);
        const arr = Array.isArray(parsed) ? parsed : [parsed];
        if (!arr.length || typeof arr[0] !== 'object' || arr[0] === null) {
          throw new Error('El JSON debe ser un arreglo de objetos.');
        }
        loadRecords(arr as Record<string, unknown>[], f.name, 'csv');
      } else {
        const buf = await f.arrayBuffer();
        const wb = XLSX.read(buf, { type: 'array' });
        const sheetName = wb.SheetNames[0];
        if (!sheetName) throw new Error('El archivo no tiene hojas legibles.');
        const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[sheetName], {
          defval: '',
        });
        if (!json.length) throw new Error('No se encontraron filas de datos.');
        loadRecords(json, f.name, ext === 'csv' ? 'json' : 'csv');
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo interpretar el archivo seleccionado.'
      );
    }
  };

  const handleParseText = () => {
    const trimmed = rawInput.trim();
    if (!trimmed) return;
    setError(null);
    try {
      if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
        const parsed = JSON.parse(trimmed);
        const arr = Array.isArray(parsed) ? parsed : [parsed];
        loadRecords(arr as Record<string, unknown>[], 'datos-pegados', 'csv');
      } else {
        const wb = XLSX.read(trimmed, { type: 'string' });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
        if (!json.length) throw new Error('No se detectaron columnas o filas.');
        loadRecords(json, 'tabla-pegada', 'json');
      }
    } catch {
      setError('No se pudo leer el texto como JSON ni como CSV.');
    }
  };

  const buildOutputText = (): string => {
    if (target === 'json') {
      return JSON.stringify(rows, null, prettyJson ? 2 : 0);
    }
    const ws = XLSX.utils.json_to_sheet(rows);
    return XLSX.utils.sheet_to_csv(ws, { FS: csvDelimiter });
  };

  const handleDownload = () => {
    if (rows.length === 0) return;
    setSuccess(null);
    if (target === 'xlsx') {
      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Datos');
      const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      downloadBlob(
        new Blob([out], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        }),
        `${sourceName}.xlsx`
      );
      setSuccess(`Archivo Excel descargado (${rows.length} filas).`);
    } else if (target === 'json') {
      downloadText(buildOutputText(), `${sourceName}.json`, 'application/json;charset=utf-8');
      setSuccess(`Archivo JSON descargado (${rows.length} registros).`);
    } else {
      downloadText(buildOutputText(), `${sourceName}.csv`, 'text/csv;charset=utf-8');
      setSuccess(`Archivo CSV descargado (${rows.length} filas).`);
    }
  };

  const handleCopy = async () => {
    if (target === 'xlsx') return;
    const ok = await copyToClipboard(buildOutputText());
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  if (rows.length === 0) {
    return (
      <div className="space-y-5">
        <DropZone
          accept=".csv,.json,.xlsx,.xls,.tsv"
          title="Suelta un archivo CSV, JSON o Excel"
          subtitle="Convierte tablas entre CSV, JSON y XLSX directamente en tu navegador."
          buttonLabel="Elegir archivo"
          onFiles={handleFile}
        />

        <div className="rounded-xl border border-[#222229] bg-[#0e0e11] p-5">
          <label htmlFor="raw-data" className="block text-[13px] font-semibold text-[#f4f4f6]">
            O pega CSV o JSON directamente
          </label>
          <textarea
            id="raw-data"
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            placeholder={'nombre,ciudad,ventas\nAna,Madrid,1240\nLuis,CDMX,980'}
            className="mt-2 h-32 w-full rounded-lg border border-[#30303a] bg-[#141418] p-3 font-mono text-[12.5px] text-[#f4f4f6] focus:border-[#f05a3e] focus:outline-none"
          />
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={handleParseText}
              disabled={!rawInput.trim()}
              className="rounded-lg bg-[#f4f4f6] px-4 py-2 text-[13px] font-medium text-black transition-colors hover:bg-[#0e0e11] disabled:opacity-40"
            >
              Cargar tabla
            </button>
          </div>
        </div>

        {error && <Notice variant="error" message={error} />}
      </div>
    );
  }

  const previewRows = rows.slice(0, 40);

  return (
    <div className="space-y-5">
      <div className="overflow-hidden rounded-xl border border-[#222229] bg-[#0e0e11]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#222229] px-5 py-3.5">
          <div>
            <p className="text-[13.5px] font-semibold text-[#f4f4f6]">{sourceName}</p>
            <p className="font-mono text-[12px] text-[#9a9aa6] tabular-nums">
              {rows.length} filas · {columns.length} columnas
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg bg-[#16161b] p-1">
              {(['json', 'csv', 'xlsx'] as DataTarget[]).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setTarget(fmt)}
                  className={`rounded-md px-3 py-1 text-[12px] font-medium uppercase ${
                    target === fmt ? 'bg-[#26262e] text-[#f4f4f6]' : 'text-[#9a9aa6]'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>

            {target === 'json' && (
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] text-[#9a9aa6]">
                <input
                  type="checkbox"
                  checked={prettyJson}
                  onChange={(e) => setPrettyJson(e.target.checked)}
                  className="accent-[#f05a3e]"
                />
                <span>Con sangría</span>
              </label>
            )}

            {target === 'csv' && (
              <select
                value={csvDelimiter}
                onChange={(e) => setCsvDelimiter(e.target.value as ',' | ';' | '\t')}
                className="rounded-lg border border-[#30303a] bg-[#0e0e11] px-2.5 py-1.5 text-[12px] text-[#f4f4f6]"
                aria-label="Separador CSV"
              >
                <option value=",">Coma (,)</option>
                <option value=";">Punto y coma (;)</option>
                <option value={'\t'}>Tabulación</option>
              </select>
            )}

            {target !== 'xlsx' && (
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#222229] bg-[#0e0e11] px-3 py-1.5 text-[12px] font-medium text-[#f4f4f6] hover:bg-[#16161b] whitespace-nowrap"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#34c77b]" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Copiado' : 'Copiar'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#f05a3e] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#dc4a2f] whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Descargar {target.toUpperCase()}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setRows([]);
                setColumns([]);
                setRawInput('');
                setSuccess(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#9a9aa6] hover:bg-[#16161b] hover:text-[#f4f4f6]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Otro</span>
            </button>
          </div>
        </div>

        {target === 'xlsx' ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[12.5px] tabular-nums">
              <thead>
                <tr className="border-b border-[#222229] bg-[#141418]">
                  {columns.map((col) => (
                    <th key={col} className="whitespace-nowrap px-4 py-2.5 font-semibold text-[#f4f4f6]">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1f1f26]">
                {previewRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#141418]">
                    {columns.map((col) => (
                      <td key={col} className="max-w-[260px] truncate px-4 py-2 text-[#c4c4cf]">
                        {String(row[col] ?? '')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length > 40 && (
              <p className="border-t border-[#222229] px-5 py-2.5 text-[12px] text-[#787886]">
                Vista previa de las primeras 40 filas de {rows.length}. La descarga incluirá el archivo completo.
              </p>
            )}
          </div>
        ) : (
          <div className="p-5">
            <textarea
              readOnly
              value={buildOutputText()}
              className="h-[420px] w-full resize-y rounded-lg border border-[#222229] bg-[#141418] p-4 font-mono text-[12px] leading-relaxed text-[#f4f4f6] focus:outline-none"
            />
          </div>
        )}
      </div>

      {success && <Notice variant="success" message={success} />}
      {error && <Notice variant="error" message={error} />}
    </div>
  );
}
