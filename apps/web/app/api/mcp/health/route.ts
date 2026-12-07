export const runtime = "nodejs";

export function GET(): Response {
  return Response.json({
    name: "soroban-pulse",
    status: "ok",
    endpoint: "/api/mcp",
  });
}
