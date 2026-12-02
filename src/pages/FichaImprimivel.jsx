import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, Printer } from "lucide-react";
import { DESC_CAMPOS, MEDIDA_LABELS, inputStyle, rotuloMedida } from "../lib/constants";
import { finalDaMedida, fmtData, hojeISO } from "../lib/helpers";
import { imprimirComNome } from "../lib/imprimirFicha";
import { supabase } from "../supabaseClient";
import FichaPedidoVisual from "../components/FichaPedidoVisual";

const CHAVE_TELEFONE_FABI = "telefone_fabi";
const CHAVE_TELEFONE_MILENA = "telefone_milena";

export default function FichaImprimivel({ pedido: p, onFechar, onMarcarEnviado }) {
  const [telefone, setTelefone] = useState("");
  const nomeCosteira = p.costureira === "Milena" ? "Milena" : p.costureira === "Fabiana" || !p.costureira ? "Fabi" : p.costureira;

  useEffect(() => {
    (async () => {
      // Só Fabi e Milena têm telefone configurado (Configuracoes.jsx) —
      // outra costureira (Aline, Cleci...) não tem chave própria ainda,
      // então fica sem telefone em vez de herdar o número da Fabi.
      const chave = p.costureira === "Milena" ? CHAVE_TELEFONE_MILENA : p.costureira === "Fabiana" || !p.costureira ? CHAVE_TELEFONE_FABI : null;
      if (!chave) {
        setTelefone("");
        return;
      }
      const { data } = await supabase.from("config").select("valor").eq("chave", chave).maybeSingle();
      if (data?.valor) setTelefone(data.valor);
      else setTelefone("");
    })();
  }, [p.costureira]);

  function imprimir() {
    imprimirComNome(`Ficha - ${p.cliente || "cliente"}`);
    onMarcarEnviado && onMarcarEnviado();
  }

  function textoFicha() {
    const linhas = [];
    linhas.push(`*FICHA DE PRODUÇÃO — CAMISA*`);
    linhas.push(`Cliente: ${p.cliente || "—"}`);
    linhas.push(`Status: ${p.status}`);
    linhas.push(`Previsão de entrega: ${fmtData(p.previsaoEntrega)}`);
    linhas.push(`Quantidade: ${p.quantidade}`);
    if (p.recompra) linhas.push(`Cliente: RECOMPRA (já tem pedido anterior)`);
    if (p.medidasNovas) linhas.push(`⚠️ MEDIDAS NOVAS — NÃO usar medida de pedido anterior`);
    linhas.push(``);
    linhas.push(`*Medidas (cm) — tirei → final*`);
    MEDIDA_LABELS.forEach((label) => {
      const bruto = p.medidas[label];
      const fin = finalDaMedida(label, bruto);
      if (fin !== null) linhas.push(`${rotuloMedida(label)}: ${bruto} cm → ${fin} cm`);
    });
    const tecidosComCodigo = p.tecidos.filter((t) => t.codigo);
    if (tecidosComCodigo.length) {
      linhas.push(``);
      linhas.push(`*Tecido e características*`);
      tecidosComCodigo.forEach((t) => {
        linhas.push(`Código ${t.codigo} · Qtd ${t.qtd}${t.numero ? " · Obs: " + t.numero : ""}`);
        const carac = DESC_CAMPOS.map((c) => (t[c.campo] ? `${c.label}: ${t[c.campo]}` : null))
          .filter(Boolean)
          .join(" · ");
        if (carac) linhas.push(carac);
      });
    }
    if (p.observacoes) {
      linhas.push(``);
      linhas.push(`*Observações*`);
      linhas.push(p.observacoes);
    }
    return linhas.join("\n");
  }

  const [mostrarTexto, setMostrarTexto] = useState(false);
  const textareaRef = useRef(null);

  useEffect(() => {
    if (mostrarTexto && textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.select();
    }
  }, [mostrarTexto]);

  function abrirWhatsapp() {
    const digitos = telefone.replace(/\D/g, "");
    const mensagem = encodeURIComponent(
      `Oi ${nomeCosteira}! Segue a ficha de produção do pedido de ${p.cliente || "cliente"}. ` +
        `Salvei o PDF aqui — vou anexar em seguida nesta conversa. 🧵`
    );
    const url = digitos ? `https://wa.me/${digitos}?text=${mensagem}` : `https://wa.me/?text=${mensagem}`;
    window.open(url, "_blank");
    onMarcarEnviado && onMarcarEnviado();
  }

  // Portal direto pra <body>, fora da árvore do app — assim, na hora de
  // imprimir, dá pra sumir com o app inteiro (#root) sem que a altura
  // dele (mesmo invisível) sobre como um monte de página em branco antes
  // ou depois da ficha (ver @media print em index.css).
  return createPortal(
    <div className="ficha-overlay" style={{ position: "fixed", inset: 0, background: "rgba(22,33,46,0.6)", zIndex: 50, overflow: "auto" }}>
      <div className="no-print" style={{ maxWidth: 720, margin: "0 auto", padding: "16px 16px 0" }}>
        <div style={{ background: "#FFF", borderRadius: 10, padding: 16, marginBottom: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4, color: "#15161A" }}>Opção mais simples (funciona em qualquer lugar)</div>
          <div style={{ fontSize: 11, color: "#6E7883", marginBottom: 8 }}>
            Toque no botão, o texto da ficha já aparece selecionado — é só tocar em "Copiar" no menu que surge, e colar no WhatsApp da {nomeCosteira}.
          </div>
          <button
            onClick={() => setMostrarTexto((v) => !v)}
            className="flex items-center gap-2 mb-2"
            style={{ background: "#25D366", color: "#FFF", padding: "10px 18px", borderRadius: 8, fontWeight: 600, fontSize: 13 }}
          >
            📋 {mostrarTexto ? "Ocultar texto da ficha" : "Ver e copiar texto da ficha"}
          </button>
          {mostrarTexto && (
            <textarea
              ref={textareaRef}
              readOnly
              value={textoFicha()}
              onClick={(e) => e.target.select()}
              style={{ ...inputStyle, minHeight: 220, fontSize: 12, marginBottom: 16 }}
              className="fx-mono"
            />
          )}

          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8, color: "#15161A" }}>
            Opção em PDF (funciona melhor no computador ou no navegador do celular)
          </div>
          {telefone ? (
            <div style={{ fontSize: 12, color: "#6E7883", marginBottom: 10 }}>
              WhatsApp configurado: <strong style={{ color: "#15161A" }}>{telefone}</strong>
            </div>
          ) : (
            <div style={{ fontSize: 12, color: "#9C4A1E", marginBottom: 10 }}>
              Número da {nomeCosteira} ainda não configurado — configure uma vez em <strong>Configurações</strong> no menu, e não precisa digitar de novo.
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={imprimir}
              className="flex items-center gap-2"
              style={{ background: "#15161A", color: "#FFF", padding: "9px 16px", borderRadius: 8, fontWeight: 600, fontSize: 13 }}
            >
              <Printer size={15} /> 1. Salvar como PDF
            </button>
            <button
              onClick={abrirWhatsapp}
              className="flex items-center gap-2"
              style={{ background: "#25D366", color: "#FFF", padding: "9px 16px", borderRadius: 8, fontWeight: 600, fontSize: 13 }}
            >
              2. Abrir WhatsApp
            </button>
            <button
              onClick={onFechar}
              style={{ background: "transparent", border: `1px solid #DAD7D0`, color: "#15161A", padding: "9px 16px", borderRadius: 8, fontWeight: 600, fontSize: 13 }}
            >
              <X size={14} className="inline mr-1" /> Fechar
            </button>
          </div>
        </div>
      </div>

      <FichaPedidoVisual pedido={p} nomeCosteira={nomeCosteira} />
    </div>,
    document.body
  );
}
