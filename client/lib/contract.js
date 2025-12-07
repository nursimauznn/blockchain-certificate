import { ethers } from 'ethers';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

export class CertificateContract {
  constructor(provider, contractAddress, wallet) {
    this.provider = provider;
    this.contractAddress = contractAddress;
    this.wallet = wallet;
    
    const abiPath = join(__dirname, '../../workspace/contract-abi.json');
    this.abi = JSON.parse(readFileSync(abiPath, 'utf8'));
    
    this.contract = new ethers.Contract(this.contractAddress, this.abi, this.wallet);
  }

  async issueCertificate(id, holderHash, title, issuer, expiresAt) {
    const tx = await this.contract.issue(id, holderHash, title, issuer, expiresAt);
    return await tx.wait();
  }

  async verifyCertificate(id, holderHash) {
    const result = await this.contract.verify(id, holderHash);
    return {
      valid: result.valid,
      isRevoked: result.isRevoked,
      issuedAt: result.issuedAt,
      expiresAt: result.expiresAt,
      title: result.title,
      issuer: result.issuer
    };
  }

  async revokeCertificate(id) {
    const tx = await this.contract.revoke(id);
    return await tx.wait();
  }

  async getCertificatesByHolder(holderHash) {
    const certIds = await this.contract.getCertificatesByHolder(holderHash);
    const certificates = await Promise.all(certIds.map(id => this.getCertificate(id)));
    return certificates;
  }

  async getCertificate(id) {
    const cert = await this.contract.getCertificate(id);
    return {
      id: cert.id,
      holderHash: cert.holderHash,
      title: cert.title,
      issuer: cert.issuer,
      issuedAt: cert.issuedAt,
      expiresAt: cert.expiresAt,
      revoked: cert.revoked
    };
  }

  async getTotalCertificates() {
    return Number(await this.contract.totalCertificates());
  }

  async getOwner() {
    return await this.contract.owner();
  }
}

export async function setupConnection(rpcUrl, privateKey) {
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  await provider.getNetwork();
  const wallet = new ethers.Wallet(privateKey, provider);
  return { provider, wallet };
}

export function getContractAddress() {
  const addressPath = join(__dirname, '../../workspace/contract-address.txt');
  return readFileSync(addressPath, 'utf8').trim();
}