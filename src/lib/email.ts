import "server-only";

/**
 * Invio delle email transazionali.
 *
 * Senza RESEND_API_KEY non si finge di aver spedito: in sviluppo il messaggio
 * finisce nel log (col link, così si può cliccare), in produzione si alza
 * un'eccezione, perché una mail con dentro una chiave di licenza che non parte
 * è un problema da vedere subito, non da scoprire dal cliente.
 */
export type Mail = {
  to: string;
  subject: string;
  text: string;
};

export async function sendMail(mail: Mail): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!key || !from) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        `Email non configurata (RESEND_API_KEY / EMAIL_FROM): messaggio per ${mail.to} non spedito.`,
      );
    }
    console.log(
      ["", "── email (non spedita: sviluppo) ──", `a:       ${mail.to}`, `oggetto: ${mail.subject}`, "", mail.text, "──────────────────────────────────", ""].join(
        "\n",
      ),
    );
    return;
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: mail.to, subject: mail.subject, text: mail.text }),
  });

  if (!res.ok) {
    throw new Error(`Resend ha risposto ${res.status}: ${await res.text()}`);
  }
}
