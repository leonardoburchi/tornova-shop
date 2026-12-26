import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  // Un solo processo da mettere nel container: vedi Dockerfile.
  output: "standalone",
  // Senza questo Turbopack risale ai lockfile delle cartelle sopra e sbaglia radice.
  turbopack: { root: import.meta.dirname },
  poweredByHeader: false,
  images: {
    // Le immagini dei tabelloni e dei prodotti stanno su /data, servite dall'app.
    remotePatterns: [],
  },
};

export default withNextIntl(nextConfig);
