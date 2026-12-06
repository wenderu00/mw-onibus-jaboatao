import { coresImagem as c } from "@/lib/site";

export const tamanhoImagem = { width: 1200, height: 630 };

/** Layout das imagens de compartilhamento (WhatsApp, redes): placa amarela, título e uma linha de apoio. */
export function ImagemCompartilhar({ placa, titulo, apoio }: { placa: string; titulo: string; apoio: string }) {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: c.fundo, padding: 72 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 20, color: c.suave, fontSize: 30 }}>
        <div style={{ width: 22, height: 22, background: c.amarelo }} />
        ônibus complementar · jaboatão dos guararapes
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 48 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: c.amarelo,
            color: c.fundo,
            fontSize: placa.length > 3 ? 72 : 120,
            fontWeight: 700,
            minWidth: 260,
            height: 190,
            padding: "0 36px",
            borderRadius: 12,
          }}
        >
          {placa}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16, flex: 1 }}>
          <div style={{ color: c.texto, fontSize: titulo.length > 28 ? 58 : 70, fontWeight: 700, lineHeight: 1.1 }}>{titulo}</div>
        </div>
      </div>
      <div style={{ color: c.suave, fontSize: 32 }}>{apoio}</div>
    </div>
  );
}
