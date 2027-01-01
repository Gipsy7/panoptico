import { FonteRodape } from "@/components/fonte-rodape";
import { Iniciais } from "@/components/linha-pessoa";
import { ListaPessoas } from "@/components/painel/lista-pessoas";
import { type Camara, type VereadorItem, urlFotoTse } from "@/lib/api";

/** Quem está no cargo hoje, segundo a própria casa (SAPL): câmara municipal ou assembleia. */
export function CamaraSecao({
  dados,
  nome,
  casa = "camara",
  limite,
}: {
  dados: Camara;
  /** "Câmara de Blumenau", "Assembleia de Roraima". */
  nome: string;
  casa?: "camara" | "assembleia";
  /** Mostra só os primeiros; o resto fica em "Ver todos". */
  limite?: number;
}) {
  const id = `${casa}-titulo`;
  return (
    <section aria-labelledby={id} className="revelar flex flex-col gap-3">
      <div>
        <h2 id={id} className="text-2xl">
          {nome} hoje <span className="text-muted-foreground">({dados.itens.length})</span>
        </h2>
        <p className="text-sm text-muted-foreground">
          Quem está no cargo agora, como a própria {casa === "camara" ? "câmara" : "assembleia"}{" "}
          publica: inclui suplentes que assumiram e o partido atual de cada um.
        </p>
      </div>
      <ListaPessoas
        limite={limite}
        pessoas={dados.itens.map((v) => ({
          id: v.id,
          href: `/${casa === "camara" ? "vereador" : "deputado-estadual"}/${v.id}`,
          nome: v.nome,
          foto: fotoDe(v),
          linhas: [
            [v.partido, v.titular ? null : "suplente"].filter(Boolean).join(" · "),
            `${[
              `${v.projetos} ${v.projetos === 1 ? "projeto" : "projetos"}`,
              `${v.proposicoes} proposições`,
              v.sessoes ? `em ${v.presencas ?? 0} de ${v.sessoes} sessões` : null,
            ]
              .filter(Boolean)
              .join(" · ")} (ano atual e anterior)`,
          ].filter(Boolean),
        }))}
      />
      <FonteRodape fonte={dados.fonte_nome} url={dados.fonte_url} atualizadoEm={dados.atualizado_em} />
    </section>
  );
}

function fotoDe(v: VereadorItem): string | null {
  return v.foto_tse && v.candidatura_id ? urlFotoTse(v.candidatura_id) : v.foto_url;
}

export function FotoVereador({
  vereador,
  tamanho = 44,
  decorativa = false,
}: {
  vereador: VereadorItem;
  tamanho?: number;
  /** Com o nome escrito ao lado, dentro do mesmo link: alt vazio. */
  decorativa?: boolean;
}) {
  const src = fotoDe(vereador);
  if (!src) return <Iniciais nome={vereador.nome} tamanho={tamanho} />;
  const altura = Math.round((tamanho * 4) / 3);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- fotos de servidores das câmaras e do TSE
    <img
      src={src}
      alt={decorativa ? "" : `Foto de ${vereador.nome}`}
      width={tamanho}
      height={altura}
      loading="lazy"
      className="shrink-0 rounded-[2px] bg-muted object-cover"
      style={{ width: tamanho, height: altura }}
    />
  );
}
