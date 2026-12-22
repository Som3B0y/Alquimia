/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { ArrowLeft, ChevronRight, LayoutGrid, Menu, ShieldCheck, X } from 'lucide-react';
import { CATEGORY_LABELS, getToolById, TOOLS, type ToolCategory, type ToolId } from './types/tools';
import { HomeGrid } from './components/HomeGrid';
import { ToolIcon } from './components/ToolIcon';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { MergePdfTool } from './components/tools/MergePdfTool';
import { SplitPdfTool } from './components/tools/SplitPdfTool';
import { OrganizePdfTool } from './components/tools/OrganizePdfTool';
import { PdfToImageTool } from './components/tools/PdfToImageTool';
import { ImageToPdfTool } from './components/tools/ImageToPdfTool';
import { CompressPdfTool } from './components/tools/CompressPdfTool';
import { WatermarkPdfTool } from './components/tools/WatermarkPdfTool';
import { PdfToTextTool } from './components/tools/PdfToTextTool';
import { PdfMetadataTool } from './components/tools/PdfMetadataTool';
import { ImageConverterTool } from './components/tools/ImageConverterTool';
import { ImageResizerTool } from './components/tools/ImageResizerTool';
import { DataConverterTool } from './components/tools/DataConverterTool';
import { MarkdownConverterTool } from './components/tools/MarkdownConverterTool';
import { ZipTool } from './components/tools/ZipTool';

const SIDEBAR_GROUPS: ToolCategory[] = ['pdf', 'imagenes', 'datos'];
const ALQUIMIA_ICON_SRC = '/pwa-192x192.png';

function renderActiveTool(id: Exclude<ToolId, 'home'>) {
  switch (id) {
    case 'merge-pdf':
      return <MergePdfTool />;
    case 'split-pdf':
      return <SplitPdfTool />;
    case 'organize-pdf':
      return <OrganizePdfTool />;
    case 'pdf-to-img':
      return <PdfToImageTool />;
    case 'img-to-pdf':
      return <ImageToPdfTool />;
    case 'compress-pdf':
      return <CompressPdfTool />;
    case 'watermark-pdf':
      return <WatermarkPdfTool />;
    case 'pdf-to-text':
      return <PdfToTextTool />;
    case 'pdf-metadata':
      return <PdfMetadataTool />;
    case 'image-converter':
      return <ImageConverterTool />;
    case 'image-resizer':
      return <ImageResizerTool />;
    case 'data-converter':
      return <DataConverterTool />;
    case 'markdown-converter':
      return <MarkdownConverterTool />;
    case 'zip-tool':
      return <ZipTool />;
  }
}

