"use client";

import Link from "next/link";

import { BotaoAvisoLugar } from "@/components/botao-aviso-lugar";
import { useCidadeAchada } from "@/components/localizacao-home";
import { useLugar } from "@/components/lugar-escolhido";

const LINHA =
  "group flex min-h-12 items-center justify-between gap-3 py-3 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bronze";

/**
 * "O que você quer saber?": as perguntas da primeira tela da home. Com a cidade conhecida (achada
 * agora ou lembrada no aparelho), cada uma abre a resposta daquele lugar; sem cidade, abre a página
 * do assunto, e só a primeira pede a cidade, no campo logo acima.
 */
export function PerguntasHome() {
  const { cidade } = useCidadeAchada();
  const lembrado = useLugar();
  const lugar = cidade ?? lembrado;

  const perguntas = [
    {
      texto: "Como votou quem me representa?",
      href: lugar ? `/representantes?municipio=${lugar.ibge}` : "#cep",
      nota: lugar ? null : "Escolha a sua cidade acima",
    },
    {
      texto: "Quanto o gabinete gasta?",
      href: `/parlamentares?${lugar ? `uf=${lugar.uf}&` : ""}ordenar=gastos&ordem=desc`,
      nota: null,
    },
    {
      texto: "Quanto dinheiro federal chegou à minha cidade?",
      href: lugar ? `/cidade/${lugar.ibge}#ver-emendas` : "/impostos-e-repasses",
      nota: null,
    },
    { texto: "Em que dois parlamentares são diferentes?", href: "/comparar", nota: null },
  ];

  return (
    <section aria-labelledby="perguntas-titulo" className="flex max-w-md flex-col gap-2">
      <h2 id="perguntas-titulo" className="text-2xl leading-tight">
        O que você quer saber?
      </h2>
      <ul className="lista-fios flex flex-col">
        {perguntas.map((p) => (
          <li key={p.texto}>
            <Link href={p.href} className={LINHA}>
              <span className="flex flex-col">
                <span className="group-hover:underline group-hover:underline-offset-4">{p.texto}</span>
                {p.nota && <span className="text-sm font-normal text-muted-foreground">{p.nota}</span>}
              </span>
              <span aria-hidden className="text-xl leading-none text-bronze-texto">
                ›
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="flex flex-wrap gap-x-5 text-sm text-muted-foreground">
        <Link href="/parlamentares" className="alvo-link underline underline-offset-4">
          Todos os parlamentares
        </Link>
        <Link href="/projetos" className="alvo-link underline underline-offset-4">
          Projetos e votações
        </Link>
      </p>
      {lugar && (
        <div className="mt-4">
          <BotaoAvisoLugar key={lugar.ibge} uf={lugar.uf} ibge={lugar.ibge} nome={lugar.nome} convite />
        </div>
      )}
    </section>
  );
}
