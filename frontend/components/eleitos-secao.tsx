import { FonteRodape } from "@/components/fonte-rodape";
import { Iniciais, type PessoaLinha } from "@/components/linha-pessoa";
import { AoAbrir } from "@/components/painel/ao-abrir";
import { ListaPessoas } from "@/components/painel/lista-pessoas";
import { type Eleito, type ListaEleitos, legendaFoto, urlFotoDe } from "@/lib/api";

/** Vereadores de uma cidade ou deputados estaduais de um estado, como eleitos no TSE. */
export function EleitosSecao({
  id,
  titulo,
  explicacao,
  dados,
  recolhido = false,
  limite,
}: {
  id: string;
  titulo: string;
  explicacao: string;
  dados: ListaEleitos;
  /** Quando a câmara já mostra quem está no cargo hoje, a lista do TSE fica recolhida. */
  recolhido?: boolean;
  /** Mostra só os primeiros; o resto fica em "Ver todos". */
  limite?: number;
}) {
  if (recolhido) {
    return (
      <AoAbrir
        resumo={`${titulo} na eleição (${dados.itens.length}), segundo o TSE`}
        lista={{ tipo: "pessoas", itens: dados.itens.map(linhaDoEleito) }}
      />
    );
  }
  return (
    <section aria-labelledby={id} className="revelar flex flex-col gap-3">
      <div>
        <h2 id={id} className="text-2xl">
          {titulo} <span className="text-muted-foreground">({dados.itens.length})</span>
        </h2>
        <p className="text-sm text-muted-foreground">{explicacao}</p>
      </div>
      {dados.itens.length === 0 ? (
        <p className="text-muted-foreground">Nenhum dado carregado ainda.</p>
      ) : (
        <ListaPessoas limite={limite} pessoas={dados.itens.map(linhaDoEleito)} />
      )}
      <FonteRodape fonte={dados.fonte_nome} url={dados.fonte_url} atualizadoEm={dados.atualizado_em} />
    </section>
  );
}

function linhaDoEleito(eleito: Eleito): PessoaLinha {
  return {
    id: eleito.id,
    href: eleito.parlamentar_id ? `/parlamentar/${eleito.parlamentar_id}` : `/eleito/${eleito.id}`,
    nome: eleito.nome_urna,
    foto: eleito.foto ? urlFotoDe(eleito) : null,
    linhas: [
      [eleito.partido, eleito.uf].filter(Boolean).join(" · "),
      eleito.votos != null ? `${eleito.votos.toLocaleString("pt-BR")} votos` : "",
    ].filter(Boolean),
    destaque: eleito.parlamentar_id
      ? "Hoje é deputado federal"
      : eleito.depois
        ? `Eleito ${eleito.depois.cargo.toLowerCase()} de ${eleito.depois.unidade} em ${eleito.depois.ano}`
        : undefined,
  };
}

/** Foto do TSE quando houver; senão, as iniciais. */
export function FotoOuIniciais({
  eleito,
  tamanho = 44,
  legenda = false,
  decorativa = false,
}: {
  eleito: Pick<Eleito, "id" | "nome_urna" | "foto" | "foto_de" | "foto_ano">;
  tamanho?: number;
  /** Mostra "foto de 2022" abaixo quando a foto vem de outra eleição da mesma pessoa. */
  legenda?: boolean;
  /** Com o nome escrito ao lado, dentro do mesmo link: alt vazio. */
  decorativa?: boolean;
}) {
  if (!eleito.foto) return <Iniciais nome={eleito.nome_urna} tamanho={tamanho} />;
  const ano = legenda ? legendaFoto(eleito) : null;
  return (
    <span className="flex shrink-0 flex-col items-center gap-0.5">
      {/* eslint-disable-next-line @next/next/no-img-element -- WebP pequeno, já reduzido e com cache longo na CDN */}
      <img
        src={urlFotoDe(eleito)}
        alt={decorativa ? "" : `Foto de ${eleito.nome_urna}`}
        width={tamanho}
        height={Math.round((tamanho * 4) / 3)}
        loading="lazy"
        className="shrink-0 rounded-[2px] bg-muted object-cover"
        style={{ width: tamanho, height: Math.round((tamanho * 4) / 3) }}
      />
      {ano && <span className="text-xs leading-none text-muted-foreground">{ano}</span>}
    </span>
  );
}
