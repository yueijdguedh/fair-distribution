import { execSync } from "child_process";
import * as fs from "fs";
import * as path from "path";

const CONTRACT_NAME = "FairDistribution";
const CONTRACT_FILE = "FairDistribution.sol";

// <root>/FairDistribution/backend
const rel = "../backend";

// <root>/FairDistribution/frontend/abi
const outdir = path.resolve("./abi");

if (!fs.existsSync(outdir)) {
  fs.mkdirSync(outdir);
}

const dir = path.resolve(rel);
const dirname = path.basename(dir);

const line =
  "\n===================================================================\n";

if (!fs.existsSync(dir)) {
  console.error(
    `${line}Unable to locate ${rel}. Expecting <root>/FairDistribution/${dirname}${line}`
  );
  process.exit(1);
}

if (!fs.existsSync(outdir)) {
  console.error(`${line}Unable to locate ${outdir}.${line}`);
  process.exit(1);
}

const deploymentsDir = path.join(dir, "deployments");

function deployOnHardhatNode() {
  if (process.platform === "win32") {
    return;
  }
  try {
    execSync(`./deploy-hardhat-node.sh`, {
      cwd: path.resolve("./scripts"),
      stdio: "inherit",
    });
  } catch (e) {
    console.error(`${line}Script execution failed: ${e}${line}`);
    process.exit(1);
  }
}

function readDeployment(chainName, chainId, contractName, optional) {
  const chainDeploymentDir = path.join(deploymentsDir, chainName);

  if (!fs.existsSync(chainDeploymentDir) && chainId === 31337) {
    deployOnHardhatNode();
  }

  if (!fs.existsSync(chainDeploymentDir)) {
    console.error(
      `${line}Unable to locate '${chainDeploymentDir}' directory.\n\n1. Goto '${dirname}' directory\n2. Run 'npx hardhat deploy --network ${chainName}'.${line}`
    );
    if (!optional) {
      process.exit(1);
    }
    return undefined;
  }

  const jsonString = fs.readFileSync(
    path.join(chainDeploymentDir, `${contractName}.json`),
    "utf-8"
  );

  const obj = JSON.parse(jsonString);
  obj.chainId = chainId;

  return obj;
}

const deployLocalhost = readDeployment("localhost", 31337, CONTRACT_NAME, true /* optional */);
const deploySepolia = readDeployment("sepolia", 11155111, CONTRACT_NAME, true /* optional */);

let selectedAbi;
if (deploySepolia) {
  selectedAbi = deploySepolia.abi;
} else if (deployLocalhost) {
  selectedAbi = deployLocalhost.abi;
} else {
  // Fallback to backend artifacts when no deployments are available
  const artifactPath = path.join(dir, "artifacts", "contracts", CONTRACT_FILE, `${CONTRACT_NAME}.json`);
  if (!fs.existsSync(artifactPath)) {
    console.error(
      `${line}Unable to locate any deployments or artifacts for ${CONTRACT_NAME}.\n` +
      `1. Run backend compile: 'npm run compile' in '${dirname}'.\n` +
      `2. Optionally deploy to localhost or sepolia, then re-run 'npm run genabi'.${line}`
    );
    process.exit(1);
  }
  const artifactJson = JSON.parse(fs.readFileSync(artifactPath, "utf-8"));
  selectedAbi = artifactJson.abi;
}

if (deployLocalhost && deploySepolia) {
  if (JSON.stringify(deployLocalhost.abi) !== JSON.stringify(deploySepolia.abi)) {
    console.error(
      `${line}Deployments on localhost and Sepolia differ. Cant use the same abi on both networks. Consider re-deploying the contracts on both networks.${line}`
    );
    process.exit(1);
  }
}

const sepoliaAddress = deploySepolia?.address ?? "0x0000000000000000000000000000000000000000";
const localhostAddress = deployLocalhost?.address ?? "0x0000000000000000000000000000000000000000";

const tsCode = `
/*
  This file is auto-generated.
  Command: 'npm run genabi'
*/
export const ${CONTRACT_NAME}ABI = ${JSON.stringify({ abi: selectedAbi }, null, 2)} as const;
\n`;
const tsAddresses = `
/*
  This file is auto-generated.
  Command: 'npm run genabi'
*/
export const ${CONTRACT_NAME}Addresses = { 
  "11155111": { address: "${sepoliaAddress}", chainId: 11155111, chainName: "sepolia" },
  "31337": { address: "${localhostAddress}", chainId: 31337, chainName: "hardhat" },
};
`;

console.log(`Generated ${path.join(outdir, `${CONTRACT_NAME}ABI.ts`)}`);
console.log(`Generated ${path.join(outdir, `${CONTRACT_NAME}Addresses.ts`)}`);
console.log(tsAddresses);

fs.writeFileSync(path.join(outdir, `${CONTRACT_NAME}ABI.ts`), tsCode, "utf-8");
fs.writeFileSync(
  path.join(outdir, `${CONTRACT_NAME}Addresses.ts`),
  tsAddresses,
  "utf-8"
);


