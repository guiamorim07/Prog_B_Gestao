/**
 * Converte "DD/MM/AAAA" ou "AAAA-MM-DD" para ISO-8601 ("AAAA-MM-DDT00:00:00.000Z"),
 * formato exigido pelo Prisma em campos @db.Date quando enviados via JSON.
 */
export function parseDataParaIso(texto: string): string | null {
  const limpo = texto.trim();
  if (!limpo) return null;

  let ano: number;
  let mes: number;
  let dia: number;

  const brMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(limpo);
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(limpo);

  if (brMatch) {
    dia = Number(brMatch[1]);
    mes = Number(brMatch[2]);
    ano = Number(brMatch[3]);
  } else if (isoMatch) {
    ano = Number(isoMatch[1]);
    mes = Number(isoMatch[2]);
    dia = Number(isoMatch[3]);
  } else {
    return null;
  }

  const data = new Date(Date.UTC(ano, mes - 1, dia));
  if (
    data.getUTCFullYear() !== ano ||
    data.getUTCMonth() !== mes - 1 ||
    data.getUTCDate() !== dia
  ) {
    return null;
  }

  return data.toISOString();
}

export function formatarDataBR(iso?: string | null): string {
  if (!iso) return "—";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const dia = String(d.getUTCDate()).padStart(2, "0");
  const mes = String(d.getUTCMonth() + 1).padStart(2, "0");
  const ano = d.getUTCFullYear();
  return `${dia}/${mes}/${ano}`;
}

export function dataHojeBR(): string {
  const agora = new Date();
  const dia = String(agora.getDate()).padStart(2, "0");
  const mes = String(agora.getMonth() + 1).padStart(2, "0");
  const ano = agora.getFullYear();
  return `${dia}/${mes}/${ano}`;
}

export function formatarMoeda(valor: string | number): string {
  const num = Number(valor);
  if (!Number.isFinite(num)) return `R$ ${valor}`;
  return `R$ ${num.toFixed(2).replace(".", ",")}`;
}
