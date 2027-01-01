import { describe, expect, it } from "vitest";
import { comPreposicao, doEstado, UFS } from "@/lib/ufs";

describe("UFS", () => {
  it("são 27 unidades da federação", () => expect(UFS).toHaveLength(27));
  it("as siglas são únicas, com duas letras maiúsculas", () => {
    const siglas = UFS.map((u) => u.sigla);
    expect(new Set(siglas).size).toBe(27);
    for (const s of siglas) expect(s).toMatch(/^[A-Z]{2}$/);
  });
  it("todas têm nome, e os nomes são únicos", () => {
    for (const u of UFS) expect(u.nome.trim().length).toBeGreaterThan(0);
    expect(new Set(UFS.map((u) => u.nome)).size).toBe(27);
  });
  it("traz siglas e nomes conhecidos", () => {
    const por = Object.fromEntries(UFS.map((u) => [u.sigla, u.nome]));
    expect(por.DF).toBe("Distrito Federal");
    expect(por.SP).toBe("São Paulo");
    expect(por.AC).toBe("Acre");
  });
});

describe("doEstado", () => {
  it("usa a preposição certa", () => {
    expect(doEstado("PB")).toBe("da Paraíba");
    expect(doEstado("AC")).toBe("do Acre");
    expect(doEstado("PE")).toBe("de Pernambuco");
    expect(doEstado("MS")).toBe("de Mato Grosso do Sul");
  });
});

describe("comPreposicao", () => {
  it("distingue cidade, estado e país", () => {
    expect(comPreposicao("RJ", "3304557", "Rio de Janeiro")).toEqual({ de: "de Rio de Janeiro", em: "em Rio de Janeiro" });
    expect(comPreposicao("RJ", null, "Rio de Janeiro")).toEqual({ de: "do Rio de Janeiro", em: "no Rio de Janeiro" });
    expect(comPreposicao("BA", null, "Bahia")).toEqual({ de: "da Bahia", em: "na Bahia" });
    expect(comPreposicao("SP", undefined, "São Paulo")).toEqual({ de: "de São Paulo", em: "em São Paulo" });
    expect(comPreposicao(null, null, "Brasil")).toEqual({ de: "do Brasil", em: "no Brasil" });
  });
});
