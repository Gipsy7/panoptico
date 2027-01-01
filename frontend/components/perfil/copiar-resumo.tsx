"use client";

/**
 * Copia o resumo do perfil em frases (lib/resumo-frases), com a fonte, a data e o link, para colar no
 * WhatsApp. Se o navegador negar a cópia, o texto aparece selecionável.
 */
import { useRef, useState } from "react";

import { montarTextoCompartilhar } from "@/lib/resumo-frases";
import { SITE_URL_CANONICO } from "@/lib/site";

export function CopiarResumo({
  cabecalho,
  frases,
  fontes,
  atualizadoEm,
}: {
  cabecalho: string;
  frases: string[];
  fontes: string[];
  atualizadoEm: string | null;
}) {
  const [aviso, setAviso] = useState("");
  const [textoManual, setTextoManual] = useState<string | null>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);

  async function copiar() {
    const url = `${SITE_URL_CANONICO}${window.location.pathname}`;
    const texto = montarTextoCompartilhar({
      cabecalho,
      frases,
      fontes,
      atualizadoEm,
      url,
    });
    try {
      await navigator.clipboard.writeText(texto);
      setTextoManual(null);
      setAviso("Texto copiado. Cole na conversa do WhatsApp.");
    } catch {
      setTextoManual(texto);
      setAviso("Não deu para copiar sozinho. O texto está selecionado: copie à mão.");
      requestAnimationFrame(() => areaRef.current?.select());
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button type="button" onClick={copiar} className="botao-linha self-start">
        Copiar resumo para o WhatsApp
      </button>
      <p role="status" className="text-sm text-muted-foreground">
        {aviso}
      </p>
      {textoManual && (
        <textarea
          ref={areaRef}
          readOnly
          value={textoManual}
          rows={7}
          aria-label="Texto para copiar à mão"
          className="w-full rounded-[var(--radius)] border border-border bg-card p-3 text-sm"
        />
      )}
    </div>
  );
}
