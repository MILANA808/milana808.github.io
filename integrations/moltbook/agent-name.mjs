export function resolveAgentName(body) {
  const match = body.match(/<aksi-agent-name>([^<]+)<\/aksi-agent-name>/);
  if (!match) return "AKSI_Milana";
  return match[1] === "AKSI" || match[1] === "AKSI_Milana" ? match[1] : null;
}
