// Valor em reais por extenso (ex.: 1250.5 -> "mil duzentos e cinquenta reais e cinquenta centavos")
const UN = ["zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "onze", "doze", "treze", "quatorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove"];
const DEZ = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];
const CEM = ["", "cento", "duzentos", "trezentos", "quatrocentos", "quinhentos", "seiscentos", "setecentos", "oitocentos", "novecentos"];

function ate999(n: number): string {
  if (n === 0) return "";
  if (n === 100) return "cem";
  const c = Math.floor(n / 100), r = n % 100;
  const partes: string[] = [];
  if (c) partes.push(CEM[c]);
  if (r) {
    if (r < 20) partes.push(UN[r]);
    else {
      const d = Math.floor(r / 10), u = r % 10;
      partes.push(u ? `${DEZ[d]} e ${UN[u]}` : DEZ[d]);
    }
  }
  return partes.join(" e ");
}

function conector(resto: number) {
  return resto < 100 || resto % 100 === 0 ? " e " : " ";
}

function inteiroPorExtenso(n: number): string {
  if (n === 0) return "zero";
  const milhoes = Math.floor(n / 1_000_000);
  const milhares = Math.floor((n % 1_000_000) / 1000);
  const resto = n % 1000;
  let txt = "";
  if (milhoes) txt = milhoes === 1 ? "um milhão" : `${ate999(milhoes)} milhões`;
  const abaixoMilhao = milhares * 1000 + resto;
  if (milhares) {
    const m = milhares === 1 ? "mil" : `${ate999(milhares)} mil`;
    txt = txt ? txt + conector(abaixoMilhao) + m : m;
  }
  if (resto) {
    const r = ate999(resto);
    txt = txt ? txt + conector(resto) + r : r;
  }
  return txt;
}

export function valorPorExtenso(valor: number): string {
  const total = Math.round(Math.max(valor, 0) * 100);
  const reais = Math.floor(total / 100);
  const centavos = total % 100;
  const partes: string[] = [];
  if (reais) {
    const exato = reais % 1_000_000 === 0;
    partes.push(`${inteiroPorExtenso(reais)}${exato ? " de" : ""} ${reais === 1 ? "real" : "reais"}`);
  }
  if (centavos) partes.push(`${inteiroPorExtenso(centavos)} ${centavos === 1 ? "centavo" : "centavos"}`);
  if (!partes.length) return "zero real";
  return partes.join(" e ");
}
