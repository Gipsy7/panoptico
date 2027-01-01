import { LinkExterno } from "@/components/link-externo";
import type { DestinoEmendaItem, EmendasRelator } from "@/lib/api";
import { formatarData, formatarReais } from "@/lib/formato";

const TIPO: Record<string, string> = {
  convenio: "Convênio",
  especial: "Transferência especial",
};

/** Um convênio ou uma transferência especial ligada a emendas do parlamentar. */
export function LinhaDestino({ item }: { item: DestinoEmendaItem }) {
  const vigencia =
    item.inicio_vigencia && item.fim_vigencia
      ? `${formatarData(item.inicio_vigencia)} a ${formatarData(item.fim_vigencia)}`
      : null;
  return (
    <li className="flex flex-col gap-1 border-t pt-3 text-sm">
      <p className="font-medium">
        {item.beneficiario ?? (item.nome_omitido ? "MEI (nome omitido por conter CPF)" : "Beneficiário não informado")}
        {item.uf && <span className="font-normal text-muted-foreground"> · {item.uf}</span>}
        {!item.beneficiario && item.nome_omitido && item.beneficiario_cnpj && (
          <span className="block text-sm font-normal text-muted-foreground tabular-nums">
            CNPJ {item.beneficiario_cnpj}
          </span>
        )}
      </p>
      {item.objeto && <p>{item.objeto}</p>}
      <p className="text-muted-foreground">
        {TIPO[item.tipo] ?? item.tipo} {item.identificador} · emenda {item.emenda_codigo}
        {item.orgao_concedente && <> · {item.orgao_concedente}</>}
      </p>
      <p>
        Situação: <strong className="font-medium">{item.situacao ?? "não informada"}</strong>
        {item.relatorio_gestao && <> · relatório de gestão: {item.relatorio_gestao.toLowerCase()}</>}
      </p>
      <p className="tabular-nums">
        {item.valor_total !== null && <>Valor previsto {formatarReais(item.valor_total)}</>}
        {item.valor_repassado !== null && (
          <>
            {" "}
            · {item.tipo === "especial" ? "empenhado" : "liberado"}{" "}
            {formatarReais(item.valor_repassado)}
          </>
        )}
        {vigencia && <> · vigência {vigencia}</>}
      </p>
      <LinkExterno
        href={item.fonte_url}
        className="w-fit underline underline-offset-2"
      >
        {item.tipo === "especial"
          ? "Ver o registro oficial (TransfereGov)"
          : "Consultar o convênio no Portal da Transparência"}
      </LinkExterno>
    </li>
  );
}

export type IndicacaoRelator = EmendasRelator["itens"][number];

/** Uma indicação de emenda de relator (RP9), como está na planilha do Congresso. */
export function LinhaIndicacao({ i }: { i: IndicacaoRelator }) {
  return (
    <li className="flex flex-col gap-1 border-t pt-3 text-sm">
      <p className="font-medium">
        {i.beneficiario}
        {i.uf && <span className="font-normal text-muted-foreground"> · {i.uf}</span>}
      </p>
      {i.objeto && <p>{i.objeto}</p>}
      <p className="text-muted-foreground">
        {i.orgao ?? "Órgão não informado"} · registro nº {i.numero}
        {i.data_cadastro && <> · cadastrado em {formatarData(i.data_cadastro)}</>}
      </p>
      <p className="tabular-nums">Valor indicado {formatarReais(i.valor_solicitado)}</p>
    </li>
  );
}
