import { getCart } from "@/lib/cart";

export const dynamic = "force-dynamic";

/**
 * Il solo numero di articoli, per la barra. Sta in una rotta sua perché la
 * barra resti in pagine statiche: il conteggio arriva dopo, senza rendere
 * dinamiche le landing.
 */
export async function GET() {
  const cart = await getCart("it"); // la lingua non cambia il conteggio
  return Response.json(
    { count: cart.count },
    { headers: { "Cache-Control": "no-store" } },
  );
}
