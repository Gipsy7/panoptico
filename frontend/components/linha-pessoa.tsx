import Link from "next/link";

import { Foto } from "@/components/parlamentar-card";

/**
 * Uma pessoa numa lista com fios: foto (ou iniciais), nome e até três linhas de texto. Só dados
 * simples, para a mesma linha servir no servidor e no <AoAbrir>, que a monta só ao abrir.
 */
export type PessoaLinha = {
  id: number;
  href: string;
  nome: string;
  /** Endereço da foto; null mostra as iniciais (ou o quadro vazio, no retrato federal). */
  foto?: string | null;
  /** "federal": foto maior, que acompanha a pessoa até o perfil. "sem": lista só de texto. */
  retrato?: "federal" | "sem";
  linhas?: string[];
  destaque?: string;
};

export function LinhaPessoa({ p }: { p: PessoaLinha }) {
  const texto = (
    <>
      <p className="truncate text-base font-semibold">{p.nome}</p>
      {p.linhas?.map((l) => (
        <p key={l} className="text-sm text-muted-foreground">
          {l}
        </p>
      ))}
      {p.destaque && <p className="text-sm font-medium text-bronze-texto">{p.destaque}</p>}
    </>
  );
  return (
    <li className="border-b border-border">
      <Link
        href={p.href}
        className="group flex items-center gap-4 py-3 transition-colors duration-300 hover:bg-accent/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bronze"
      >
        {p.retrato === "federal" ? (
          <Foto parlamentar={{ id: p.id, nome_parlamentar: p.nome, foto_url: p.foto ?? null }} largura={56} decorativa />
        ) : p.retrato === "sem" ? null : p.foto ? (
          // eslint-disable-next-line @next/next/no-img-element -- fotos do TSE (WebP pequeno) e dos servidores das câmaras
          <img
            src={p.foto}
            alt=""
            width={44}
            height={59}
            loading="lazy"
            className="shrink-0 rounded-[2px] bg-muted object-cover"
            style={{ width: 44, height: 59 }}
          />
        ) : (
          <Iniciais nome={p.nome} />
        )}
        <div className="min-w-0">{texto}</div>
      </Link>
    </li>
  );
}

/** Sem foto: as iniciais no lugar. */
export function Iniciais({ nome, tamanho = 44 }: { nome: string; tamanho?: number }) {
  const partes = nome.split(/\s+/).filter(Boolean);
  const iniciais = ((partes[0]?.[0] ?? "") + (partes.length > 1 ? partes.at(-1)![0] : "")).toUpperCase();
  return (
    <span
      aria-hidden
      style={{ width: tamanho, height: Math.round((tamanho * 4) / 3) }}
      className="flex shrink-0 items-center justify-center rounded-[2px] bg-muted font-heading text-lg text-foreground"
    >
      {iniciais}
    </span>
  );
}
