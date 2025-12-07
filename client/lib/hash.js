import { keccak256, toUtf8Bytes, randomBytes, hexlify } from 'ethers';

export function createHolderHash(ogrNo, adSoyad, salt) {
  const normalizedName = adSoyad.toUpperCase().trim();
  const payload = `${ogrNo}|${normalizedName}|${salt}`;
  return keccak256(toUtf8Bytes(payload));
}

export function generateSalt() {
  return hexlify(randomBytes(32));
}

export function generateCertificateId() {
  return hexlify(randomBytes(32));
}

export function formatTimestamp(timestamp) {
  if (timestamp === 0 || !timestamp) {
    return 'Süresiz';
  }
  const date = new Date(Number(timestamp) * 1000);
  return date.toLocaleString('tr-TR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}