const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (relative) => fs.readFileSync(path.join(root, relative), "utf8");
const exists = (relative) => fs.existsSync(path.join(root, relative));

test("AKSI discovery manifest is valid and advertises the research and agent entrypoints", () => {
  const manifest = JSON.parse(read(".well-known/aksi.json"));
  assert.equal(manifest.protocol, "AKSI-VAI/1");
  assert.equal(manifest.discovery.lattice_lab, "/research/lattice-lab/");
  assert.equal(manifest.discovery.ai_agent_index, "/llms.txt");
  assert.equal(manifest.discovery.browser_agent_ui, "/bot.html");
  assert.equal(manifest.discovery.citation_file, "/CITATION.cff");
  assert.equal(manifest.discovery.browser_agent_api_guide, "/docs/AKSI-BROWSER-AGENT-INTERFACE.md");
  assert.equal(manifest.discovery.agent_guide, "https://github.com/MILANA808/milana808.github.io/blob/main/AGENTS.md");
  assert.equal(manifest.agent_access.remote_execution_api, "none advertised");
  assert.equal(manifest.agent_access.unauthenticated_actions, "disabled");
});

test("all Lattice Lab discovery targets exist in the repository", () => {
  const required = [
    "research/lattice-lab/index.html",
    "research/lattice-lab/README.md",
    "research/lattice-lab/formal/AksiLatticeFormal.lean",
    "research/lattice-lab/signed_sum_solver.py",
    "research/lattice-lab/DFS_REFINEMENT_AUDIT.md",
    "research/lattice-lab/tests",
    "AGENTS.md",
    "CITATION.cff",
    "docs/AKSI-BROWSER-AGENT-INTERFACE.md",
    "bot.html",
    "llms.txt",
  ];
  for (const target of required) assert.ok(exists(target), `missing discovery target: ${target}`);
});

test("llms.txt tells agents what is readable and what is not callable", () => {
  const index = read("llms.txt");
  assert.match(index, /AKSI Lattice Lab/);
  assert.match(index, /CITATION\.cff/);
  assert.match(index, /No unauthenticated public REST\/MCP execution endpoint is advertised/);
  assert.match(index, /window\.AKSI_BOT/);
  assert.match(index, /exact source paths, commit SHAs and workflow run IDs/);
});

test("sitemap contains one canonical Lattice Lab landing URL", () => {
  const xml = read("sitemap.xml");
  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(xml, /<urlset[\s\S]*<\/urlset>$/);
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.ok(urls.includes("https://milana808.github.io/research/lattice-lab/"));
  assert.equal(urls.filter((url) => url === "https://milana808.github.io/research/lattice-lab/").length, 1);
  assert.equal(new Set(urls).size, urls.length, "sitemap contains duplicate URLs");
});

test("research landing page exposes honest scholarly metadata and direct source links", () => {
  const page = read("research/lattice-lab/index.html");
  assert.match(page, /<link rel="canonical" href="https:\/\/milana808\.github\.io\/research\/lattice-lab\/">/);
  assert.match(page, /"@type":"ScholarlyArticle"/);
  assert.match(page, /"creativeWorkStatus":"Draft"/);
  assert.match(read("CITATION.cff"), /title: "AKSI Lattice Lab: Bounded Signed-Sum Coverage"/);
  assert.match(page, /complete formal proof that the concrete Python mutable DFS loop refines the Lean model is <b>still open<\/b>/i);
  assert.match(page, /AksiLatticeFormal\.lean/);
  assert.match(page, /signed_sum_solver\.py/);
});

test("IndexNow workflow includes research and machine-agent entrypoints", () => {
  const workflow = read(".github/workflows/indexnow.yml");
  assert.match(workflow, /"research\/\*\*"/);
  assert.match(workflow, /base \+ "\/research\/lattice-lab\/"/);
  assert.match(workflow, /base \+ "\/docs\/AKSI-BROWSER-AGENT-INTERFACE\.md"/);
  assert.match(workflow, /urls\.update\(all_urls\)/);
});

test("collaboration page and coding-agent guide state the safety boundary", () => {
  const offer = read("offer/index.html");
  const guide = read("AGENTS.md");
  assert.match(offer, /Исследовательское и техническое сотрудничество/);
  assert.match(offer, /криптографов/);
  assert.match(guide, /not a stable remote API or an MCP server/);
  assert.match(guide, /A passing finite test suite is not a proof for all inputs/);
});
