import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

/**
 * Da usare al posto di next/link e next/navigation: questi conoscono gli slug
 * tradotti, quindi un <Link href="/shop/boards"> porta a /it/shop/tabelloni o a
 * /en/shop/scoreboards a seconda della pagina.
 */
export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
