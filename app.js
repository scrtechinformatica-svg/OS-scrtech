function calcularVencimentoGarantia(dias) {
  const n = Number(dias || 0);
  if (!n) return "";
  const dt = new Date();
  dt.setDate(dt.getDate() + n);
  return dt.toLocaleDateString("pt-BR");
}

function diasSemAtualizar(dataStr) {
  // Espera formato "DD/MM/AAAA HH:MM"
  if (!dataStr) return 0;
  const [datePart] = dataStr.split(" ");
  const [d, m, y] = datePart.split("/").map(Number);
  if (!d || !m || !y) return 0;
  const past = new Date(y, m - 1, d);
  const diffMs = Date.now() - past.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

function buildWhatsAppTemplate(os, tipo = "status") {
  const total = Number(os.valorServico || 0) + Number(os.valorPecas || 0);
  const garantiaTxt = os.vencimentoGarantia ? `Garantia até: *${os.vencimentoGarantia}*` : null;

  if (tipo === "entrada") {
    return encodeURIComponent(
      `Olá *${os.cliente}*, registramos a entrada do seu equipamento (*${os.equipamento}*) na *OS ${os.id}*.\nDefeito relatado: ${os.defeito}`
    );
  }

  if (tipo === "pronto") {
    return encodeURIComponent(
      [
        `Olá *${os.cliente}*, o serviço da *OS ${os.id}* (*${os.equipamento}*) está *Concluído*!`,
        os.diagnostico ? `Serviço realizado: ${os.diagnostico}` : null,
        `Valor total: *${formatBRL(total)}* (Pagamento: ${os.statusPagamento || "Pendente"})`,
        garantiaTxt
      ]
        .filter(Boolean)
        .join("\n")
    );
  }

  return encodeURIComponent(
    [
      `*Atualização da OS ${os.id}*`,
      `Cliente: ${os.cliente}`,
      `Equipamento: ${os.equipamento}`,
      `Status atual: *${os.status}*`,
      os.diagnostico ? `Diagnóstico/Laudo: ${os.diagnostico}` : null,
      `Valor total: *${formatBRL(total)}*`
    ]
      .filter(Boolean)
      .join("\n")
  );
}

function exportarBackupJSON() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `backup-os-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
