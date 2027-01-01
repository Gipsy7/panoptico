import type { Metadata } from "next";
import Link from "next/link";

import { EsqueletoSecao } from "@/components/esqueleto-secao";
import { AvisoErro } from "@/components/aviso-erro";
import { AvisoSegundoTurno } from "@/components/aviso-segundo-turno";
import { CepForm } from "@/components/cep-form";
import { RegistrarBusca } from "@/components/registrar-busca";
import { Revelacao } from "@/components/revelacao";
import { CompartilharWhatsApp } from "@/components/compartilhar";
import { CompartilharCartao } from "@/components/compartilhar-cartao";
import { cargoDoVice } from "@/components/chapa";
import { LembrarLugar } from "@/components/lugar-escolhido";
import { EleitoresBarras } from "@/components/eleicao/eleitores-barras";
import { MaisVotados } from "@/components/eleicao/mais-votados";
import { FonteRodape } from "@/components/fonte-rodape";
import { CamaraSecao } from "@/components/camara-secao";
import { CanaisSecao } from "@/components/canais-secao";
import { EleitosSecao } from "@/components/eleitos-secao";
import { EleitosFuturosSecao } from "@/components/eleito-futuro";
import { ExecutivoSecao } from "@/components/executivo-secao";
import { Suspense } from "react";
import { BancadaDoPredio, CadeirasDoPredio } from "@/components/casa/blocos-predio";
import { PrediosRepresentantes, type PredioDados, type PessoaPredio } from "@/components/predios-representantes";
import { AbasDetalhe, type AbaDetalhe } from "@/components/painel/abas-detalhe";
import { CartaoNumero, GradeCartoes } from "@/components/painel/cartao-numero";
import { ListaPessoas } from "@/components/painel/lista-pessoas";
import {
  type Camara,
  type Chapa,
  type Executivo,
  type EmendasMunicipio,
  type ListaEleitos,
  type ParlamentarResumo,
  urlFotoDe,
  urlFotoTse,
  getDeputadosEstaduais,
  getEleitos2026,
  getAssembleia,
  getCamara,
  getCanais,
  getContas,
  getDinheiroFederal,
  getEleitores,
  getMaisVotados,
  getFornecedores,
  getFornecedoresPncp,
  getExecutivo,
  getEmendasMunicipio,
  getVereadores,
  getMunicipios,
  getRepresentantes,
} from "@/lib/api";
import { CARGOS, textoDoCargo } from "@/lib/cargos";
import { formatarCep, formatarReais, formatarReaisCompacto } from "@/lib/formato";
import { type PredioId, contagem, faixaEstado } from "@/lib/predios";
import { caminhoRepresentantes } from "@/lib/seo";
import { doEstado } from "@/lib/ufs";

export async function generateMetadata({ searchParams }: PageProps<"/representantes">): Promise<Metadata> {
  const sp = await searchParams;
  const cep = primeiro(sp.cep);
  const uf = primeiro(sp.uf);
  const municipio = primeiro(sp.municipio);
  if (!cep && !uf && !municipio) return { title: "Seus representantes" };
  const r = await getRepresentantes({ cep, uf, municipio });
  if (!r.ok) return { title: "Seus representantes", robots: { index: false, follow: true } };
  const { municipio: cidade, uf: ufDaBusca, estado } = r.dados.localizacao;
  // A canônica leva só o que define o conteúdo (estado e cidade). O CEP vira a cidade dele.
  const canonica = caminhoRepresentantes({ uf, municipio: municipio ?? r.dados.localizacao.codigo_ibge ?? undefined }, ufDaBusca);
  const lugar = cidade ? `${cidade}-${ufDaBusca}` : (estado ?? ufDaBusca);
  return {
    title: cidade ? `Quem te representa em ${lugar}` : `Quem representa ${lugar}`,
    description: cidade
      ? `Presidente, governador, senadores, deputados, prefeito e vereadores de ${lugar}, com o que cada um faz, gasta e vota. Dados oficiais, com fonte e data.`
      : `Senadores, deputados federais e estaduais e governo de ${lugar}, com o que cada um faz, gasta e vota. Dados oficiais, com fonte e data.`,
    alternates: { canonical: canonica },
  };
}

type Busca = { cep?: string; uf?: string; municipio?: string };

/** Quantos aparecem de cara em cada lista; o resto fica em "Ver todos". */
const LIMITE_LISTA = 8;

export default function RepresentantesPage({ searchParams }: PageProps<"/representantes">) {
  return (
    <>
    <Revelacao fallback={<EsqueletoSecao rotulo="Carregando representantes…" secoes={4} />}>
      {searchParams.then((sp) => (
        <Lista
          cep={primeiro(sp.cep)}
          uf={primeiro(sp.uf)}
          municipio={primeiro(sp.municipio)}
        />
      ))}
    </Revelacao>
    </>
  );
}

function primeiro(valor: string | string[] | undefined) {
  return Array.isArray(valor) ? valor[0] : valor;
}

