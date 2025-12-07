#!/usr/bin/env node

import inquirer from 'inquirer';
import chalk from 'chalk';
import Table from 'cli-table3';
import ora from 'ora';
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

import {
  createHolderHash,
  generateSalt,
  generateCertificateId,
  formatTimestamp
} from './lib/hash.js';

import {
  CertificateContract,
  setupConnection,
  getContractAddress
} from './lib/contract.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

const RPC_URL = process.env.RPC_URL || 'http://ganache:8545';
const PRIVATE_KEY = process.env.PRIVATE_KEY || '0x9d4a237c5ab5cd9343d05dcccd1990e84afe0b4fe7eae3e837354de988e1ae2f';
async function mainMenu() {
  console.clear();
  console.log(chalk.cyan.bold('\n═══════════════════════════════════════════════'));
  console.log(chalk.cyan.bold('   🎓 Blockchain Sertifika Yönetim Sistemi'));
  console.log(chalk.cyan.bold('═══════════════════════════════════════════════\n'));

  const { action } = await inquirer.prompt([
    {
      type: 'list',
      name: 'action',
      message: 'Ne yapmak istersiniz?',
      choices: [
        { name: '📜 Yeni Sertifika Oluştur', value: 'issue' },
        { name: '✅ Sertifika Doğrula', value: 'verify' },
        { name: '❌ Sertifika İptal Et', value: 'revoke' },
        { name: '📋 Holder Sertifikalarını Listele', value: 'list' },
        { name: 'ℹ️  Sistem Bilgileri', value: 'info' },
        { name: '🚪 Çıkış', value: 'exit' }
      ]
    }
  ]);

  return action;
}

async function issueCertificate(contract) {
  console.log(chalk.yellow.bold('\n📜 Yeni Sertifika Oluşturma\n'));

  const answers = await inquirer.prompt([
    {
      type: 'input',
      name: 'ogrNo',
      message: 'Öğrenci Numarası:',
      validate: (input) => input.trim() !== '' || 'Öğrenci numarası gerekli'
    },
    {
      type: 'input',
      name: 'adSoyad',
      message: 'Ad Soyad:',
      validate: (input) => input.trim() !== '' || 'Ad soyad gerekli'
    },
    {
      type: 'input',
      name: 'title',
      message: 'Sertifika Başlığı:',
      default: 'Blockchain Geliştirme Sertifikası'
    },
    {
      type: 'input',
      name: 'issuer',
      message: 'Veren Kurum:',
      default: 'Konya Teknik Üniversitesi'
    },
    {
      type: 'input',
      name: 'expiryDays',
      message: 'Kaç gün geçerli? (0 = süresiz):',
      default: '365',
      validate: (input) => !isNaN(input) && parseInt(input) >= 0 || 'Geçerli bir sayı girin'
    }
  ]);

  const spinner = ora('Sertifika oluşturuluyor...').start();

  try {
    const salt = generateSalt();
    const holderHash = createHolderHash(answers.ogrNo, answers.adSoyad, salt);
    const certId = generateCertificateId();

    let expiresAt = 0;
    if (parseInt(answers.expiryDays) > 0) {
      const days = parseInt(answers.expiryDays);
      expiresAt = Math.floor(Date.now() / 1000) + (days * 24 * 60 * 60);
    }

    const receipt = await contract.issueCertificate(certId, holderHash, answers.title, answers.issuer, expiresAt);

    spinner.succeed(chalk.green('Sertifika başarıyla oluşturuldu!\n'));

    const table = new Table({
      head: [chalk.cyan('Alan'), chalk.cyan('Değer')],
      colWidths: [25, 70]
    });

    table.push(
      ['Sertifika ID', chalk.green(certId)],
      ['Holder Hash', chalk.green(holderHash)],
      ['Öğrenci No', answers.ogrNo],
      ['Ad Soyad', answers.adSoyad],
      ['Başlık', answers.title],
      ['Veren', answers.issuer],
      ['Geçerlilik', expiresAt === 0 ? 'Süresiz' : formatTimestamp(expiresAt)],
      ['Salt', chalk.yellow(salt)],
      ['Transaction Hash', chalk.blue(receipt.hash)]
    );

    console.log(table.toString());

    const certData = {
      id: certId,
      holderHash,
      ogrNo: answers.ogrNo,
      adSoyad: answers.adSoyad,
      salt,
      title: answers.title,
      issuer: answers.issuer,
      expiresAt,
      createdAt: new Date().toISOString()
    };

    const filename = `certificate-${answers.ogrNo}-${Date.now()}.json`;
    const filepath = join(__dirname, 'certificates', filename);
    
    try {
      mkdirSync(join(__dirname, 'certificates'), { recursive: true });
    } catch (e) {}

    writeFileSync(filepath, JSON.stringify(certData, null, 2));
    console.log(chalk.green(`\n💾 Sertifika verileri kaydedildi: ${filename}`));
    console.log(chalk.yellow('⚠️  Salt değerini güvenli bir yerde saklayın!\n'));

  } catch (error) {
    spinner.fail(chalk.red('Hata: ' + error.message));
  }
}

