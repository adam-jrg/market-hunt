import { networkInterfaces } from "node:os";

/** Dev only: tells the host screen the computer's Wi-Fi address so phones can scan the QR code. */
export async function GET() {
  if (process.env.NODE_ENV === "production") return Response.json({ ip: null });
  const ips = Object.values(networkInterfaces())
    .flat()
    .filter((n) => n && n.family === "IPv4" && !n.internal)
    .map((n) => n!.address);
  const ip = ips.find((a) => a.startsWith("192.168.")) ?? ips.find((a) => a.startsWith("10.")) ?? ips[0] ?? null;
  return Response.json({ ip }, { headers: { "Cache-Control": "no-store" } });
}
