export type ToolCategory = 'pdf' | 'imagenes' | 'datos';

export type ToolId =
  | 'home'
  | 'merge-pdf'
  | 'split-pdf'
  | 'organize-pdf'
  | 'pdf-to-img'
  | 'img-to-pdf'
  | 'compress-pdf'
  | 'watermark-pdf'
  | 'pdf-to-text'
  | 'pdf-metadata'
  | 'image-converter'
  | 'image-resizer'
  | 'data-converter'
  | 'markdown-converter'
  | 'zip-tool';

export interface ToolDefinition {
  id: Exclude<ToolId, 'home'>;
  name: string;
  shortDesc: string;
  category: ToolCategory;
  categoryLabel: string;
  formats: string;
  keywords: string[];
}

export const CATEGORY_LABELS: Record<ToolCategory, string> = {
  pdf: 'Herramientas PDF',
  imagenes: 'Imágenes',
  datos: 'Datos y archivos',
};

export const TOOLS: ToolDefinition[] = [
  {
    id: 'merge-pdf',
    name: 'Unir PDF',
    shortDesc: 'Combina varios documentos PDF en un solo archivo manteniendo el orden que elijas.',
    category: 'pdf',
    categoryLabel: 'PDF',
    formats: 'PDF → PDF',
    keywords: ['unir', 'combinar', 'juntar', 'merge', 'pdf'],
  },
  {
    id: 'split-pdf',
    name: 'Dividir PDF',
    shortDesc: 'Separa páginas por rangos personalizados, selección visual o archivos individuales en ZIP.',
    category: 'pdf',
    categoryLabel: 'PDF',
    formats: 'PDF → PDF / ZIP',
    keywords: ['dividir', 'separar', 'extraer', 'split', 'rangos', 'pdf'],
  },
  {
    id: 'organize-pdf',
    name: 'Organizar y rotar',
    shortDesc: 'Reordena, gira o elimina páginas viendo la vista previa real de cada hoja.',
    category: 'pdf',
    categoryLabel: 'PDF',
    formats: 'PDF → PDF',
    keywords: ['rotar', 'girar', 'ordenar', 'eliminar', 'borrar', 'paginas', 'pdf'],
  },
  {
    id: 'pdf-to-img',
    name: 'PDF a imágenes',
    shortDesc: 'Convierte cada página del documento en imágenes PNG, JPG o WebP de alta resolución.',
    category: 'pdf',
    categoryLabel: 'PDF',
    formats: 'PDF → PNG / JPG / WebP',
    keywords: ['pdf', 'imagen', 'jpg', 'png', 'webp', 'foto', 'convertir'],
  },
  {
    id: 'img-to-pdf',
    name: 'Imágenes a PDF',
    shortDesc: 'Crea un PDF limpio a partir de tus imágenes con tamaño de hoja, orientación y márgenes.',
    category: 'pdf',
    categoryLabel: 'PDF',
    formats: 'JPG / PNG / WebP → PDF',
    keywords: ['imagen', 'jpg', 'png', 'webp', 'a pdf', 'crear pdf'],
  },
  {
    id: 'compress-pdf',
    name: 'Comprimir PDF',
    shortDesc: 'Reduce el peso del archivo mediante optimización ligera o recompresión de páginas.',
    category: 'pdf',
    categoryLabel: 'PDF',
    formats: 'PDF → PDF más ligero',
    keywords: ['comprimir', 'reducir', 'peso', 'tamaño', 'optimizar', 'pdf'],
  },
  {
    id: 'watermark-pdf',
    name: 'Marca de agua y numeración',
    shortDesc: 'Estampa texto diagonal o personalizado y agrega números de página en todo el PDF.',
    category: 'pdf',
    categoryLabel: 'PDF',
    formats: 'PDF → PDF',
    keywords: ['marca de agua', 'watermark', 'numerar', 'paginas', 'sello', 'pdf'],
  },
  {
    id: 'pdf-to-text',
    name: 'Extraer texto',
    shortDesc: 'Obtén todo el texto seleccionable organizado por página para copiar o descargar en TXT/MD.',
    category: 'pdf',
    categoryLabel: 'PDF',
    formats: 'PDF → TXT / MD',
    keywords: ['texto', 'extraer', 'txt', 'markdown', 'leer', 'pdf'],
  },
  {
    id: 'pdf-metadata',
    name: 'Editar metadatos',
    shortDesc: 'Consulta, modifica o limpia el título, autor, asunto y palabras clave del documento.',
    category: 'pdf',
    categoryLabel: 'PDF',
    formats: 'PDF → PDF',
    keywords: ['metadatos', 'autor', 'titulo', 'privacidad', 'limpiar', 'pdf'],
  },
  {
    id: 'image-converter',
    name: 'Convertir imágenes',
    shortDesc: 'Transforma lotes de imágenes entre PNG, JPG y WebP ajustando calidad y fondo.',
    category: 'imagenes',
    categoryLabel: 'Imágenes',
    formats: 'PNG / JPG / WebP / GIF',
    keywords: ['convertir', 'imagen', 'png', 'jpg', 'jpeg', 'webp', 'lote'],
  },
  {
    id: 'image-resizer',
    name: 'Redimensionar imagen',
    shortDesc: 'Cambia el ancho, alto o porcentaje manteniendo la proporción o usando formatos estándar.',
    category: 'imagenes',
    categoryLabel: 'Imágenes',
    formats: 'PNG / JPG / WebP',
    keywords: ['redimensionar', 'escalar', 'tamaño', 'pixeles', 'resize', 'imagen'],
  },
  {
    id: 'data-converter',
    name: 'Datos: CSV, JSON y Excel',
    shortDesc: 'Convierte tablas entre CSV, JSON y Excel (.xlsx) con vista previa antes de descargar.',
    category: 'datos',
    categoryLabel: 'Datos',
    formats: 'CSV ↔ JSON ↔ XLSX',
    keywords: ['csv', 'json', 'excel', 'xlsx', 'tabla', 'datos', 'convertir'],
  },
  {
    id: 'markdown-converter',
    name: 'Markdown a HTML y PDF',
    shortDesc: 'Edita con vista previa instantánea, exporta HTML limpio o imprime directo a PDF.',
    category: 'datos',
    categoryLabel: 'Datos',
    formats: 'MD → HTML / PDF',
    keywords: ['markdown', 'md', 'html', 'pdf', 'documento', 'editor'],
  },
  {
    id: 'zip-tool',
    name: 'Comprimir y extraer ZIP',
    shortDesc: 'Agrupa varios archivos en un paquete ZIP o explora y extrae un ZIP existente.',
    category: 'datos',
    categoryLabel: 'Archivos',
    formats: 'Archivos ↔ ZIP',
    keywords: ['zip', 'comprimir', 'descomprimir', 'extraer', 'archivo'],
  },
];

export function getToolById(id: ToolId): ToolDefinition | undefined {
  if (id === 'home') return undefined;
  return TOOLS.find((t) => t.id === id);
}
