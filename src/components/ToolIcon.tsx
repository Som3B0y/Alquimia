import {
  Archive,
  ArrowLeftRight,
  Combine,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileType2,
  Image as ImageIcon,
  Info,
  Minimize2,
  MoveDiagonal2,
  Scissors,
  SlidersHorizontal,
  Stamp,
  Type,
} from 'lucide-react';
import type { ToolId } from '../types/tools';

interface ToolIconProps {
  id: Exclude<ToolId, 'home'>;
  className?: string;
}

export function ToolIcon({ id, className = 'h-4 w-4' }: ToolIconProps) {
  const props = { className, strokeWidth: 1.75 };
  switch (id) {
    case 'merge-pdf':
      return <Combine {...props} />;
    case 'split-pdf':
      return <Scissors {...props} />;
    case 'organize-pdf':
      return <SlidersHorizontal {...props} />;
    case 'pdf-to-img':
      return <FileImage {...props} />;
    case 'img-to-pdf':
      return <ImageIcon {...props} />;
    case 'compress-pdf':
      return <Minimize2 {...props} />;
    case 'watermark-pdf':
      return <Stamp {...props} />;
    case 'pdf-to-text':
      return <Type {...props} />;
    case 'pdf-metadata':
      return <Info {...props} />;
    case 'image-converter':
      return <ArrowLeftRight {...props} />;
    case 'image-resizer':
      return <MoveDiagonal2 {...props} />;
    case 'data-converter':
      return <FileSpreadsheet {...props} />;
    case 'markdown-converter':
      return <FileType2 {...props} />;
    case 'zip-tool':
      return <Archive {...props} />;
    default:
      return <FileText {...props} />;
  }
}