async function verifyCertificate(contract) {
  console.log(chalk.yellow.bold('\n✅ Sertifika Doğrulama\n'));

  const { method } = await inquirer.prompt([
    {
      type: 'list',
      name: 'method',
      message: 'Doğrulama yöntemi:',
      choices: [
        { name: 'Manuel (ID + Holder Hash gir)', value: 'manual' },
        { name: 'Dosyadan (JSON dosyası seç)', value: 'file' }
      ]
    }
  ]);

  let certId, holderHash;

  if (method === 'manual') {
    const answers = await inquirer.prompt([
      {
        type: 'input',
        name: 'certId',
        message: 'Sertifika ID (0x...):',
        validate: (input) => input.startsWith('0x') || 'Geçerli bir hex değer girin'
      },
      {
        type: 'input',
        name: 'holderHash',
        message: 'Holder Hash (0x...):',
        validate: (input) => input.startsWith('0x') || 'Geçerli bir hex değer girin'
      }
    ]);
    certId = answers.certId;
    holderHash = answers.holderHash;
  } else {
    const answers = await inquirer.prompt([
      {
        type: 'input',
        name: 'filepath',
        message: 'JSON dosya yolu:',
        validate: (input) => existsSync(input) || 'Dosya bulunamadı'
      }
    ]);
    
    const data = JSON.parse(readFileSync(answers.filepath, 'utf8'));
    certId = data.id;
    holderHash = data.holderHash;
  }

  const spinner = ora('Sertifika doğrulanıyor...').start();

  try {
    const result = await contract.verifyCertificate(certId, holderHash);

    spinner.stop();

    const table = new Table({
      head: [chalk.cyan('Bilgi'), chalk.cyan('Değer')],
      colWidths: [25, 70]
    });

    const statusIcon = result.valid ? '✅' : '❌';
    const statusText = result.valid ? chalk.green('GEÇERLİ') : chalk.red('GEÇERSİZ');

    table.push(
      ['Durum', `${statusIcon} ${statusText}`],
      ['İptal Edilmiş mi?', result.isRevoked ? chalk.red('EVET') : chalk.green('HAYIR')],
      ['Başlık', result.title || '-'],
      ['Veren', result.issuer || '-'],
      ['Veriliş Tarihi', formatTimestamp(result.issuedAt)],
      ['Son Kullanma', formatTimestamp(result.expiresAt)]
    );

    console.log('\n' + table.toString() + '\n');

  } catch (error) {
    spinner.fail(chalk.red('Hata: ' + error.message));
  }
}

async function revokeCertificate(contract) {
  console.log(chalk.yellow.bold('\n❌ Sertifika İptal Etme\n'));

  const answers = await inquirer.prompt([
    {
      type: 'input',
      name: 'certId',
      message: 'İptal edilecek Sertifika ID (0x...):',
      validate: (input) => input.startsWith('0x') || 'Geçerli bir hex değer girin'
    },
    {
      type: 'confirm',
      name: 'confirm',
      message: 'Bu sertifikayı iptal etmek istediğinizden emin misiniz?',
      default: false
    }
  ]);

  if (!answers.confirm) {
    console.log(chalk.yellow('\nİşlem iptal edildi.\n'));
    return;
  }

  const spinner = ora('Sertifika iptal ediliyor...').start();

  try {
    const receipt = await contract.revokeCertificate(answers.certId);
    spinner.succeed(chalk.green('Sertifika başarıyla iptal edildi!\n'));
    console.log(chalk.blue('Transaction Hash: ' + receipt.hash + '\n'));
  } catch (error) {
    spinner.fail(chalk.red('Hata: ' + error.message));
  }
}

