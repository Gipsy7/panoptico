import Link from "next/link";

import { formatarReais } from "@/lib/formato";

export type ValorLinha = {
  rotulo: string;
  detalhe?: string;
  valor: number;
  href?: string;
  nota?: string;
};

/** Nome, valor em reais e a barra proporcional ao maior da lista. */
export function BarraValor({ rotulo, detalhe, valor, maior, href, nota }: ValorLinha & { maior: number }) {
  const largura = maior > 0 ? Math.min(100, Math.max(1, (valor / maior) * 100)) : 0;
  return (
    <li className="group flex flex-col gap-1" title={`${rotulo}: ${formatarReais(valor)}`}>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="min-w-0">
          {href ? (
            <Link href={href} className="font-medium underline-offset-2 hover:underline">
              {rotulo}
            </Link>
          ) : (
            <span className="font-medium">{rotulo}</span>
          )}
          {detalhe && <span className="ml-1 text-sm text-muted-foreground">{detalhe}</span>}
        </span>
        <span className="shrink-0 font-medium tabular-nums">{formatarReais(valor, true)}</span>
      </div>
      {nota && <p className="text-sm text-muted-foreground">{nota}</p>}
      <div className="h-2 w-full rounded-[1px] bg-muted" aria-hidden>
        <div
          className="h-2 rounded-[1px] bg-chart-1 transition-opacity group-hover:opacity-80"
          style={{ width: `${largura}%` }}
        />
      </div>
    </li>
  );
}
