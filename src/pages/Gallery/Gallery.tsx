import React, { useState, useEffect } from 'react';
import { DEMO_GALLERY } from '../../data/gallery';
import { DEMO_SPORTS } from '../../data/sports';
import {
  Image as ImageIcon,
  X,
  ChevronLeft,
  ChevronRight,
  Camera,
  Filter,
} from 'lucide-react';

export const Gallery: React.FC = () => {
  const [selectedSport, setSelectedSport] = useState<string>('all');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const filteredImages = DEMO_GALLERY.filter((img) => {
    if (selectedSport !== 'all' && img.sportId !== selectedSport) return false;
    return true;
  });

  // Keyboard navigation for Lightbox
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (lightboxIndex === null) return;
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) => (prev !== null ? (prev + 1) % filteredImages.length : null));
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev !== null ? (prev - 1 + filteredImages.length) % filteredImages.length : null
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, filteredImages.length]);

  return (
    <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#292929] pb-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#141414] border border-[#292929] mb-3">
            <span className="w-1.5 h-1.5 bg-primary" />
            <Camera className="w-3.5 h-3.5 text-primary" />
            <span className="text-[11px] font-condensed font-black tracking-widest text-[#E2E2E2] uppercase">
              CHAMPIONSHIP MEDIA & BROADCAST PHOTO ARCHIVE
            </span>
          </div>
          <h1 className="text-3xl md:text-5xl font-black text-white font-condensed tracking-tight uppercase">
            Media <span className="text-primary italic">Photography Gallery</span>
          </h1>
          <p className="text-xs md:text-sm text-[#A1A1AA] mt-1.5 max-w-2xl font-sans leading-relaxed">
            High-speed trackside photography, court action captures, and medal ceremony celebrations curated by SPORTXTREME EVENTS media production team.
          </p>
        </div>

        <div className="text-xs text-[#E2E2E2] flex items-center gap-2 bg-[#0A0A0A] border border-[#292929] px-3.5 py-2 font-condensed uppercase tracking-wider">
          <Camera className="w-4 h-4 text-primary" />
          <span>Curated by SportXtreme Visuals</span>
        </div>
      </div>

      {/* Sport Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
        <button
          onClick={() => setSelectedSport('all')}
          className={`flex-shrink-0 px-4 py-2 text-xs font-condensed font-black uppercase tracking-wider transition-all border ${
            selectedSport === 'all'
              ? 'bg-primary border-primary text-white'
              : 'bg-[#141414] border-[#292929] text-[#A1A1AA] hover:text-white hover:border-[#383838]'
          }`}
        >
          All Moments ({DEMO_GALLERY.length})
        </button>

        {DEMO_SPORTS.map((sport) => {
          const count = DEMO_GALLERY.filter((g) => g.sportId === sport.id).length;
          if (count === 0) return null;
          return (
            <button
              key={sport.id}
              onClick={() => setSelectedSport(sport.id)}
              className={`flex-shrink-0 px-3.5 py-2 text-xs font-condensed font-bold uppercase tracking-wider transition-all border ${
                selectedSport === sport.id
                  ? 'bg-primary border-primary text-white font-black'
                  : 'bg-[#141414] border-[#292929] text-[#A1A1AA] hover:text-white hover:border-[#383838]'
              }`}
            >
              {sport.name} ({count})
            </button>
          );
        })}
      </div>

      {/* Masonry / Responsive Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
        {filteredImages.map((image, index) => (
          <div
            key={image.id}
            onClick={() => setLightboxIndex(index)}
            className="group relative overflow-hidden bg-[#141414] border border-[#292929] hover:border-primary/50 cursor-pointer transition-all duration-300"
          >
            <div className="relative h-64 overflow-hidden bg-[#0A0A0A]">
              <img
                src={image.imageUrl}
                alt={image.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                loading="lazy"
                onError={(e) => {
                  (e.target as HTMLElement).setAttribute(
                    'src',
                    'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?q=80&w=600&auto=format&fit=crop'
                  );
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent opacity-85 group-hover:opacity-95 transition-opacity" />

              <div className="absolute top-3 left-3">
                <span className="bg-black/80 backdrop-blur-sm text-primary text-[10px] font-condensed font-black px-2.5 py-0.5 border border-primary/40 uppercase tracking-wider">
                  {image.category}
                </span>
              </div>

              <div className="absolute bottom-3 left-3 right-3">
                <h4 className="text-base font-condensed font-bold text-white group-hover:text-primary transition-colors line-clamp-1 uppercase tracking-wide">
                  {image.title}
                </h4>
                <p className="text-xs text-[#A1A1AA] line-clamp-1 mt-0.5 font-sans">
                  {image.caption}
                </p>
                <span className="text-[10px] text-[#71717A] block mt-1 font-mono">
                  Photo: {image.photographer}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Lightbox Modal */}
      {lightboxIndex !== null && filteredImages[lightboxIndex] && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/95 backdrop-blur-md animate-fadeIn">
          {/* Close button */}
          <button
            onClick={() => setLightboxIndex(null)}
            className="absolute top-6 right-6 z-50 p-2.5 bg-[#141414] text-[#A1A1AA] hover:text-white border border-[#292929] hover:border-primary transition-colors"
          >
            <X className="w-6 h-6" />
          </button>

          {/* Left Arrow */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIndex(
                (lightboxIndex - 1 + filteredImages.length) % filteredImages.length
              );
            }}
            className="absolute left-4 md:left-8 top-1/2 -translate-y-1/2 p-3 bg-[#141414] text-white hover:bg-primary border border-[#292929] hover:border-primary transition-colors"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          {/* Right Arrow */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIndex((lightboxIndex + 1) % filteredImages.length);
            }}
            className="absolute right-4 md:right-8 top-1/2 -translate-y-1/2 p-3 bg-[#141414] text-white hover:bg-primary border border-[#292929] hover:border-primary transition-colors"
          >
            <ChevronRight className="w-6 h-6" />
          </button>

          {/* Lightbox Image Container */}
          <div className="max-w-4xl max-h-[85vh] flex flex-col items-center">
            <img
              src={filteredImages[lightboxIndex].imageUrl}
              alt={filteredImages[lightboxIndex].title}
              className="max-h-[70vh] w-auto object-contain border border-[#292929] shadow-2xl"
            />
            <div className="text-center mt-5 space-y-1">
              <span className="text-xs font-condensed font-black uppercase tracking-wider text-primary">
                {filteredImages[lightboxIndex].category}
              </span>
              <h3 className="text-xl font-condensed font-bold text-white uppercase tracking-wide">
                {filteredImages[lightboxIndex].title}
              </h3>
              <p className="text-xs text-[#A1A1AA] max-w-lg mx-auto font-sans">
                {filteredImages[lightboxIndex].caption}
              </p>
              <span className="text-[11px] text-[#71717A] block font-mono mt-1">
                Credits: {filteredImages[lightboxIndex].photographer} • Image {lightboxIndex + 1} of{' '}
                {filteredImages.length} (Use ← / → keys to navigate)
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