async function Lista({ cep, uf, municipio }: Busca) {
  if (!cep && !uf && !municipio) {
    return <AvisoErro titulo="Faltou o CEP" mensagem="Digite um CEP para ver seus representantes." />;
  }

  const resultado = await getRepresentantes({ cep, uf, municipio });
  if (!resultado.ok && resultado.status === 404 && cep && !municipio) {
    // CEP que os Correios não têm: em geral o "CEP geral" (final 000) de cidade que usa CEP por rua.
    const geral = cep.replace(/\D/g, "").endsWith("000");
    return (
      <div className="flex flex-col gap-6">
        <RegistrarBusca forma="cep" resultado={false} />
        <AvisoErro
          titulo="Não encontramos esse CEP"
          mensagem={
            geral
              ? "Os Correios não têm esse CEP. Cidades com CEP por rua não usam o CEP terminado em 000: digite o CEP da sua rua ou escolha o estado e a cidade abaixo."
              : "Os Correios não têm esse CEP. Confira os números ou escolha o estado e a cidade abaixo."
          }
        />
        <div className="painel max-w-md">
          <CepForm semCepInicial />
        </div>
      </div>
    );
  }
  if (!resultado.ok) {
    const titulo =
      resultado.status === 404
        ? municipio
          ? "Não encontramos essa cidade"
          : "Não encontramos esse CEP"
        : resultado.status === 422
          ? "CEP inválido"
          : "Não deu para buscar agora";
    return (
      <>
        {resultado.status === 404 && <RegistrarBusca forma={cep ? "cep" : "cidade"} resultado={false} />}
        <AvisoErro titulo={titulo} mensagem={resultado.mensagem} />
      </>
    );
  }

  const { localizacao, deputados, senadores, atualizado_em } = resultado.dados;
  // Só o que os prédios e as listas precisam. Emendas, eleitores e dinheiro são os mais lentos e
  // entram depois, cada um no seu <Suspense>, sem segurar quem representa a pessoa.
  const [vereadoresResultado, estaduaisResultado, executivoResultado, canaisResultado, camaraResultado, assembleiaResultado, eleitos2026Resultado] = await Promise.all([
    localizacao.codigo_ibge ? getVereadores(localizacao.codigo_ibge) : null,
    getDeputadosEstaduais(localizacao.uf),
    getExecutivo(localizacao.uf, localizacao.codigo_ibge),
    localizacao.codigo_ibge ? getCanais(localizacao.codigo_ibge) : null,
    localizacao.codigo_ibge ? getCamara(localizacao.codigo_ibge) : null,
    getAssembleia(localizacao.uf),
    getEleitos2026(localizacao.uf),
  ]);
  const eleitos2026 = eleitos2026Resultado.ok ? eleitos2026Resultado.dados : null;
  const assembleia = assembleiaResultado.ok ? assembleiaResultado.dados : null;
  const camara = camaraResultado?.ok ? camaraResultado.dados : null;
  const municipiosDoEstado = !localizacao.municipio ? await getMunicipios(localizacao.uf) : null;
  const canais = canaisResultado?.ok ? canaisResultado.dados.itens : [];
  const executivo = executivoResultado.ok ? executivoResultado.dados : null;
  const vereadores = vereadoresResultado?.ok ? vereadoresResultado.dados : null;
  const estaduais = estaduaisResultado.ok ? estaduaisResultado.dados : null;
  const cidade = localizacao.municipio;
  const nomeEstado = localizacao.estado;
  const lugar = cidade ? `${cidade}/${localizacao.uf}` : nomeEstado;

  const nEleitos2026 = eleitos2026?.ano_eleicao
    ? eleitos2026.presidente.length +
      eleitos2026.governador.length +
      eleitos2026.senadores.length +
      eleitos2026.deputados_federais.length +
      eleitos2026.deputados_estaduais.length
    : 0;
  const nomeAssembleia = localizacao.uf === "DF" ? "Câmara Legislativa" : "Assembleia";
  const tituloEstaduais = localizacao.uf === "DF" ? "Deputados distritais" : `Deputados estaduais de ${nomeEstado}`;
  const eDF = localizacao.uf === "DF";
  const temCidade = Boolean(cidade) && !eDF;
  const predios = montarPredios({
    uf: localizacao.uf,
    nomeEstado,
    cidade: temCidade ? cidade : null,
    nomeAssembleia,
    executivo,
    senadores,
    deputados,
    atualizadoCongresso: atualizado_em,
    assembleia,
    estaduais,
    camara,
    vereadores,
  });

  const espera = <p className="text-sm text-muted-foreground">Carregando…</p>;
  const ibge = localizacao.codigo_ibge;
  const bancada = (predio: "senado" | "camara" | "assembleia" | "camaramun") => (
    <Suspense fallback={espera}>
      <BancadaDoPredio predio={predio} uf={localizacao.uf} ibge={ibge} nomeEstado={nomeEstado} />
    </Suspense>
  );
  const cadeiras = (casa: "camara" | "senado") => (
    <Suspense fallback={espera}>
      <CadeirasDoPredio casa={casa} />
    </Suspense>
  );
  const blocosDosPredios = {
    senado: (
      <>
        {bancada("senado")}
        {cadeiras("senado")}
      </>
    ),
    camara: (
      <>
        {bancada("camara")}
        {cadeiras("camara")}
      </>
    ),
    assembleia: bancada("assembleia"),
    ...(temCidade ? { camaramun: bancada("camaramun") } : {}),
  };

  // Cada lista existe UMA vez e só abre em gaveta: pelo botão "Ver a lista com os números" do painel
  // do prédio ou pelo cartão dos eleitos do topo. Sem índice nem abas: o painel dos prédios já diz
  // quem é cada grupo (repetir os mesmos nomes numa lista e em abas só duplicava a navegação).
  const abas: AbaDetalhe[] = [
    {
      id: "executivo",
      rotulo: "Executivo",
      secoes: [
        {
          id: "executivo",
          titulo: "Executivo",
          conteudo: executivo && <ExecutivoSecao dados={executivo} estado={nomeEstado} cidade={cidade} />,
        },
      ],
    },
    {
      id: "senado",
      rotulo: "Senado",
      secoes: [
        {
          id: "senado",
          titulo: "Senadores",
          conteudo: (
            <SecaoComEmendas
              titulo="Senadores"
              explicacao="Cada estado elege 3 senadores."
              parlamentares={senadores}
              ibge={ibge}
            />
          ),
        },
      ],
    },
    {
      id: "deputados-federais",
      rotulo: "Câmara dos Deputados",
      secoes: [
        {
          id: "deputados",
          titulo: "Deputados federais",
          conteudo: (
            <SecaoComEmendas
              titulo="Deputados federais"
              explicacao={`${nomeEstado} tem ${deputados.length} deputados federais na Câmara.`}
              parlamentares={deputados}
              ibge={ibge}
              limite={LIMITE_LISTA}
            />
          ),
        },
      ],
    },
    {
      id: "assembleia",
      rotulo: nomeAssembleia,
      secoes: [
        {
          id: "assembleia",
          titulo: `${nomeAssembleia} ${doEstado(localizacao.uf)}`,
          conteudo: assembleia && (
            <CamaraSecao
              dados={assembleia}
              casa="assembleia"
              nome={`${nomeAssembleia} ${doEstado(localizacao.uf)}`}
              limite={LIMITE_LISTA}
            />
          ),
        },
        {
          id: "estaduais",
          titulo: tituloEstaduais,
          conteudo: estaduais && estaduais.itens.length > 0 && (
            <EleitosSecao
              recolhido={Boolean(assembleia)}
              id="estaduais-titulo"
              titulo={tituloEstaduais}
              explicacao={`Eleitos em ${estaduais.ano_eleicao} para a ${localizacao.uf === "DF" ? "Câmara Legislativa" : "Assembleia Legislativa"}, segundo o TSE. Quem hoje está em outro cargo aparece indicado.`}
              dados={estaduais}
              limite={LIMITE_LISTA}
            />
          ),
        },
      ],
    },
  ];
  if (cidade) {
    abas.push({
      id: "municipal",
      rotulo: "Câmara municipal",
      secoes: [
        {
          id: "camara",
          titulo: `Câmara de ${cidade}`,
          conteudo: camara && <CamaraSecao dados={camara} nome={`Câmara de ${cidade}`} limite={LIMITE_LISTA} />,
        },
        {
          id: "vereadores",
          titulo: `Vereadores de ${cidade}`,
          conteudo: vereadores && vereadores.itens.length > 0 && (
            <EleitosSecao
              recolhido={Boolean(camara)}
              id="vereadores-titulo"
              titulo={`Vereadores de ${cidade}`}
              explicacao={`Eleitos em ${vereadores.ano_eleicao} para a câmara municipal, segundo o TSE. Um suplente pode ter assumido alguma vaga depois.`}
              dados={vereadores}
              limite={LIMITE_LISTA}
            />
          ),
        },
        { id: "canais", titulo: "Canais oficiais", conteudo: <CanaisSecao canais={canais} cidade={cidade} /> },
      ],
    });
  }
  if (nEleitos2026 > 0 && eleitos2026) {
    abas.push({
      id: "eleitos",
      rotulo: `Eleitos ${eleitos2026.ano_eleicao}`,
      secoes: [
        {
          id: "eleitos-2026",
          titulo: `Eleitos em ${eleitos2026.ano_eleicao}`,
          conteudo: <EleitosFuturosSecao dados={eleitos2026} estado={nomeEstado} />,
        },
      ],
    });
  }

  return (
    <article data-largura="larga" className="pagina-secoes">
      {ibge && cidade && <LembrarLugar ibge={ibge} nome={cidade} uf={localizacao.uf} />}
      <RegistrarBusca
        forma={cep ? "cep" : municipio ? "cidade" : "estado"}
        resultado
        uf={localizacao.uf}
        ibge={localizacao.codigo_ibge}
      />
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <p className="sobretitulo">
            Quem decide por {lugar}
            {localizacao.cep && ` · CEP ${formatarCep(localizacao.cep)}`}
          </p>
          <h1 className="titulo-pagina">{temCidade ? "Três andares de poder" : "Dois andares de poder"}</h1>
          <p className="text-muted-foreground">
            {temCidade
              ? "Quem decide sobre a sua vida mora em três andares: o país, o estado e a cidade. Toque ou clique num prédio para ver quem trabalha lá e o que faz."
              : "Quem decide sobre a sua vida mora em andares: o país e o estado. Toque ou clique num prédio para ver quem trabalha lá e o que faz."}
          </p>
        </div>

        <PrediosRepresentantes
          predios={predios}
          blocos={blocosDosPredios}
          faixaEstado={faixaEstado(localizacao.uf, nomeEstado)}
          faixaCidade={temCidade && cidade ? cidade.toUpperCase() : null}
          voce={`Você, em ${temCidade && cidade ? cidade : nomeEstado}`}
          teto={{
            cidade:
              temCidade && cidade && camara?.populacao
                ? {
                    nome: cidade,
                    uf: localizacao.uf,
                    populacao: camara.populacao,
                    subsidioUf: assembleia?.subsidio ?? null,
                  }
                : undefined,
            estado: assembleia
              ? { uf: localizacao.uf, subsidio: assembleia.subsidio ?? null, nomeCasa: eDF ? "Câmara Legislativa" : "Assembleia Legislativa" }
              : undefined,
          }}
        />
        {nEleitos2026 > 0 && eleitos2026 && (
          <a
            href="#ver-eleitos-2026"
            className="flex min-h-11 flex-col gap-1 rounded-[var(--radius)] border border-border bg-card p-3 hover:border-foreground/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bronze sm:p-4"
          >
            <span className="text-sm text-muted-foreground">
              Eleitos em {eleitos2026.ano_eleicao} · posse em {(eleitos2026.ano_eleicao ?? 0) + 1}
            </span>
            <span className="numero text-[1.375rem] leading-none">
              {nEleitos2026.toLocaleString("pt-BR")}{" "}
              <span className="text-base text-muted-foreground">{nEleitos2026 === 1 ? "eleito" : "eleitos"}</span>
            </span>
            <span className="text-sm text-bronze-texto">Ver a lista ›</span>
          </a>
        )}

        {(() => {
          const caminhoCompartilhar = localizacao.codigo_ibge
            ? `/representantes?municipio=${localizacao.codigo_ibge}`
            : `/representantes?uf=${localizacao.uf}`;
          const textoCompartilhar = `Veja quem representa ${lugar} no Congresso e para onde foi o dinheiro da cidade:`;
          const whatsapp = <CompartilharWhatsApp caminho={caminhoCompartilhar} texto={textoCompartilhar} />;
          // O cartão "Quem decide por [cidade]" existe só para município; estado fica com o link.
          return localizacao.codigo_ibge ? (
            <CompartilharCartao
              caminho={caminhoCompartilhar}
              cartao={`/cidade/${localizacao.codigo_ibge}/cartao`}
              nomeArquivo={cidade ?? lugar}
              texto={textoCompartilhar}
            >
              {whatsapp}
            </CompartilharCartao>
          ) : (
            whatsapp
          );
        })()}

        <AvisoSegundoTurno
          uf={localizacao.uf}
          href={
            localizacao.cep
              ? `/segundo-turno?cep=${localizacao.cep}`
              : localizacao.codigo_ibge
                ? `/segundo-turno?municipio=${localizacao.codigo_ibge}`
                : `/segundo-turno?uf=${localizacao.uf}`
          }
        />
      </div>

      {ibge && (
        <Suspense fallback={<EsqueletoSecao rotulo="Carregando os eleitores…" secoes={2} />}>
          <EleitoresEMaisVotados ibge={ibge} />
        </Suspense>
      )}

      <Suspense fallback={<EsqueletoSecao rotulo="Carregando o dinheiro federal…" />}>
        <FederalDoEstado uf={localizacao.uf} nomeEstado={nomeEstado} ibge={ibge} cidade={cidade} />
      </Suspense>

      {ibge && cidade && (
        <Suspense fallback={<EsqueletoSecao rotulo="Carregando o dinheiro da cidade…" linhas={5} />}>
          <DinheiroDaCidade ibge={ibge} cidade={cidade} uf={localizacao.uf} />
        </Suspense>
      )}

      <AbasDetalhe
        titulo="Mais listas"
        abas={abas}
        soGaveta
        jaTemEntrada={[...predios.map((p) => p.destino).filter((d): d is string => Boolean(d)), "eleitos-2026"]}
      />

      <Link
        href={`/parlamentares?uf=${localizacao.uf}`}
        className="alvo-link self-start text-sm font-medium text-primary underline underline-offset-4"
      >
        Comparar os números de todos de {nomeEstado}
      </Link>
      <div className="flex flex-col gap-1">
        <Link
          href={`/projetos?esfera=federal&votacao=com&uf=${localizacao.uf}`}
          className="alvo-link self-start text-sm font-medium text-primary underline underline-offset-4"
        >
          Veja como votaram em projetos do Congresso (com quem representa {nomeEstado})
        </Link>
        <Link
          href={`/projetos?uf=${localizacao.uf}`}
          className="alvo-link self-start text-sm font-medium text-primary underline underline-offset-4"
        >
          Projetos e votações da assembleia e das câmaras de {nomeEstado}
        </Link>
      </div>

      {municipiosDoEstado?.ok && municipiosDoEstado.dados.length > 0 && (
        <details className="painel">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bronze">
            Ver quem representa cada cidade de {nomeEstado} ({municipiosDoEstado.dados.length.toLocaleString("pt-BR")})
          </summary>
          <ul className="mt-2 grid grid-cols-1 gap-x-4 sm:grid-cols-2">
            {municipiosDoEstado.dados.map((m) => (
              <li key={m.ibge}>
                <Link
                  href={caminhoRepresentantes({ uf: m.uf, municipio: m.ibge })}
                  className="alvo-link text-sm underline underline-offset-2"
                >
                  {m.nome}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}

      <FonteRodape fonte="Dados Abertos da Câmara e do Senado" atualizadoEm={atualizado_em} />
    </article>
  );
}

async function EleitoresEMaisVotados({ ibge }: { ibge: string }) {
  const [eleitores, maisVotados] = await Promise.all([getEleitores(ibge), getMaisVotados(ibge)]);
  return (
    <>
      {eleitores.ok && <EleitoresBarras d={eleitores.dados} />}
      {maisVotados.ok && <MaisVotados d={maisVotados.dados} />}
    </>
  );
}

async function FederalDoEstado({
  uf,
  nomeEstado,
  ibge,
  cidade,
}: {
  uf: string;
  nomeEstado: string;
  ibge: string | null;
  cidade: string | null;
}) {
  const resultado = await getDinheiroFederal();
  const federal = resultado.ok ? resultado.dados : null;
  const federalUf = federal?.ufs.find((u) => u.uf === uf) ?? null;
  if (!federal || federal.sem_dados || !federalUf) return null;
  return (
    <section aria-labelledby="federal-titulo" className="flex flex-col gap-2">
      <h2 id="federal-titulo" className="text-2xl">
        Quanto a União arrecadou e repassou em {nomeEstado}
      </h2>
      <dl className="grid grid-cols-2 gap-4">
        <div>
          <dt className="text-sm text-muted-foreground">Arrecadado em {federal.ano}</dt>
          <dd className="numero text-2xl">
            {federalUf.arrecadacao != null ? formatarReaisCompacto(federalUf.arrecadacao) : "sem dado"}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">Repassado em {federal.ano}</dt>
          <dd className="numero text-2xl">
            {federalUf.repasse != null ? formatarReaisCompacto(federalUf.repasse) : "sem dado"}
          </dd>
        </div>
      </dl>
      <div className="flex flex-wrap gap-x-5">
        <Link
          href={`/impostos-e-repasses/${uf}`}
          className="alvo-link text-sm font-medium text-primary underline underline-offset-4"
        >
          Ver {nomeEstado} no mapa
        </Link>
        {ibge && cidade && (
          <Link
            href={`/impostos-e-repasses/${uf}/${ibge}`}
            className="alvo-link text-sm font-medium text-primary underline underline-offset-4"
          >
            Ver {cidade} no mapa
          </Link>
        )}
      </div>
      <FonteRodape
        fonte={federal.fontes[0]?.nome ?? "Tesouro Nacional e Receita Federal"}
        url={federal.fontes[0]?.url}
        atualizadoEm={federal.fontes.map((f) => f.atualizado_em).filter((d): d is string => Boolean(d)).sort()[0] ?? null}
      />
    </section>
  );
}

type PropsSecao = {
  titulo: string;
  explicacao: string;
  parlamentares: ParlamentarResumo[];
  limite?: number;
};

/** A lista fica numa gaveta fechada e espera as emendas ("Enviou R$ X") sem segurar os prédios. */
function SecaoComEmendas({ ibge, ...props }: PropsSecao & { ibge: string | null }) {
  if (!ibge) return <Secao {...props} emendas={null} />;
  return (
    <Suspense fallback={<EsqueletoSecao rotulo={`Carregando ${props.titulo.toLowerCase()}…`} linhas={6} />}>
      <SecaoEsperandoEmendas ibge={ibge} {...props} />
    </Suspense>
  );
}

async function SecaoEsperandoEmendas({ ibge, ...props }: PropsSecao & { ibge: string }) {
  const r = await getEmendasMunicipio(ibge);
  return <Secao {...props} emendas={r.ok ? r.dados : null} />;
}

function Secao({
  titulo,
  explicacao,
  parlamentares,
  emendas,
  limite,
}: PropsSecao & { emendas: EmendasMunicipio | null }) {
  const enviado = new Map(emendas?.parlamentares.map((e) => [e.parlamentar.id, e.total]));
  const destaque = (id: number) => {
    const valor = enviado.get(id);
    return valor && emendas
      ? `Enviou ${formatarReais(valor, true)} para ${emendas.municipio.nome}`
      : undefined;
  };
  return (
    <section className="flex flex-col gap-3" aria-labelledby={`secao-${titulo}`}>
      <div>
        <h2 id={`secao-${titulo}`} className="text-2xl">
          {titulo} <span className="text-muted-foreground">({parlamentares.length})</span>
        </h2>
        <p className="text-sm text-muted-foreground">{explicacao}</p>
      </div>
      {parlamentares.length === 0 ? (
        <p className="text-muted-foreground">Nenhum dado carregado ainda.</p>
      ) : (
        <ListaPessoas
          limite={limite}
          pessoas={parlamentares.map((p) => ({
            id: p.id,
            href: `/parlamentar/${p.id}`,
            nome: p.nome_parlamentar,
            foto: p.foto_url,
            retrato: "federal",
            linhas: [[p.partido, p.uf].filter(Boolean).join(" · ")],
            destaque: destaque(p.id),
          }))}
        />
      )}
    </section>
  );
}

/** Data mais antiga entre as informadas (a mais conservadora). */
function dataMaisAntiga(datas: (string | null | undefined)[]) {
  const validas = datas.filter((d): d is string => Boolean(d)).sort();
  return validas[0] ?? null;
}

/** Resumo do dinheiro da cidade em cartões; cada um leva à página /cidade/[ibge]. */
async function DinheiroDaCidade({ ibge, cidade, uf }: { ibge: string; cidade: string; uf: string }) {
  const [emendasR, contasR, fornecedoresR, pncpR] = await Promise.all([
    getEmendasMunicipio(ibge),
    getContas(ibge),
    getFornecedores(ibge),
    getFornecedoresPncp(ibge),
  ]);
  const emendas = emendasR.ok ? emendasR.dados : null;
  const contas = contasR.ok ? contasR.dados : null;
  const fornecedores = fornecedoresR.ok ? fornecedoresR.dados : null;
  const fornecedoresPncp = pncpR.ok ? pncpR.dados : null;
  // Maior fornecedor nomeado: o maior valor pago pelo TCE; sem ele, o maior contrato do PNCP.
  const tce = (fornecedores?.orgaos ?? [])
    .flatMap((o) => o.itens)
    .filter((f) => f.documento)
    .sort((a, b) => b.valor_pago - a.valor_pago)[0];
  const pncp = fornecedoresPncp?.itens.find((f) => !f.ente_publico && f.fornecedor);
  const maior = tce
    ? { nome: tce.fornecedor, valor: tce.valor_pago, ano: fornecedores!.ano, fonte: "Pago, segundo o Tribunal de Contas" }
    : pncp
      ? { nome: pncp.fornecedor!, valor: pncp.valor, ano: fornecedoresPncp!.ano, fonte: "Em contratos, segundo o PNCP" }
      : null;
  const gastoInformado = contas && contas.despesa_paga && contas.despesa_por_habitante != null;
  const temEmendas = emendas && emendas.total > 0;
  if (!temEmendas && !gastoInformado && !maior) return null;
  const href = `/cidade/${ibge}`;
  return (
    <section aria-labelledby="dinheiro-titulo" className="flex flex-col gap-3">
      <h2 id="dinheiro-titulo" className="text-2xl">
        Dinheiro de {cidade}
      </h2>
      <GradeCartoes rotulo={`Dinheiro de ${cidade}`}>
        {temEmendas && (
          <CartaoNumero
            destino="emendas"
            href={href}
            rotulo={`Emendas pagas desde ${emendas.desde}`}
            valor={formatarReaisCompacto(emendas.total)}
            apoio={
              emendas.por_habitante != null && emendas.media_uf_por_habitante != null
                ? `${formatarReais(emendas.por_habitante, true)} por morador · média de ${uf}: ${formatarReais(emendas.media_uf_por_habitante, true)}`
                : undefined
            }
          />
        )}
        {gastoInformado && contas && (
          <CartaoNumero
            destino="contas"
            href={href}
            rotulo={`Prefeitura gastou por morador em ${contas.ano}`}
            valor={formatarReais(contas.despesa_por_habitante!, true)}
            apoio={
              contas.media_uf_despesa_por_habitante != null
                ? `Média dos municípios de ${uf}: ${formatarReais(contas.media_uf_despesa_por_habitante, true)}`
                : undefined
            }
          />
        )}
        {maior && (
          <CartaoNumero
            destino="fornecedores"
            href={href}
            rotulo={`Maior fornecedor em ${maior.ano}`}
            valor={formatarReaisCompacto(maior.valor)}
            apoio={`${maior.nome}. ${maior.fonte}`}
          />
        )}
      </GradeCartoes>
      <FonteRodape
        fonte="Portal da Transparência, Tesouro Nacional, Tribunais de Contas e PNCP"
        url="/sobre-as-fontes"
        atualizadoEm={dataMaisAntiga([
          temEmendas ? emendas?.atualizado_em : null,
          gastoInformado ? contas?.atualizado_em : null,
          maior ? (tce ? fornecedores?.atualizado_em : fornecedoresPncp?.atualizado_em) : null,
        ])}
      />
    </section>
  );
}

/** Quantos rostos aparecem no painel de cada prédio; a lista inteira fica na gaveta. */
const ROSTOS = 6;

const AVISO_EXECUTIVO = "Mudanças depois da eleição (renúncia, cassação, posse do vice) ainda não aparecem aqui.";

/** Titular e vice, nesta ordem: o painel do prédio mostra os dois lado a lado (`Chapa`). */
function pessoasChapa(c: Chapa): PessoaPredio[] {
  const titular: PessoaPredio = {
    chave: `chapa-${c.titular.id}`,
    nome: c.titular.nome_urna,
    partido: c.titular.partido,
    detalhe: `${c.cargo} · eleição de ${c.ano_eleicao}`,
    cargo: c.cargo,
    foto: c.titular.foto ? urlFotoDe(c.titular) : null,
    href: `/eleito/${c.titular.id}`,
  };
  if (!c.vice) return [titular];
  return [
    titular,
    {
      chave: `chapa-${c.vice.id}`,
      nome: c.vice.nome_urna,
      partido: c.vice.partido,
      detalhe: `${cargoDoVice(c.cargo)} · eleição de ${c.ano_eleicao}`,
      cargo: cargoDoVice(c.cargo),
      foto: c.vice.foto ? urlFotoDe(c.vice) : null,
      href: `/eleito/${c.vice.id}`,
    },
  ];
}

function pessoasParlamentares(lista: ParlamentarResumo[]): PessoaPredio[] {
  return lista.slice(0, ROSTOS).map((p) => ({
    chave: `p-${p.id}`,
    nome: p.nome_parlamentar,
    partido: p.partido,
    detalhe: null,
    foto: p.foto_url,
    href: `/parlamentar/${p.id}`,
  }));
}

/** Câmara municipal ou assembleia, segundo a própria casa (SAPL). */
function pessoasDaCasa(dados: Camara, rota: "vereador" | "deputado-estadual"): PessoaPredio[] {
  return dados.itens.slice(0, ROSTOS).map((v) => ({
    chave: `v-${v.id}`,
    nome: v.nome,
    partido: v.partido,
    detalhe: v.titular ? null : "suplente",
    foto: v.foto_tse && v.candidatura_id ? urlFotoTse(v.candidatura_id) : v.foto_url,
    href: `/${rota}/${v.id}`,
  }));
}

/** Eleitos do TSE, quando a casa ainda não tem os dados dela carregados. */
function pessoasDoTse(dados: ListaEleitos): PessoaPredio[] {
  return dados.itens.slice(0, ROSTOS).map((e) => ({
    chave: `e-${e.id}`,
    nome: e.nome_urna,
    partido: e.partido,
    detalhe: null,
    foto: e.foto ? urlFotoDe(e) : null,
    href: `/eleito/${e.id}`,
  }));
}

function montarPredios({
  uf,
  nomeEstado,
  cidade,
  nomeAssembleia,
  executivo,
  senadores,
  deputados,
  atualizadoCongresso,
  assembleia,
  estaduais,
  camara,
  vereadores,
}: {
  uf: string;
  nomeEstado: string;
  /** Nulo na busca só por estado e no DF (que não tem prefeitura nem câmara municipal). */
  cidade: string | null;
  nomeAssembleia: string;
  executivo: Executivo | null;
  senadores: ParlamentarResumo[];
  deputados: ParlamentarResumo[];
  atualizadoCongresso: string | null;
  assembleia: Camara | null;
  estaduais: ListaEleitos | null;
  camara: Camara | null;
  vereadores: ListaEleitos | null;
}): PredioDados[] {
  const eDF = uf === "DF";
  const fonteExecutivo = executivo
    ? { nome: executivo.fonte_nome, url: executivo.fonte_url, atualizadoEm: executivo.atualizado_em }
    : null;
  const fonteCongresso = { nome: "Dados Abertos da Câmara e do Senado", atualizadoEm: atualizadoCongresso };
  const base = { aviso: null, extra: null };

  const exec = (
    id: PredioId,
    chapa: Chapa | null | undefined,
    p: Pick<PredioDados, "nivel" | "nome" | "oficial" | "faz" | "fazOficial" | "rotulo" | "sub" | "tituloPessoas">,
  ): PredioDados => ({
    ...base,
    ...p,
    id,
    total: chapa ? 1 : 0,
    pessoas: chapa ? pessoasChapa(chapa) : [],
    destino: "executivo",
    aviso: AVISO_EXECUTIVO,
    fonte: fonteExecutivo,
  });

  const lista: PredioDados[] = [
    exec("planalto", executivo?.presidente, {
      nivel: "País · Brasília",
      nome: "Palácio do Planalto",
      oficial: "Poder Executivo federal",
      faz: CARGOS.presidente.faz,
      fazOficial: CARGOS.presidente.fazOficial,
      rotulo: "Palácio do Planalto",
      sub: "1 presidente",
      tituloPessoas: "Quem ocupa o cargo",
    }),
    {
      ...base,
      id: "senado",
      nivel: "País · Brasília",
      nome: "Senado Federal",
      oficial: "Casa legislativa da União",
      faz: CARGOS.senador.faz,
      fazOficial: CARGOS.senador.fazOficial,
      rotulo: "Senado",
      sub: contagem(senadores.length, "senador", "senadores"),
      total: senadores.length,
      tituloPessoas: `Senadores de ${nomeEstado} (${senadores.length})`,
      pessoas: pessoasParlamentares(senadores),
      destino: "senado",
      fonte: fonteCongresso,
    },
    {
      ...base,
      id: "camara",
      nivel: "País · Brasília",
      nome: "Câmara dos Deputados",
      oficial: "Casa legislativa da União",
      faz: `${CARGOS["deputado-federal"].faz} ${nomeEstado} tem ${deputados.length} deles.`,
      fazOficial: CARGOS["deputado-federal"].fazOficial,
      rotulo: "Câmara",
      sub: contagem(deputados.length, "deputado", "deputados"),
      total: deputados.length,
      tituloPessoas: `Deputados federais de ${nomeEstado} (${deputados.length})`,
      pessoas: pessoasParlamentares(deputados),
      destino: "deputados",
      fonte: fonteCongresso,
    },
    exec("governo", executivo?.governador, {
      nivel: `Estado · ${nomeEstado}`,
      nome: `Governo ${doEstado(uf)}`,
      oficial: eDF ? "Poder Executivo do Distrito Federal" : "Poder Executivo estadual",
      faz: textoDoCargo(CARGOS.governador, eDF).faz,
      fazOficial: textoDoCargo(CARGOS.governador, eDF).fazOficial,
      rotulo: eDF ? "Governo do DF" : "Governo do estado",
      sub: "1 governador",
      tituloPessoas: "Quem ocupa o cargo",
    }),
  ];

  const nAssembleia = assembleia?.itens.length ?? estaduais?.itens.length ?? 0;
  lista.push({
    ...base,
    id: "assembleia",
    nivel: `Estado · ${nomeEstado}`,
    nome: eDF ? "Câmara Legislativa" : "Assembleia Legislativa",
    oficial: eDF ? "Câmara Legislativa do Distrito Federal" : `Assembleia Legislativa ${doEstado(uf)}`,
    faz: textoDoCargo(CARGOS["deputado-estadual"], eDF).faz,
    fazOficial: textoDoCargo(CARGOS["deputado-estadual"], eDF).fazOficial,
    rotulo: nomeAssembleia,
    sub: nAssembleia > 0 ? contagem(nAssembleia, "deputado", "deputados") : "sem dados ainda",
    total: nAssembleia,
    tituloPessoas: `${eDF ? "Deputados distritais" : "Deputados estaduais"} (${nAssembleia})`,
    pessoas: assembleia
      ? pessoasDaCasa(assembleia, "deputado-estadual")
      : estaduais
        ? pessoasDoTse(estaduais)
        : [],
    destino: nAssembleia > 0 ? (assembleia ? "assembleia" : "estaduais") : null,
    aviso:
      !assembleia && estaduais && nAssembleia > 0
        ? `Esta casa ainda não tem presença e projetos carregados. Aqui aparecem só os eleitos de ${estaduais.ano_eleicao}, pelo TSE.`
        : null,
    fonte: assembleia
      ? { nome: assembleia.fonte_nome, url: assembleia.fonte_url, atualizadoEm: assembleia.atualizado_em }
      : estaduais
        ? { nome: estaduais.fonte_nome, url: estaduais.fonte_url, atualizadoEm: estaduais.atualizado_em }
        : null,
  });

  if (cidade) {
    const nVereadores = camara?.itens.length ?? vereadores?.itens.length ?? 0;
    lista.push(
      exec("prefeitura", executivo?.prefeito, {
        nivel: `Cidade · ${cidade}`,
        nome: `Prefeitura de ${cidade}`,
        oficial: "Poder Executivo municipal",
        faz: CARGOS.prefeito.faz,
        fazOficial: CARGOS.prefeito.fazOficial,
        rotulo: "Prefeitura",
        sub: "1 prefeito",
        tituloPessoas: "Quem ocupa o cargo",
      }),
      {
        ...base,
        id: "camaramun",
        nivel: `Cidade · ${cidade}`,
        nome: `Câmara de Vereadores de ${cidade}`,
        oficial: "Câmara Municipal",
        faz: CARGOS.vereador.faz,
        fazOficial: CARGOS.vereador.fazOficial,
        rotulo: "Câmara de Vereadores",
        sub: nVereadores > 0 ? contagem(nVereadores, "vereador", "vereadores") : "sem dados ainda",
        total: nVereadores,
        tituloPessoas: `Vereadores (${nVereadores})`,
        pessoas: camara ? pessoasDaCasa(camara, "vereador") : vereadores ? pessoasDoTse(vereadores) : [],
        destino: nVereadores > 0 ? (camara ? "camara" : "vereadores") : null,
        aviso:
          !camara && vereadores && nVereadores > 0
            ? `${cidade} ainda não tem os dados da câmara municipal (presença e votações) carregados. Aqui aparecem só os eleitos de ${vereadores.ano_eleicao}, pelo TSE.`
            : null,
        fonte: camara
          ? { nome: camara.fonte_nome, url: camara.fonte_url, atualizadoEm: camara.atualizado_em }
          : vereadores
            ? { nome: vereadores.fonte_nome, url: vereadores.fonte_url, atualizadoEm: vereadores.atualizado_em }
            : null,
      },
    );
  }
  return lista;
}
