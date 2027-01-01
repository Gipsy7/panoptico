"use client";

import { useEffect, useRef, useState } from "react";

import { BarraValor, type ValorLinha } from "@/components/barra-valor";
import { type IndicacaoRelator, LinhaDestino, LinhaIndicacao } from "@/components/linha-emenda";
import { LinhaObra, type ObraLinha } from "@/components/linha-obra";
import { LinhaPessoa, type PessoaLinha } from "@/components/linha-pessoa";
import type { DestinoEmendaItem } from "@/lib/api";

export type ListaAoAbrir =
  | { tipo: "pessoas"; itens: PessoaLinha[] }
  | { tipo: "obras"; itens: ObraLinha[] }
  | { tipo: "destinos"; itens: DestinoEmendaItem[] }
  | { tipo: "indicacoes"; itens: IndicacaoRelator[] }
  | { tipo: "valores"; itens: ValorLinha[]; maior: number };

/**
 * <details> com uma lista longa que só é montada quando a pessoa abre. A página leva só os dados
 * da lista, não o HTML pronto de cada linha (que ia duas vezes: no HTML e nos dados do React);
 * em São Paulo isso era mais da metade do peso. Para listas curtas, use <details> comum.
 */
export function AoAbrir({
  resumo,
  lista,
  classe = "painel",
  classeResumo = "flex min-h-11 cursor-pointer items-center font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bronze",
}: {
  resumo: string;
  lista: ListaAoAbrir;
  classe?: string;
  classeResumo?: string;
}) {
  const [aberta, setAberta] = useState(false);
  const ref = useRef<HTMLDetailsElement>(null);

  // Quem tocou antes de o JavaScript chegar já abriu o <details>: o evento não se repete.
  useEffect(() => {
    const quadro = requestAnimationFrame(() => {
      if (ref.current?.open) setAberta(true);
    });
    return () => cancelAnimationFrame(quadro);
  }, []);

  return (
    <details
      ref={ref}
      className={classe || undefined}
      onToggle={(e) => {
        if (e.currentTarget.open) setAberta(true);
      }}
    >
      <summary className={classeResumo}>{resumo}</summary>
      {aberta && <Linhas lista={lista} />}
    </details>
  );
}

function Linhas({ lista }: { lista: ListaAoAbrir }) {
  if (lista.tipo === "obras")
    return (
      <ul className="mt-2 flex flex-col">
        {lista.itens.map((o) => (
          <LinhaObra key={o.url} o={o} />
        ))}
      </ul>
    );
  if (lista.tipo === "destinos")
    return (
      <ul className="mt-3 flex flex-col gap-4">
        {lista.itens.map((i) => (
          <LinhaDestino key={`${i.tipo}-${i.identificador}-${i.emenda_codigo}`} item={i} />
        ))}
      </ul>
    );
  if (lista.tipo === "indicacoes")
    return (
      <ul className="mt-3 flex flex-col gap-4">
        {lista.itens.map((i) => (
          <LinhaIndicacao key={i.numero} i={i} />
        ))}
      </ul>
    );
  if (lista.tipo === "valores")
    return (
      <ul className="mt-3 flex flex-col gap-3">
        {lista.itens.map((v, i) => (
          <BarraValor key={`${i}-${v.rotulo}`} {...v} maior={lista.maior} />
        ))}
      </ul>
    );
  return (
    <ul className="mt-3 grid border-t border-border sm:grid-cols-2 sm:gap-x-10">
      {lista.itens.map((p) => (
        <LinhaPessoa key={p.id} p={p} />
      ))}
    </ul>
  );
}
