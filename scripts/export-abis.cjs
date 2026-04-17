// Extracts ABIs from Hardhat artifacts into `src/abis/*.json` for the frontend.
const fs = require("fs");
const path = require("path");

const CONTRACTS = ["LaunchpadFactory", "BondingCurve", "MemeToken"];
const artifactsDir = path.join(__dirname, "..", "artifacts", "contracts");
const outDir = path.join(__dirname, "..", "src", "abis");

fs.mkdirSync(outDir, { recursive: true });

for (const name of CONTRACTS) {
  const artifactPath = path.join(artifactsDir, `${name}.sol`, `${name}.json`);
  if (!fs.existsSync(artifactPath)) {
    console.warn(`! Missing artifact: ${artifactPath} — run "npm run compile" first.`);
    continue;
  }
  const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
  fs.writeFileSync(path.join(outDir, `${name}.json`), JSON.stringify(artifact.abi, null, 2));
  console.log(`✓ ${name}.json (${artifact.abi.length} entries)`);
}
