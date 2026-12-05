import { useState } from "react";
import { createPortal } from "react-dom";
import type { Venda, Veiculo, Cliente, Parcela } from "@/types";
import { EMPRESA } from "@/config/empresa";
import { formatMoeda, hojeISO } from "@/lib/format";
import { dataPorExtenso } from "@/lib/contrato-format";
import { valorPorExtenso } from "@/lib/extenso";
import { Modal } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select, Field } from "@/components/ui/Input";
import { Printer } from "lucide-react";

export type AlvoRecibo = { tipo: "entrada" } | { tipo: "parcela"; parcela: Parcela };

const FORMAS = ["PIX", "Dinheiro", "Cartão de débito", "Cartão de crédito", "Transferência bancária", "Veículo na troca", "Outra"];

interface DadosRecibo {
  numero: string;
  valor: number;
  data: string;
  forma: string;
  referente: string;
  saldo: number;
  saldoLabel: string;
}

function ReciboVia({ d, cliente, via }: { d: DadosRecibo; cliente: Cliente; via: string }) {
  return (
    <div className="recibo-via">
      <div className="recibo-topo">
        <div>
          <p className="recibo-empresa">{EMPRESA.nomeCurto.toUpperCase()}</p>
          <p className="recibo-sub">
            {EMPRESA.nome} — CNPJ {EMPRESA.cnpj}
            <br />
            {EMPRESA.endereco}, {EMPRESA.cidade} — WhatsApp {EMPRESA.whatsapp}
          </p>
        </div>
        <div className="recibo-box">
          <p className="recibo-titulo">RECIBO</p>
          <p>Nº {d.numero}</p>
          <p className="recibo-valor">{formatMoeda(d.valor)}</p>
        </div>
      </div>

      <p className="recibo-texto">
        Recebemos de <strong>{cliente.nome.toUpperCase()}</strong>
        {cliente.cpf ? <>, CPF nº {cliente.cpf}</> : null}, a importância de{" "}
        <strong>{formatMoeda(d.valor)}</strong> ({valorPorExtenso(d.valor)}), referente a {d.referente}, paga via{" "}
        <strong>{d.forma}</strong>.
      </p>
      {d.saldo > 0.009 ? (
        <p className="recibo-texto">{d.saldoLabel}: <strong>{formatMoeda(d.saldo)}</strong>.</p>
      ) : (
        <p className="recibo-texto"><strong>Veículo quitado.</strong></p>
      )}
      <p className="recibo-texto">Para clareza, firmamos o presente recibo dando plena quitação do valor acima.</p>

      <p className="recibo-data">{EMPRESA.cidade}, {dataPorExtenso(d.data)}.</p>

      <div className="recibo-assinatura">
        {EMPRESA.proprietario} — {EMPRESA.nome}
        <br />
        CNPJ {EMPRESA.cnpj}
      </div>
      <p className="recibo-via-label">{via}</p>
    </div>
  );
}

export function ReciboDoc({ d, cliente }: { d: DadosRecibo; cliente: Cliente }) {
  return (
    <div className="contrato-doc recibo-doc">
      <ReciboVia d={d} cliente={cliente} via="1ª via — Cliente" />
      <div className="recibo-corte">✂ - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -</div>
      <ReciboVia d={d} cliente={cliente} via="2ª via — Loja" />
    </div>
  );
}

export function ReciboModal({
  alvo,
  onClose,
  venda,
  veiculo,
  cliente,
  parcelas,
}: {
  alvo: AlvoRecibo | null;
  onClose: () => void;
  venda: Venda;
  veiculo: Veiculo | undefined;
  cliente: Cliente;
  parcelas: Parcela[];
}) {
  const [forma, setForma] = useState("PIX");
  const [outra, setOutra] = useState("");
  const [data, setData] = useState<string | null>(null);
  if (!alvo) return null;

  const carro = veiculo
    ? `${veiculo.marca} ${veiculo.modelo} ${veiculo.anoFab}/${veiculo.anoMod}, placa ${veiculo.placa || "—"}`
    : "veículo";
  const totalParcelas = parcelas.length;
  const saldoAtual = parcelas.reduce((s, p) => s + (p.valorDevido - p.valorPago), 0);
  const codigo = venda.id.replace(/-/g, "").slice(0, 6).toUpperCase();

  let base: Omit<DadosRecibo, "forma" | "data"> & { dataPadrao: string };
  if (alvo.tipo === "entrada") {
    base = {
      numero: `${codigo}-E`,
      valor: venda.valorEntrada,
      referente: `ENTRADA na compra do veículo ${carro}`,
      saldo: Math.max(venda.valorVenda - venda.valorEntrada, 0),
      saldoLabel: `Valor total do veículo ${formatMoeda(venda.valorVenda)} — saldo restante após a entrada`,
      dataPadrao: venda.data,
    };
  } else {
    const p = alvo.parcela;
    const parcial = p.valorPago < p.valorDevido - 0.009;
    base = {
      numero: `${codigo}-P${String(p.numero).padStart(2, "0")}`,
      valor: p.valorPago,
      referente: `PARCELA ${p.numero}/${totalParcelas}${parcial ? " (pagamento parcial)" : ""}, com vencimento em ${p.dataVencimento.split("-").reverse().join("/")}, da compra do veículo ${carro}`,
      saldo: saldoAtual,
      saldoLabel: "Saldo devedor restante",
      dataPadrao: p.dataPagamento || hojeISO(),
    };
  }
  const d: DadosRecibo = {
    ...base,
    data: data ?? base.dataPadrao,
    forma: forma === "Outra" ? outra || "outra forma" : forma,
  };

  function fechar() {
    setData(null);
    onClose();
  }

  return (
    <>
      <Modal open onClose={fechar} title={alvo.tipo === "entrada" ? "Recibo da entrada" : `Recibo da parcela ${alvo.parcela.numero}`} wide>
        <div className="flex flex-col sm:grid sm:grid-cols-2 gap-3 mb-4 no-print">
          <Field label="Forma de pagamento">
            <Select value={forma} onChange={(e) => setForma(e.target.value)}>
              {FORMAS.map((f) => <option key={f}>{f}</option>)}
            </Select>
          </Field>
          <Field label="Data do recebimento">
            <Input type="date" value={d.data} onChange={(e) => setData(e.target.value)} />
          </Field>
          {forma === "Outra" && (
            <div className="sm:col-span-2">
              <Field label="Qual?">
                <Input value={outra} onChange={(e) => setOutra(e.target.value)} />
              </Field>
            </div>
          )}
        </div>
        <div className="flex justify-end mb-3 no-print">
          <Button onClick={() => window.print()} className="flex items-center gap-2">
            <Printer size={16} /> Imprimir / Salvar PDF
          </Button>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-4 sm:p-6 max-h-[55vh] overflow-y-auto">
          <ReciboDoc d={d} cliente={cliente} />
        </div>
      </Modal>
      {createPortal(<ReciboDoc d={d} cliente={cliente} />, document.getElementById("print-root")!)}
    </>
  );
}
