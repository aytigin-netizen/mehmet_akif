import { Printer } from "lucide-react";
import { DOCUMENTARY_META } from "../data/initialScenes";
import type { DocumentaryScene } from "../types/documentary";

interface FullScriptViewProps {
  scenes: DocumentaryScene[];
  onOpenSceneInStudio: (sceneId: number) => void;
}

export function FullScriptView({
  scenes,
  onOpenSceneInStudio,
}: FullScriptViewProps) {
  return (
    <div className="mx-auto max-w-[900px] py-4">
      <div className="border border-[#DDD6C8] bg-[#FCFBF8] rounded-lg px-8 py-10 md:px-14 md:py-14">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#DDD6C8] pb-8">
          <div>
            <p className="text-xs tracking-widest uppercase text-[#78716C]">
              {DOCUMENTARY_META.format} · {DOCUMENTARY_META.totalDurationLabel}
            </p>
            <h1 className="mt-2 font-serif text-4xl md:text-5xl font-semibold text-[#1C1917] tracking-tight">
              {DOCUMENTARY_META.title}
            </h1>
            <p className="mt-2 font-serif text-xl italic text-[#57534E]">
              {DOCUMENTARY_META.subtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-10 items-center gap-2 rounded-md border border-[#D6CEBE] bg-[#F6F3EC] px-4 text-xs font-medium text-[#1C1917] hover:bg-[#EFEAE0] transition-colors whitespace-nowrap shrink-0 cursor-pointer print:hidden"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Senaryoyu Yazdır</span>
          </button>
        </div>

        <div className="divide-y divide-[#E6E0D4]">
          {scenes.map((scene) => (
            <article key={scene.id} className="py-10">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <span className="font-mono text-xs tracking-wider text-[#8C2D19] tabular-nums">
                  {scene.code.toUpperCase()} · {scene.timeRange}
                </span>
                <button
                  type="button"
                  onClick={() => onOpenSceneInStudio(scene.id)}
                  className="text-xs font-medium text-[#57534E] underline underline-offset-4 hover:text-[#1C1917] cursor-pointer print:hidden"
                >
                  Stüdyoda Düzenle
                </button>
              </div>

              <h2 className="mt-2 font-serif text-2xl md:text-3xl font-semibold text-[#1C1917]">
                {scene.title}
              </h2>

              <p className="mt-3 text-sm leading-relaxed text-[#57534E] italic max-w-2xl">
                Görüntü: {scene.visualDirection}
              </p>

              <div className="mt-5 space-y-4 max-w-2xl text-[16px] leading-[1.78] text-[#1C1917] first-letter:font-serif first-letter:text-4xl first-letter:font-semibold first-letter:float-left first-letter:mr-2.5 first-letter:leading-none">
                {scene.narration
                  .split(/\n+/)
                  .map((p) => p.trim())
                  .filter(Boolean)
                  .map((paragraph, i) => (
                    <p key={i}>{paragraph}</p>
                  ))}
              </div>

              {scene.poemBreak && (
                <blockquote className="mt-6 border-y border-[#E6E0D4] py-4 max-w-xl font-serif text-lg italic leading-relaxed text-[#292524] whitespace-pre-line">
                  {scene.poemBreak}
                </blockquote>
              )}

              {scene.screenText && (
                <div className="mt-6 bg-[#F6F3EC] border border-[#E6E0D4] rounded-md px-5 py-4 max-w-xl">
                  <p className="text-[11px] uppercase tracking-widest text-[#78716C]">
                    Ekran Yazısı
                  </p>
                  <p className="mt-1 font-serif text-lg font-semibold text-[#1C1917]">
                    {scene.screenText.heading}
                  </p>
                  {scene.screenText.subheading && (
                    <p className="text-sm text-[#57534E]">
                      {scene.screenText.subheading}
                    </p>
                  )}
                  {scene.screenText.footer && (
                    <p className="mt-1 font-serif text-sm italic text-[#8C2D19]">
                      {scene.screenText.footer}
                    </p>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
