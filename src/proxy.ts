import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

export const config = {
  /* Tutto tranne le rotte API, i file di Next, i file con un'estensione e
     /admin: il backend è interno, solo in italiano, e non passa dal routing
     delle lingue. */
  matcher: ["/((?!api|admin|_next|_vercel|.*\\..*).*)"],
};
