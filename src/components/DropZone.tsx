import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';

interface DropZoneProps {
  accept: string;
  multiple?: boolean;
  title: string;
  subtitle: string;
  buttonLabel?: string;
  compact?: boolean;
  onFiles: (files: File[]) => void;
}

export function DropZone({
  accept,
  multiple = false,
  title,
  subtitle,
  buttonLabel = 'Seleccionar archivos',
  compact = false,
  onFiles,
}: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    onFiles(multiple ? files : [files[0]]);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target || !e.currentTarget.contains(e.relatedTarget as Node)) {
          setDragging(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      className={`group flex w-full flex-col items-center justify-center rounded-xl border border-dashed text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f05a3e] ${
        compact ? 'px-6 py-7' : 'px-8 py-14'
      } ${
        dragging
          ? 'border-[#f05a3e] bg-[#21110e]'
          : 'border-[#2f2f38] bg-[#0e0e11] hover:border-[#f05a3e]/70 hover:bg-[#131317]'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <div
        className={`flex items-center justify-center rounded-lg border transition-colors ${
          compact ? 'mb-3 h-10 w-10' : 'mb-4 h-12 w-12'
        } ${
          dragging
            ? 'border-[#f05a3e]/40 bg-[#2a1410] text-[#f05a3e]'
            : 'border-[#26262e] bg-[#16161b] text-[#9a9aa6] group-hover:border-[#f05a3e]/35 group-hover:text-[#f05a3e]'
        }`}
      >
        <Upload className={compact ? 'h-4 w-4' : 'h-5 w-5'} strokeWidth={1.75} />
      </div>
      <p className="font-display text-[15px] font-semibold text-[#f4f4f6]">{title}</p>
      <p className="mt-1 max-w-md text-[13px] text-[#9a9aa6]">{subtitle}</p>
      <span className="mt-5 inline-flex items-center rounded-lg bg-[#f05a3e] px-5 py-2 text-[13px] font-medium text-white transition-colors group-hover:bg-[#dc4a2f] whitespace-nowrap">
        {buttonLabel}
      </span>
    </div>
  );
}