async function listHolderCertificates(contract) {
  console.log(chalk.yellow.bold('\n📋 Holder Sertifikalarını Listeleme\n'));

  const { method } = await inquirer.prompt([
    {
      type: 'list',
      name: 'method',
      message: 'Nasıl aramak istersiniz?',
      choices: [
        { name: 'Holder Hash ile', value: 'hash' },
        { name: 'Öğrenci bilgileri ile', value: 'student' }
      ]
    }
  ]);

  let holderHash;

  if (method === 'hash') {
    const answer = await inquirer.prompt([
      {
        type: 'input',
        name: 'holderHash',
        message: 'Holder Hash (0x...):',
        validate: (input) => input.startsWith('0x') || 'Geçerli bir hex değer girin'
      }
    ]);
    holderHash = answer.holderHash;
  } else {
    const answers = await inquirer.prompt([
      {
        type: 'input',
        name: 'ogrNo',
        message: 'Öğrenci Numarası:',
        validate: (input) => input.trim() !== '' || 'Gerekli'
      },
      {
        type: 'input',
        name: 'adSoyad',
        message: 'Ad Soyad:',
        validate: (input) => input.trim() !== '' || 'Gerekli'
      },
      {
        type: 'input',
        name: 'salt',
        message: 'Salt (0x...):',
        validate: (input) => input.startsWith('0x') || 'Geçerli bir hex değer girin'
      }
    ]);
    holderHash = createHolderHash(answers.ogrNo, answers.adSoyad, answers.salt);
  }

  const spinner = ora('Sertifikalar getiriliyor...').start();

  try {
    const certificates = await contract.getCertificatesByHolder(holderHash);

    spinner.stop();

    if (certificates.length === 0) {
      console.log(chalk.yellow('\nBu holder için sertifika bulunamadı.\n'));
      return;
    }

    console.log(chalk.green(`\n${certificates.length} adet sertifika bulundu:\n`));

    certificates.forEach((cert, index) => {
      const table = new Table({
        head: [chalk.cyan(`Sertifika ${index + 1}`), ''],
        colWidths: [25, 70]
      });

      const status = cert.revoked ? chalk.red('İPTAL EDİLMİŞ') : chalk.green('AKTİF');

      table.push(
        ['Durum', status],
        ['ID', cert.id],
        ['Başlık', cert.title],
        ['Veren', cert.issuer],
        ['Veriliş Tarihi', formatTimestamp(cert.issuedAt)],
        ['Son Kullanma', formatTimestamp(cert.expiresAt)]
      );

      console.log(table.toString() + '\n');
    });

  } catch (error) {
    spinner.fail(chalk.red('Hata: ' + error.message));
  }
}

async function showSystemInfo(contract) {
  console.log(chalk.yellow.bold('\nℹ️  Sistem Bilgileri\n'));

  const spinner = ora('Bilgiler getiriliyor...').start();

  try {
    const owner = await contract.getOwner();
    const totalCerts = await contract.getTotalCertificates();
    const network = await contract.provider.getNetwork();
    const blockNumber = await contract.provider.getBlockNumber();

    spinner.stop();

    const table = new Table({
      head: [chalk.cyan('Bilgi'), chalk.cyan('Değer')],
      colWidths: [30, 65]
    });

    table.push(
      ['Contract Adresi', contract.contractAddress],
      ['Owner Adresi', owner],
      ['Network', network.name],
      ['Chain ID', network.chainId.toString()],
      ['Mevcut Block', blockNumber],
      ['Toplam Sertifika', totalCerts],
      ['RPC URL', RPC_URL]
    );

    console.log(table.toString() + '\n');

  } catch (error) {
    spinner.fail(chalk.red('Hata: ' + error.message));
  }
}

async function main() {
  try {
    const spinner = ora('Blockchain bağlantısı kuruluyor...').start();
    
    const { provider, wallet } = await setupConnection(RPC_URL, PRIVATE_KEY);
    const contractAddress = getContractAddress();
    const contract = new CertificateContract(provider, contractAddress, wallet);

    spinner.succeed(chalk.green('Bağlantı başarılı!\n'));

    while (true) {
      const action = await mainMenu();

      switch (action) {
        case 'issue':
          await issueCertificate(contract);
          break;
        case 'verify':
          await verifyCertificate(contract);
          break;
        case 'revoke':
          await revokeCertificate(contract);
          break;
        case 'list':
          await listHolderCertificates(contract);
          break;
        case 'info':
          await showSystemInfo(contract);
          break;
        case 'exit':
          console.log(chalk.cyan('\n👋 Görüşmek üzere!\n'));
          process.exit(0);
      }

      await inquirer.prompt([
        {
          type: 'input',
          name: 'continue',
          message: chalk.gray('Devam etmek için Enter tuşuna basın...')
        }
      ]);
    }

  } catch (error) {
    console.error(chalk.red('\n❌ Kritik Hata: ' + error.message + '\n'));
    process.exit(1);
  }
}

main();