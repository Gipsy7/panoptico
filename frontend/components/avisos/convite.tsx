import type { ReactNode } from "react";

import { IconeSino } from "@/components/avisos/icone-sino";

export type Convite = {
  /** "Quer saber quando algo mudar em Gaspar?" */
  pergunta: string;
  /** Modelo do aviso, sem inventar fato: diz o tipo de novidade, não um voto ou valor. */
  exemplo: { titulo: string; texto: string };
};

/** O convite em volta do botão de aviso. Com o aviso já ligado, sobra só o botão. */
export function MolduraConvite({ convite, mostrar, children }: { convite?: Convite; mostrar: boolean; children: ReactNode }) {
  if (!convite) return children;
  return (
    <section
      aria-label="Avisos no celular"
      className={mostrar ? "flex flex-col gap-3 rounded-[var(--raio)] border border-t-4 border-border border-t-bronze bg-card p-4" : ""}
    >
      {mostrar && (
        <>
          <h2 className="text-2xl leading-tight text-balance">{convite.pergunta}</h2>
          <p className="text-sm text-muted-foreground">O aviso chega no seu celular, assim:</p>
          <ExemploDeAviso {...convite.exemplo} />
        </>
      )}
      {children}
    </section>
  );
}

export function ExemploDeAviso({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div className="flex max-w-md items-start gap-3 rounded-xl border border-border bg-background p-3 text-sm leading-snug">
      <span className="mt-0.5 shrink-0 text-bronze">
        <IconeSino />
      </span>
      <p className="min-w-0">
        <span className="block font-semibold">{titulo}</span>
        {texto}
      </p>
    </div>
  );
}

export const conviteDaPessoa = (nome: string): Convite => ({
  pergunta: `Quer saber quando ${nome} votar de novo?`,
  exemplo: { titulo: `${nome}: novo voto no Plenário`, texto: "Com o projeto votado, a fonte e a data." },
});

/** Recebe o lugar já com a preposição: "em Gaspar", "na Bahia", "no Brasil". */
export const conviteDoLugar = (emLugar: string): Convite => ({
  pergunta: `Quer saber quando algo mudar ${emLugar}?`,
  exemplo: { titulo: `Novidade ${emLugar}`, texto: "Obra, emenda paga, lei, votação ou dado novo, com a fonte e a data." },
});