export default function App() {
  const [activeToolId, setActiveToolId] = useState<ToolId>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeTool = getToolById(activeToolId);

  const navigateTo = (id: ToolId) => {
    setActiveToolId(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0a0a0c]">
      <div className="flex h-15 items-center justify-between border-b border-[#1c1c22] px-5">
        <button
          type="button"
          onClick={() => navigateTo('home')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
        >
          <img
            src={ALQUIMIA_ICON_SRC}
            alt="Ícono de Alquimia"
            referrerPolicy="no-referrer"
            className="h-7 w-7 rounded-md bg-black object-cover"
          />
          <span className="font-display text-[17px] font-bold tracking-tight text-[#f4f4f6]">
            Alquimia
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Cerrar menú"
          className="flex h-8 w-8 items-center justify-center rounded-md text-[#9a9aa6] hover:bg-[#19191f] hover:text-[#f4f4f6] lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4" aria-label="Herramientas">
        <div>
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors whitespace-nowrap ${
              activeToolId === 'home'
                ? 'bg-[#19191f] text-[#f4f4f6]'
                : 'text-[#9a9aa6] hover:bg-[#141418] hover:text-[#f4f4f6]'
            }`}
          >
            <LayoutGrid
              className={`h-4 w-4 shrink-0 ${activeToolId === 'home' ? 'text-[#f05a3e]' : ''}`}
              strokeWidth={1.75}
            />
            <span>Todas las herramientas</span>
          </button>
        </div>

        {SIDEBAR_GROUPS.map((groupKey) => {
          const items = TOOLS.filter((t) => t.category === groupKey);
          return (
            <div key={groupKey}>
              <p className="mb-1.5 px-3 text-[11.5px] font-semibold text-[#666674]">
                {CATEGORY_LABELS[groupKey]}
              </p>
              <ul className="space-y-0.5">
                {items.map((tool) => {
                  const isActive = activeToolId === tool.id;
                  return (
                    <li key={tool.id}>
                      <button
                        type="button"
                        onClick={() => navigateTo(tool.id)}
                        className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] transition-colors whitespace-nowrap ${
                          isActive
                            ? 'bg-[#19191f] font-medium text-[#f4f4f6]'
                            : 'text-[#9a9aa6] hover:bg-[#141418] hover:text-[#f4f4f6]'
                        }`}
                      >
                        <ToolIcon
                          id={tool.id}
                          className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#f05a3e]' : ''}`}
                        />
                        <span className="truncate">{tool.name}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="space-y-3 border-t border-[#1c1c22] px-4 py-3.5">
        <PWAInstallButton variant="sidebar" />
        <div className="flex items-start gap-2 px-1 text-[12px] leading-snug text-[#8a8a96]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#34c77b]" strokeWidth={1.75} />
          <span>Procesamiento local. Tus archivos no salen de este dispositivo.</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-black text-[#f4f4f6]">
      {/* Desktop Sidebar */}
      <aside className="no-print sticky top-0 hidden h-screen w-[256px] shrink-0 border-r border-[#1c1c22] lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 h-full w-[280px] max-w-[85vw] border-r border-[#1c1c22] bg-[#0a0a0c]">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-15 items-center justify-between gap-4 border-b border-[#1c1c22] bg-black/90 px-4 backdrop-blur-xs sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5 text-[13px]">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menú de herramientas"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#24242c] bg-[#0e0e11] text-[#c4c4cf] hover:bg-[#19191f] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => navigateTo('home')}
              className={`whitespace-nowrap shrink-0 transition-colors ${
                activeTool ? 'text-[#8a8a96] hover:text-[#f4f4f6]' : 'font-semibold text-[#f4f4f6]'
              }`}
            >
              Inicio
            </button>
            {activeTool && (
              <>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#4e4e5c]" />
                <span className="hidden text-[#8a8a96] whitespace-nowrap sm:inline">
                  {CATEGORY_LABELS[activeTool.category]}
                </span>
                <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-[#4e4e5c] sm:inline" />
                <span className="truncate font-semibold text-[#f4f4f6]">{activeTool.name}</span>
              </>
            )}
          </div>

          {activeTool ? (
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#24242c] bg-[#0e0e11] px-3 py-1.5 text-[12.5px] font-medium text-[#f4f4f6] transition-colors hover:bg-[#19191f] whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Ver todas</span>
              <span className="sm:hidden">Volver</span>
            </button>
          ) : (
            <PWAInstallButton variant="header" />
          )}
        </header>

        <main className="mx-auto w-full max-w-[1220px] flex-1 px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
          {activeTool ? (
            <div className="space-y-6">
              <div className="no-print flex flex-wrap items-end justify-between gap-4 border-b border-[#1c1c22] pb-5">
                <div className="space-y-1">
                  <h1 className="font-display text-[24px] font-bold tracking-tight text-[#f4f4f6] sm:text-[26px]">
                    {activeTool.name}
                  </h1>
                  <p className="max-w-2xl text-[14px] text-[#9a9aa6]">{activeTool.shortDesc}</p>
                </div>
                <p className="font-mono text-[12px] text-[#787886] whitespace-nowrap">
                  {activeTool.formats}
                </p>
              </div>
              {renderActiveTool(activeTool.id)}
            </div>
          ) : (
            <HomeGrid onSelectTool={(id) => navigateTo(id)} />
          )}
        </main>

        <footer className="no-print border-t border-[#1c1c22] bg-black px-4 py-4 text-[12px] text-[#787886] sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-[1220px] flex-wrap items-center justify-between gap-2">
            <span>Alquimia</span>
            <span>Sin registros ni subidas · Todo se ejecuta en tu navegador</span>
          </div>
        </footer>
      </div>

      <OfflineIndicator />
    </div>
  );
}
