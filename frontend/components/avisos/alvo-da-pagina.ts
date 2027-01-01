"use client";

/**
 * Liga os botões de aviso da página ao sino do cabeçalho: o botão anuncia de quem é a página, e o
 * sino oferece o mesmo alvo. Também avisa as outras cópias do botão quando algo foi ligado ou
 * desligado, para todas mostrarem o mesmo estado. Só na memória da aba.
 */
import { useEffect, useSyncExternalStore } from "react";

import type { AlvoTipo } from "@/lib/avisos";

export type AlvoDaPagina =
  | { forma: "pessoa-ou-projeto"; alvoTipo: AlvoTipo; alvoChave: string; destino: string }
  | { forma: "lugar"; uf: string | null; ibge: string | null; nome: string };

let atual: string | null = null;
let versao = 0;
const ouvintes = new Set<() => void>();
const assinar = (f: () => void) => {
  ouvintes.add(f);
  return () => void ouvintes.delete(f);
};
const avisar = () => ouvintes.forEach((f) => f());

/** O botão da página chama; `null` (botão dentro do próprio sino) não anuncia nada. */
export function useAnunciarAlvo(alvo: AlvoDaPagina | null) {
  const texto = alvo && JSON.stringify(alvo);
  useEffect(() => {
    if (!texto) return;
    atual = texto;
    avisar();
    return () => {
      if (atual !== texto) return;
      atual = null;
      avisar();
    };
  }, [texto]);
}

export function useAlvoDaPagina(): AlvoDaPagina | null {
  const texto = useSyncExternalStore(assinar, () => atual, () => null);
  return texto ? (JSON.parse(texto) as AlvoDaPagina) : null;
}

/** Muda a cada aviso ligado ou desligado nesta aba: quem usa consulta o aparelho de novo. */
export function useVersaoAvisos(): number {
  return useSyncExternalStore(assinar, () => versao, () => 0);
}

export function avisosMudaram() {
  versao += 1;
  avisar();
}
