import Image from "next/image";
import { ViewTransition } from "react";

import type { ParlamentarResumo } from "@/lib/api";

export function Foto({
  parlamentar,
  largura,
  prioridade = false,
  decorativa = false,
}: {
  parlamentar: Pick<ParlamentarResumo, "id" | "nome_parlamentar" | "foto_url">;
  largura: number;
  prioridade?: boolean;
  /** Com o nome escrito ao lado, dentro do mesmo link ou botão: alt vazio, para não repetir. */
  decorativa?: boolean;
}) {
  const altura = Math.round((largura * 4) / 3);
  if (!parlamentar.foto_url) {
    return (
      <div
        aria-hidden
        style={{ width: largura, height: altura }}
        className="shrink-0 rounded-[2px] bg-muted"
      />
    );
  }
  // Mesmo nome no card e no topo do perfil: a foto "voa" de um para o outro.
  // Cada parlamentar aparece no máximo uma vez por página, então o nome é único.
  return (
    <ViewTransition name={`foto-${parlamentar.id}`} share="morph" default="none">
      <Image
        src={parlamentar.foto_url}
        alt={decorativa ? "" : `Foto de ${parlamentar.nome_parlamentar}`}
        width={largura}
        height={altura}
        preload={prioridade}
        className="shrink-0 rounded-[2px] bg-muted object-cover grayscale-[15%]"
        style={{ width: largura, height: altura }}
      />
    </ViewTransition>
  );
}
