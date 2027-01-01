"use client";

import { useEffect, useState } from "react";

/**
 * Links para as seções completas (`#ver-<id>`, abertas na gaveta do <AbasDetalhe>). Uma seção pode
 * não render nada (o componente devolve null quando a fonte não tem o dado); só dá para saber com a
 * página montada, então o link dela some depois, como no índice do <AbasDetalhe>.
 */
export function ListaSecoes({ secoes }: { secoes: { id: string; titulo: string }[] }) {
  const [vazias, setVazias] = useState<ReadonlySet<string>>(new Set());
  const ids = secoes.map((s) => s.id).join(",");

  useEffect(() => {
    const quadro = requestAnimationFrame(() => {
      setVazias(new Set(ids.split(",").filter((id) => document.getElementById(`ver-${id}`)?.matches(":empty"))));
    });
    return () => cancelAnimationFrame(quadro);
  }, [ids]);

  return (
    <ul className="border-t border-border">
      {secoes
        .filter((s) => !vazias.has(s.id))
        .map((s) => (
          <li key={s.id} className="border-b border-border">
            <a
              href={`#ver-${s.id}`}
              className="flex min-h-12 items-center justify-between gap-2 hover:underline hover:underline-offset-4"
            >
              {s.titulo}
              <span aria-hidden className="text-lg text-bronze-texto">
                ›
              </span>
            </a>
          </li>
        ))}
    </ul>
  );
}
