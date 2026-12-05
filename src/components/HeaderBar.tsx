import { Play, Square } from "lucide-react";

export type StudioView = "studio" | "script" | "audio" | "export";

interface HeaderBarProps {
  activeView: StudioView;
  onSelectView: (view: StudioView) => void;
  isFullPlaying: boolean;
  onToggleFullPlay: () => void;
}

const NAV_ITEMS: Array<{ id: StudioView; label: string }> = [
  { id: "studio", label: "Sahne Stüdyosu" },
  { id: "script", label: "Tam Senaryo" },
  { id: "audio", label: "Seslendirme" },
  { id: "export", label: "Video Dışa Aktar" },
];

export function HeaderBar({
  activeView,
  onSelectView,
  isFullPlaying,
  onToggleFullPlay,
}: HeaderBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#DDD6C8] bg-[#F6F3EC]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-6 py-4">
        <button
          type="button"
          onClick={() => onSelectView("studio")}
          className="font-serif text-xl font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 text-left hover:text-[#8C2D19] transition-colors cursor-pointer"
        >
          Mehmet Âkif Belgesel Stüdyosu
        </button>

        <nav
          aria-label="Ana gezinme"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? "text-[#1C1917] font-semibold"
                    : "text-[#57534E] hover:text-[#1C1917]"
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#8C2D19]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onToggleFullPlay}
            className="inline-flex items-center gap-2 rounded-md bg-[#8C2D19] px-4 py-2 text-xs font-semibold text-[#FCFBF8] hover:bg-[#732313] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8C2D19]"
          >
            {isFullPlaying ? (
              <>
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>Gösterimi Durdur</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>Tam Belgeseli Oynat</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation strip */}
      <nav
        aria-label="Mobil gezinme"
        className="flex md:hidden items-center gap-5 overflow-x-auto border-t border-[#E6E0D4] px-6 py-2.5 text-xs font-medium"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`whitespace-nowrap shrink-0 cursor-pointer ${
                active ? "text-[#8C2D19] font-semibold underline underline-offset-4" : "text-[#57534E]"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
