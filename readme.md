Certificate Registry DApp

Blockchain tabanlı dijital sertifika oluşturma, doğrulama ve yönetim sistemi

Bu proje; kurumların veya uygulamaların dijital sertifikaları blockchain üzerinde üretmesini,
sahip doğrulaması yapmasını, geçerlilik süresini takip etmesini ve
sertifikaları iptal edebilmesini (revoke) sağlayan tam işlevli bir DApp'tir.

Tüm yapı Docker, Hardhat, Ganache ve isteğe göre React/HTML client ile çalışır.

🚀 Özellikler
✅ Sertifika Üretme

Sertifika ID (bytes32)

Holder Hash (bytes32)

Başlık

Düzenleyen kurum

Süre bitiş tarihi

Blockchain üzerinde immutable kayıt

🔍 Sertifika Doğrulama

Sahip kontrolü

Revoked olup olmadığı

Süresinin dolup dolmadığı

Tüm bilgilerin okunması

❎ Sertifika İptali (Revoke)
👤 Owner Yönetimi

Kontrat sahibi değiştirilebilir

🧱 Geliştirici Dostu

Hardhat + Ethers v6

Otomatik ABI kaydı

Otomatik kontrat adres kaydı

Docker ile tek komutla geliştirme ortamı

📂 Proje Yapısı
project/
│
├── dapp/                # Hardhat + kontratlar
│   ├── contracts/
│   │   └── CertificateRegistry.sol
│   ├── scripts/
│   │   └── deploy.js
│   ├── hardhat.config.js
│   ├── package.json
│   ├── contract-address.txt   # Deploy sırasında otomatik oluşur
│   └── contract-abi.json      # ABI otomatik kaydedilir
│
├── client/              # Frontend (React, Vue veya Vanilla)
│   └── ...
│
└── docker-compose.yml

🐳 Docker ile Çalıştırma
🔧 1. Servisleri başlat
        ->  docker compose up -d


Bu 3 container ayağa kalkar:

Servis	Açıklama
cert-ganache ->	Yerel blockchain ağı
cert-hardhat ->	Hardhat çalışma ortamı
cert-client ->	Client uygulaması


📦 2. Client’a girip çalıştır
        -> docker exec -it cert-client npm install
        ->docker exec -it cert-client npm start

🔨 Smart Contract (CertificateRegistry)

Aşağıdaki fonksiyonları içerir:

▶ issue()

Yeni sertifika oluşturur.

▶ revoke()

Sertifikayı iptal eder.

▶ verify()

Sertifika geçerli mi → tüm kriterlere göre döner.

▶ getCertificate()

Tek sertifika bilgisi çeker.

▶ getCertificatesByHolder()

Bir kişinin tüm sertifikalarını döner.

🚀 Hardhat ile Kontrat Deploy

Hardhat konteynerine gir:

        ->docker exec -it cert-hardhat bash


Deploy komutunu çalıştır:

        ->npx hardhat run scripts/deploy.js --network ganache


Deploy sonrası:

contract-address.txt otomatik güncellenir

contract-abi.json otomatik oluşturulur

🏗 Kullanılan Teknolojiler

Solidity 0.8.20

Hardhat 2.19

Ethers.js 6

Docker Compose

Ganache CLI

(Opsiyonel) React / Vite / Vue Client

🧪 Test / RPC Bilgisi

Ganache RPC:

http://localhost:8545
ChainId: 1337


Client otomatik olarak bu RPC’ye bağlanacak şekilde ayarlandı.