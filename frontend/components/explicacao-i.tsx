"use client";

/**
 * Rótulo com um "i" ao lado: tocar ou clicar abre, logo abaixo, a explicação do que o número
 * conta (sem tooltip de passar o mouse, que não existe no celular). Para termos do dicionário,
 * prefira <TermoOficial>; este serve para a definição de uma métrica do próprio site.
 */
import { useId, useState } from "react";

export function ExplicacaoI({ rotulo, explicacao }: { rotulo: string; explicacao: string }) {
  const [aberto, setAberto] = useState(false);
  const id = useId();
  return (
    <>
      <span className="inline">
        {rotulo}
        <button
          type="button"
          aria-expanded={aberto}
          aria-controls={id}
          onClick={() => setAberto((a) => !a)}
          className="explicacao-i"
        >
          <span aria-hidden>i</span>
          <span className="sr-only">O que conta “{rotulo}”</span>
        </button>
      </span>
      <span id={id} hidden={!aberto} className="mt-1 block text-sm leading-snug text-foreground/85">
        {explicacao}
      </span>
    </>
  );
}
