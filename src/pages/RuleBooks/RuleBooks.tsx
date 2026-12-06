import React, { useState } from 'react';
import { DEMO_RULEBOOKS } from '../../data/rulebooks';
import { DEMO_SPORTS } from '../../data/sports';
import {
  FileText,
  Download,
  Eye,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  X,
  ExternalLink,
} from 'lucide-react';

export const RuleBooks: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSport, setSelectedSport] = useState('all');
  const [previewPdfUrl, setPreviewPdfUrl] = useState<string | null>(null);

  const filteredDocs = DEMO_RULEBOOKS.filter((doc) => {
    if (selectedSport !== 'all' && doc.sportId !== selectedSport) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.sportName.toLowerCase().includes(q) ||
        doc.description.toLowerCase().includes(q)
      );
    }

    return true;
  });

  return (
    <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#292929] pb-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#141414] border border-[#292929] mb-3">
            <span className="w-1.5 h-1.5 bg-primary" />
            <FileText className="w-3.5 h-3.5 text-primary" />
            <span className="text-[11px] font-condensed font-black tracking-widest text-[#E2E2E2] uppercase">
              OFFICIAL TOURNAMENT REGULATORY LIBRARY
            </span>
          </div>
          <h1 className="text-3xl md:text-5xl font-black text-white font-condensed tracking-tight uppercase">
            Official Technical <span className="text-primary italic">Rule Books</span>
          </h1>
          <p className="text-xs md:text-sm text-[#A1A1AA] mt-1.5 max-w-2xl font-sans leading-relaxed">
            Download certified competition handbooks, national sports federation rules, walkover protocols, and athlete eligibility guidelines.
          </p>
        </div>

        {/* Prototype Transparency Notice */}
        <div className="p-3.5 bg-[#0A0A0A] border border-[#292929] border-l-2 border-l-primary text-xs text-[#A1A1AA] max-w-sm flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
          <span className="font-sans text-[11px] leading-relaxed">
            Sample technical PDF documents provided for Phase 1 prototype demonstration. Official final rule books will be supplied prior to championship inauguration.
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#141414] border border-[#292929] p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
          <div className="md:col-span-2 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A1A1AA]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search document title, sport or keywords (e.g. 'Badminton', 'Walkover')..."
              className="w-full bg-[#0A0A0A] border border-[#292929] px-4 py-2.5 pl-10 text-xs text-white placeholder-[#71717A] focus:outline-none focus:border-primary transition-colors font-sans"
            />
          </div>

          <div>
            <select
              value={selectedSport}
              onChange={(e) => setSelectedSport(e.target.value)}
              className="w-full bg-[#0A0A0A] border border-[#292929] px-3 py-2.5 text-xs text-[#E2E2E2] focus:outline-none focus:border-primary transition-colors font-sans"
            >
              <option value="all">All 14 Disciplines & General</option>
              {DEMO_SPORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Documents Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredDocs.map((doc) => (
          <div
            key={doc.id}
            className="group p-6 bg-[#141414] border border-[#292929] hover:border-primary/50 transition-all flex flex-col justify-between space-y-4"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-condensed font-black text-primary uppercase tracking-wider bg-primary/10 px-2.5 py-0.5 border border-primary/30">
                  {doc.sportName}
                </span>
                <span className="text-[10px] font-mono font-bold text-[#A1A1AA]">
                  {doc.version}
                </span>
              </div>

              <h3 className="text-lg font-condensed font-bold text-white group-hover:text-primary transition-colors leading-snug uppercase tracking-wide">
                {doc.title}
              </h3>

              <p className="text-xs text-[#A1A1AA] mt-2 line-clamp-3 leading-relaxed font-sans">
                {doc.description}
              </p>

              {/* Key Highlights */}
              <div className="mt-4 pt-3 border-t border-[#222222] space-y-1.5">
                <span className="text-[11px] font-condensed font-bold uppercase tracking-wider text-[#E2E2E2] block">
                  Key Clauses:
                </span>
                <ul className="space-y-1.5 text-[#A1A1AA] text-xs font-sans">
                  {doc.keyHighlights.slice(0, 3).map((hl, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-primary flex-shrink-0 mt-0.5" />
                      <span className="text-[11px] leading-tight">{hl}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-4 border-t border-[#222222] flex items-center justify-between">
              <span className="text-[10px] font-mono text-[#71717A]">
                {doc.fileSize} • Certified PDF
              </span>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPreviewPdfUrl(doc.pdfUrl)}
                  className="px-3 py-1.5 bg-[#0A0A0A] hover:bg-[#1C1C1C] text-xs font-condensed font-bold uppercase tracking-wider text-[#E2E2E2] hover:text-white inline-flex items-center gap-1.5 transition-colors border border-[#292929]"
                >
                  <Eye className="w-3.5 h-3.5 text-primary" />
                  <span>Preview</span>
                </button>

                <a
                  href={doc.pdfUrl}
                  download
                  className="px-3.5 py-1.5 bg-primary hover:bg-primary-hover text-xs font-condensed font-black uppercase tracking-wider text-white inline-flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Embedded PDF Preview Modal */}
      {previewPdfUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fadeIn">
          <div className="relative w-full max-w-4xl h-[85vh] bg-[#141414] border border-[#292929] shadow-2xl flex flex-col overflow-hidden">
            {/* Modal Top Bar */}
            <div className="flex items-center justify-between px-6 py-3.5 border-b border-[#292929] bg-[#0A0A0A]">
              <div className="flex items-center gap-2 text-xs text-[#E2E2E2] font-condensed font-bold uppercase tracking-wider">
                <FileText className="w-4 h-4 text-primary" />
                <span>PDF Document Viewer: {previewPdfUrl}</span>
              </div>

              <div className="flex items-center gap-3">
                <a
                  href={previewPdfUrl}
                  download
                  className="px-3 py-1 bg-primary text-white text-xs font-condensed font-black uppercase tracking-wider inline-flex items-center gap-1 hover:bg-primary-hover transition-colors"
                >
                  <Download className="w-3 h-3" /> Download
                </a>
                <button
                  onClick={() => setPreviewPdfUrl(null)}
                  className="text-[#A1A1AA] hover:text-white p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Embedded Iframe Preview */}
            <div className="flex-1 bg-black">
              <iframe
                src={previewPdfUrl}
                title="Rule Book PDF Preview"
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
