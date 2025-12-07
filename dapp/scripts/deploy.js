const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("🚀 CertificateRegistry kontratı dağıtılıyor...\n");

  const CertificateRegistry = await hre.ethers.getContractFactory("CertificateRegistry");
  const registry = await CertificateRegistry.deploy();
  
  await registry.waitForDeployment();
  
  const contractAddress = await registry.getAddress();
  const deployerAddress = (await hre.ethers.getSigners())[0].address;

  console.log("✅ CertificateRegistry başarıyla dağıtıldı!");
  console.log("📍 Kontrat Adresi:", contractAddress);
  console.log("👤 Deployer (Owner):", deployerAddress);

  // Kontrat adresini kaydet
  const addressFile = path.join(__dirname, "..", "contract-address.txt");
  fs.writeFileSync(addressFile, contractAddress);
  console.log("💾 Kontrat adresi kaydedildi:", addressFile);

  // ABI'yi kaydet
  const artifactPath = path.join(__dirname, "..", "artifacts", "contracts", "CertificateRegistry.sol", "CertificateRegistry.json");
  const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
  const abiFile = path.join(__dirname, "..", "contract-abi.json");
  fs.writeFileSync(abiFile, JSON.stringify(artifact.abi, null, 2));
  console.log("💾 ABI kaydedildi:", abiFile);

  console.log("\n✨ Dağıtım tamamlandı!\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Dağıtım hatası:", error);
    process.exit(1);
  });