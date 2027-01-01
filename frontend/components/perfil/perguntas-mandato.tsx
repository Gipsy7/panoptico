import type { ReactNode } from "react";

import type { AbaDetalhe } from "@/components/painel/abas-detalhe";
import type { Tema } from "@/components/painel/cartao-numero";
import { ListaSecoes } from "@/components/perfil/lista-secoes";
import { PontinhoNovo } from "@/components/perfil/novidades-perfil";

/**
 * Bloco do perfil em forma de pergunta ("Como vota?"): fechado, mostra a pergunta e a resposta
 * curta com a média ao lado; aberto, os números, a explicação e TODAS as seções do assunto.
 * As seções abrem na gaveta do <AbasDetalhe soGaveta> da mesma página, pelo link `#ver-<id>`;
 * como todas têm link aqui, o índice dele não aparece. <details> nativo: funciona sem JavaScript.
 * A pergunta é factual: não pode sugerir juízo ("Trabalha bem?").
 */
export function PerguntaMandato({
  id,
  pergunta,
  resposta,
  media,
  tema,
  secoes,
  novidades = [],
  children,
}: {
  id: string;
  pergunta: string;
  resposta: string;
  /** Média da Casa, sempre ao lado do número quando existe. */
  media?: string;
  tema: Tema;
  secoes: { id: string; titulo: string }[];
  /** Números deste bloco que podem levar o pontinho "novo". */
  novidades?: string[];
  children?: ReactNode;
}) {
  return (
    <details
      id={`pergunta-${id}`}
      style={{ borderTopColor: `var(--tema-${tema})` }}
      className="group/bloco rounded-[var(--raio)] border border-t-4 border-border bg-card"
    >
      <summary className="grid min-h-11 list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bronze [&::-webkit-details-marker]:hidden">
        <span className="flex flex-col gap-1">
          <PontinhoNovo destino={novidades} />
          <span className="font-heading text-xl leading-tight">{pergunta}</span>
          <span>{resposta}</span>
          {media && <span className="text-sm text-muted-foreground">{media}</span>}
        </span>
        <span aria-hidden className="text-2xl leading-none text-bronze-texto">
          <span className="group-open/bloco:hidden">+</span>
          <span className="hidden group-open/bloco:inline">−</span>
        </span>
      </summary>
      <div className="flex flex-col gap-4 px-4 pb-4">
        {children}
        <ListaSecoes secoes={secoes} />
      </div>
    </details>
  );
}

/** Um número dentro do bloco: rótulo em cima, valor grande, e o que vier junto (barra, apoio). */
export function NumeroMandato({ rotulo, valor, children }: { rotulo: ReactNode; valor: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-sm text-muted-foreground">{rotulo}</p>
      <p className="numero text-2xl leading-none break-words">{valor}</p>
      {children}
    </div>
  );
}

/** As seções de uma aba do <AbasDetalhe> que têm conteúdo, para a lista de links do bloco. */
export function secoesDaAba(abas: AbaDetalhe[], id: string): { id: string; titulo: string }[] {
  return (abas.find((a) => a.id === id)?.secoes ?? [])
    .filter((s) => s.conteudo)
    .map((s) => ({ id: s.id, titulo: s.titulo }));
}
