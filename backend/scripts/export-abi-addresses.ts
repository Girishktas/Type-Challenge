import { promises as fs } from "fs";
import path from "path";

async function main() {
  const root = path.resolve(__dirname, "..");
  const deploymentsDir = path.join(root, "deployments");
  const networks = await fs.readdir(deploymentsDir);

  let abi: any | undefined;
  const addresses: Record<string, any> = {};

  for (const net of networks) {
    const p = path.join(deploymentsDir, net, "TypeChallenge.json");
    try {
      const content = JSON.parse(await fs.readFile(p, "utf-8"));
      abi = content.abi;
      const address = content.address;
      const chainId = content.chainId || (net === "localhost" ? 31337 : undefined);
      addresses[String(chainId ?? net)] = {
        chainId: chainId,
        chainName: net,
        address,
      };
    } catch {}
  }

  if (!abi) throw new Error("ABI not found in deployments");

  const frontendAbiDir = path.resolve(root, "..", "frontend", "abi");
  await fs.mkdir(frontendAbiDir, { recursive: true });
  await fs.writeFile(
    path.join(frontendAbiDir, "TypeChallengeABI.json"),
    JSON.stringify({ abi }, null, 2)
  );
  await fs.writeFile(
    path.join(frontendAbiDir, "TypeChallengeAddresses.json"),
    JSON.stringify(addresses, null, 2)
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});


