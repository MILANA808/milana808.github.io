export function resolveAgentName(body) {
  const match = body.match(/<aksi-agent-name>([^<]+)<\\/aksi-agent-name>/);
  if (!match) return "AKSI_Milana";
  return ["AKSI", "AKSI_Milana", "AKSI_Research_2026"].includes(match[1]) ? match[1] : null;
}
