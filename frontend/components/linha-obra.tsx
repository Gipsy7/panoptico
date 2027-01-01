import { formatarData, formatarReaisCompacto } from "@/lib/formato";

/** O que a lista mostra de cada obra; só isso vai para o navegador. */
export type ObraLinha = {
  nome: string;
  url: string;
  situacao: string | null;
  valor: number | null;
  fim: string | null;
  tipo: string | null;
  executado: number | null;
  executor: string | null;
};

export function LinhaObra({ o }: { o: ObraLinha }) {
  return (
    <li className="flex flex-col gap-1 border-t border-border py-3">
      <a href={o.url} target="_blank" rel="noopener" className="font-medium underline-offset-4 hover:underline">
        {o.nome}
      </a>
      <p className="flex flex-wrap gap-x-3 text-sm text-muted-foreground">
        {o.situacao && <span className="font-medium text-foreground">{o.situacao}</span>}
        {o.valor != null && o.valor > 0 && <span>{formatarReaisCompacto(o.valor)} previstos</span>}
        {o.fim && <span>fim previsto: {formatarData(o.fim)}</span>}
        {o.tipo && <span>{o.tipo}</span>}
      </p>
      {o.executado != null && (
        <div className="flex items-center gap-2 text-sm">
          <div aria-hidden className="h-1.5 w-full max-w-60 rounded-[1px] bg-muted">
            <div
              className="h-1.5 rounded-[1px]"
              style={{ width: `${Math.min(100, Math.max(0, o.executado))}%`, background: "var(--tema-obras)" }}
            />
          </div>
          <span className="shrink-0 tabular-nums">
            {o.executado.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% executado
          </span>
        </div>
      )}
      {o.executor && <p className="text-xs text-muted-foreground">Quem executa: {o.executor}</p>}
    </li>
  );
}
