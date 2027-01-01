"use client";

import Image from "next/image";
import { useState } from "react";

import { LinkExterno } from "@/components/link-externo";

const VIDEO = "yDf8C8MDR_c";
const TITULO = "O que é o Panóptico invertido?";

/**
 * O vídeo de 1 minuto sobre o projeto. A capa é do próprio site; o YouTube só é chamado quando a
 * pessoa toca em assistir (antes disso, nada vai para lá e a página não fica mais pesada).
 */
export function VideoProjeto() {
  const [tocando, setTocando] = useState(false);
  return (
    <figure className="flex flex-col gap-2">
      <div className="relative aspect-video overflow-hidden rounded-[var(--raio)] border border-border bg-muted">
        {tocando ? (
          <iframe
            ref={(el) => el?.focus()}
            src={`https://www.youtube-nocookie.com/embed/${VIDEO}?autoplay=1&rel=0&hl=pt-BR`}
            title={TITULO}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="absolute inset-0 size-full"
          />
        ) : (
          <button
            type="button"
            onClick={() => setTocando(true)}
            className="group absolute inset-0 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-bronze"
          >
            <Image
              src="/video/o-que-e-o-panoptico.webp"
              alt=""
              fill
              unoptimized
              sizes="(min-width: 768px) 40rem, 100vw"
              className="object-cover"
            />
            <span className="absolute bottom-3 left-3 inline-flex min-h-11 items-center gap-2 rounded-[var(--raio)] bg-foreground px-4 font-medium text-background transition-opacity group-hover:opacity-90">
              <svg aria-hidden viewBox="0 0 12 12" className="size-3.5 fill-current">
                <path d="M2 1v10l9-5z" />
              </svg>
              Assistir ao vídeo (1 min)
            </span>
          </button>
        )}
      </div>
      <figcaption className="text-sm text-muted-foreground">
        O vídeo toca pelo YouTube.{" "}
        <LinkExterno href={`https://www.youtube.com/watch?v=${VIDEO}`} className="underline underline-offset-2">
          Abrir lá
        </LinkExterno>
      </figcaption>
    </figure>
  );
}
