import os from "node:os";
import path from "node:path";
import type { NextConfig } from "next";

const root = path.resolve(__dirname);

// `next dev` răspunde 403 la propriile chunk-uri când pagina e deschisă de pe telefon (http://<IP-ul Mac-ului>:3000).
// Permitem adresele LAN ale mașinii, citite la pornire (la fel ca în Teralis).
const lanAddresses = Object.values(os.networkInterfaces())
  .flat()
  .filter((net) => net && net.family === "IPv4" && !net.internal)
  .map((net) => net!.address);

const nextConfig: NextConfig = {
  outputFileTracingRoot: root,
  turbopack: { root },
  allowedDevOrigins: lanAddresses,
  devIndicators: false,
  poweredByHeader: false,
};

export default nextConfig;
