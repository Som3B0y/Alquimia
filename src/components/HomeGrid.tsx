import { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { CATEGORY_LABELS, TOOLS, type ToolCategory, type ToolId } from '../types/tools';
import { ToolIcon } from './ToolIcon';

interface HomeGridProps {
  onSelectTool: (id: Exclude<ToolId, 'home'>) => void;
}

type FilterValue = 'all' | ToolCategory;

export function HomeGrid({ onSelectTool }: HomeGridProps) {
  const [filter, setFilter] = useState<FilterValue>('all');
  const [query, setQuery] = useState('');

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOLS.filter((tool) => {
      if (filter !== 'all' && tool.category !== filter) return false;
      if (!q) return true;
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.shortDesc.toLowerCase().includes(q) ||
        tool.formats.toLowerCase().includes(q) ||
        tool.keywords.some((k) => k.includes(q))
      );
    });
  }, [filter, query]);

  const sections: { key: ToolCategory; title: string }[] = [
    { key: 'pdf', title: CATEGORY_LABELS.pdf },
    { key: 'imagenes', title: CATEGORY_LABELS.imagenes },
    { key: 'datos', title: CATEGORY_LABELS.datos },
  ];

  const showGrouped = filter === 'all' && !query.trim();

  const renderCard = (tool: (typeof TOOLS)[number], includeCategory = false) => (
    <button
      key={tool.id}
      type="button"
      onClick={() => onSelectTool(tool.id)}
      className="group flex flex-col items-start rounded-xl border border-[#202027] bg-[#0e0e11] p-5 text-left transition-colors hover:border-[#34343f] hover:bg-[#131317] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f05a3e]"
    >
      <div className="flex w-full items-center justify-between gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#25252e] bg-[#16161b] text-[#e8e8ee] transition-colors group-hover:border-[#f05a3e]/40 group-hover:bg-[#24120f] group-hover:text-[#f05a3e]">
          <ToolIcon id={tool.id} className="h-[18px] w-[18px]" />
        </div>
        <ArrowRight className="h-4 w-4 text-[#4e4e5c] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#f05a3e]" />
      </div>
      <h3 className="mt-4 font-display text-[15px] font-semibold text-[#f4f4f6]">
        {tool.name}
      </h3>
      <p className="mt-1.5 flex-1 text-[13px] leading-relaxed text-[#9a9aa6]">
        {tool.shortDesc}
      </p>
      <div className="mt-4 flex w-full items-center justify-between border-t border-[#1c1c22] pt-3">
        <span className="font-mono text-[11.5px] text-[#787886]">
          {includeCategory ? `${tool.categoryLabel} · ${tool.formats}` : tool.formats}
        </span>
        <span className="text-[12px] font-medium text-[#f05a3e] opacity-90 transition-opacity group-hover:opacity-100 whitespace-nowrap">
          Abrir
        </span>
      </div>
    </button>
  );

  return (
    <div className="space-y-8">
      <div className="space-y-4 pb-1">
        <div className="space-y-2">
          <h1 className="max-w-2xl font-display text-[clamp(1.75rem,3vw,2.4rem)] font-bold tracking-tight text-[#f4f4f6]">
            Alquimia
          </h1>
          <p className="max-w-2xl text-[14.5px] leading-relaxed text-[#9a9aa6]">
            Herramientas PDF y convertidores minimalistas que transforman tus archivos
            directamente en tu navegador, sin subir nada a la nube.
          </p>
        </div>

        <div className="relative max-w-xl">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e6e7c]"
            strokeWidth={1.75}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar herramienta (ej. unir, jpg, csv, zip)…"
            aria-label="Buscar herramienta"
            className="w-full rounded-lg border border-[#24242c] bg-[#0e0e11] py-2.5 pl-10 pr-4 text-[13.5px] text-[#f4f4f6] placeholder:text-[#6e6e7c] transition-colors focus:border-[#f05a3e] focus:outline-none"
          />
        </div>

        <div
          role="tablist"
          aria-label="Filtrar herramientas por categoría"
          className="flex items-center gap-6 overflow-x-auto border-b border-[#1f1f26]"
        >
          {(
            [
              { id: 'all', label: 'Todas' },
              { id: 'pdf', label: 'PDF' },
              { id: 'imagenes', label: 'Imágenes' },
              { id: 'datos', label: 'Datos y ZIP' },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`relative pb-3 text-[13.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'text-[#f4f4f6]' : 'text-[#7f7f8d] hover:text-[#d0d0d8]'
                }`}
              >
                {tab.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#f05a3e]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {filteredTools.length === 0 ? (
        <div className="rounded-xl border border-[#202027] bg-[#0e0e11] px-6 py-14 text-center">
          <p className="text-[14px] font-medium text-[#f4f4f6]">
            No se encontraron herramientas para “{query}”.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setFilter('all');
            }}
            className="mt-3 text-[13px] font-medium text-[#f05a3e] hover:underline"
          >
            Mostrar todas las herramientas
          </button>
        </div>
      ) : showGrouped ? (
        <div className="space-y-10">
          {sections.map((section) => {
            const group = filteredTools.filter((t) => t.category === section.key);
            if (group.length === 0) return null;
            return (
              <section key={section.key} className="space-y-4">
                <div className="flex items-baseline justify-between">
                  <h2 className="font-display text-[16px] font-semibold text-[#f4f4f6]">
                    {section.title}
                  </h2>
                  <span className="font-mono text-[12px] text-[#787886] tabular-nums">
                    {group.length} {group.length === 1 ? 'herramienta' : 'herramientas'}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {group.map((tool) => renderCard(tool, false))}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredTools.map((tool) => renderCard(tool, true))}
        </div>
      )}
    </div>
  );
}
