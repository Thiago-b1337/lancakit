import { connection } from "next/server";
import { getHealth } from "@/lib/health";

export async function GET() {
  // Garante execução a cada requisição (sem prerender no build).
  await connection();
  return Response.json(getHealth(), {
    headers: { "Cache-Control": "no-store" },
  });
}
