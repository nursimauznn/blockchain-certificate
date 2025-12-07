const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("CertificateRegistry", function () {
  let registry;
  let owner;
  let addr1;

  beforeEach(async function () {
    [owner, addr1] = await ethers.getSigners();
    const CertificateRegistry = await ethers.getContractFactory("CertificateRegistry");
    registry = await CertificateRegistry.deploy();
    await registry.waitForDeployment();
  });

  it("Doğru owner'ı atamalı", async function () {
    expect(await registry.owner()).to.equal(owner.address);
  });

  it("Owner sertifika oluşturabilmeli", async function () {
    const salt = ethers.hexlify(ethers.randomBytes(32));
    const payload = "20220001|AHMET YILMAZ|" + salt;
    const holderHash = ethers.keccak256(ethers.toUtf8Bytes(payload));
    const certId = ethers.hexlify(ethers.randomBytes(32));
    const expiresAt = Math.floor(Date.now() / 1000) + (365 * 24 * 60 * 60);

    await registry.issue(certId, holderHash, "Test Sertifika", "KTO", expiresAt);
    expect(await registry.totalCertificates()).to.equal(1);
  });

  it("Geçerli sertifika doğrulanabilmeli", async function () {
    const salt = ethers.hexlify(ethers.randomBytes(32));
    const payload = "20220001|AHMET YILMAZ|" + salt;
    const holderHash = ethers.keccak256(ethers.toUtf8Bytes(payload));
    const certId = ethers.hexlify(ethers.randomBytes(32));
    const expiresAt = Math.floor(Date.now() / 1000) + (365 * 24 * 60 * 60);

    await registry.issue(certId, holderHash, "Test Sertifika", "KTO", expiresAt);
    const result = await registry.verify(certId, holderHash);

    expect(result.valid).to.be.true;
  });
});