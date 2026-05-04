const TelegramBot = require('node-telegram-bot-api');
const fs = require('fs');
const fetch = require('node-fetch');
const path = require('path');
const config = require('./config');

const bot = new TelegramBot(config.token, { polling: true });

// Load atau inisialisasi daftar grup
const grupFile = './groups.json';
let daftarGrup = [];
if (fs.existsSync(grupFile)) {
  daftarGrup = JSON.parse(fs.readFileSync(grupFile));
} else {
  fs.writeFileSync(grupFile, JSON.stringify([]));
}

// Variabel kontrol proses OTP
let isProcessing = false;

// Variabel pengaturan
let delayOtp = 30000; // default delay 30 detik
let sensorNomor = false; // sensor nomor atau tidak

// Fungsi generate OTP acak 6 digit
function generateOtp() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Fungsi generate pesan otomatis dengan placeholder diganti
function generateMessage(data) {
  const {
    flag,
    country,
    service,
    number,
    otp,
    countryName
  } = data;

  let displayNumber = number;
  if (sensorNomor) {
    // Sensor nomor
    const prefix = number.slice(0, 4);
    const suffix = number.slice(-4);
    displayNumber = prefix + '*****' + suffix;
  }

  return `
\`\`\` ${flag}new ${country} ${service}otp recived \`\`\`
\`\`\` 🕰 time: ${new Date().toLocaleString()} \`\`\`
\`\`\` 🌍 country: ${country} ${flag} \`\`\`
\`\`\` 📱 service: ${service} \`\`\`
\`\`\` 📞 number: ${displayNumber} \`\`\`
\`\`\` 🔑 otp: ${otp} \`\`\`
\`\`\` ✉️ full message: #your ${service} code ${otp} dont share this code with others rJbAXP1KV \`\`\`
`;
}

// Fungsi kirim ke grup utama dan grup tambahan
const sendOtpToGroup = async (message) => {
  try {
    await bot.sendMessage(config.groupId, message, {
      parse_mode: 'Markdown',
      reply_markup: {
        inline_keyboard: [
          [
            { text: config.developerButtonText, url: config.developerButtonUrl },
            { text: config.channelButtonText, url: config.channelButtonUrl }
          ]
        ]
      }
    });
  } catch (error) {
    console.error("Gagal mengirim ke grup utama:", error);
  }
  for (const id of daftarGrup) {
    try {
      await bot.sendMessage(id, message, {
        parse_mode: 'Markdown',
        reply_markup: {
          inline_keyboard: [
            [
              { text: config.developerButtonText, url: config.developerButtonUrl },
              { text: config.channelButtonText, url: config.channelButtonUrl }
            ]
          ]
        }
      });
    } catch (err) {
      console.error("Gagal mengirim ke grup tambahan:", id, err);
    }
  }
};

// Command /start
bot.onText(/\/start/, (msg) => {
  if (msg.chat.type === 'private') {
    bot.sendMessage(msg.chat.id, "🤖Bot Otp Active✅ BY @SAIF", {
      reply_markup: {
        inline_keyboard: [
          [
            { text: "Join Channel", url: "https://t.me/RAHMANXOTP" },
            { text: "Join Grup", url: "https://t.me/TOPHACKERBOY" }
          ],
          [
            { text: "Verifikasi", callback_data: "verifikasi" }
          ]
        ]
      }
    });
  }
});

// Callback handler untuk Verifikasi
bot.on('callback_query', (query) => {
  if (query.data === 'verifikasi') {
    bot.answerCallbackQuery(query.id, { text: 'Verifikasi berhasil ✅' });
  }
});

// Command /addidgrup
bot.onText(/\/addidgrup (.+)/, (msg, match) => {
  if (msg.from.id !== config.ownerId) return;
  const groupIdStr = match[1];
  const groupIdNum = parseInt(groupIdStr);
  if (isNaN(groupIdNum)) {
    bot.sendMessage(msg.chat.id, "format salah.gunakan /addidgrup [ID grup]");
    return;
  }
  if (!daftarGrup.includes(groupIdNum)) {
    daftarGrup.push(groupIdNum);
    fs.writeFileSync(grupFile, JSON.stringify(daftarGrup));
    bot.sendMessage(msg.chat.id, `grup dengan id ${groupIdNum} telah berhasil ditambahkan.`);
  } else {
    bot.sendMessage(msg.chat.id, `grup dengan id ${groupIdNum} sudah terdaftar.`);
  }
});

// Command /delidgrup
bot.onText(/\/delidgrup (.+)/, (msg, match) => {
  if (msg.from.id !== config.ownerId) return;
  const groupIdStr = match[1];
  const groupIdNum = parseInt(groupIdStr);
  if (isNaN(groupIdNum)) {
    bot.sendMessage(msg.chat.id, "format salah.gunakan /delidgrup [ID grup]");
    return;
  }
  if (daftarGrup.includes(groupIdNum)) {
    daftarGrup = daftarGrup.filter(id => id !== groupIdNum);
    fs.writeFileSync(grupFile, JSON.stringify(daftarGrup));
    bot.sendMessage(msg.chat.id, `grup dengan id ${groupIdNum} telah dihapus dari list.`);
  } else {
    bot.sendMessage(msg.chat.id, `grup dengan id ${groupIdNum} tidak ditemukan.`);
  }
});

// Command /listgroups
bot.onText(/\/listgroups/, (msg) => {
  if (msg.from.id !== config.ownerId) return;
  const list = daftarGrup.length > 0 ? daftarGrup.join(', ') : 'Tidak ada grup terdaftar.';
  bot.sendMessage(msg.chat.id, `Daftar grup: ${list}`);
});

// Command /setdelay
bot.onText(/\/setdelay (\d+)/, (msg, match) => {
  if (msg.from.id !== config.ownerId) return;
  const delay = parseInt(match[1]);
  if (isNaN(delay) || delay < 0) {
    bot.sendMessage(msg.chat.id, "Format salah. gunakan /setdelay [detik]");
    return;
  }
  delayOtp = delay * 1000;
  bot.sendMessage(msg.chat.id, `Delay OTP diatur menjadi ${delay} detik.`);
});

// Command /setsensornomor
bot.onText(/\/setsensornomor (on|off)/, (msg, match) => {
  if (msg.from.id !== config.ownerId) return;
  const option = match[1].toLowerCase();
  sensorNomor = (option === 'on');
  bot.sendMessage(msg.chat.id, `Sensor nomor ${sensorNomor ? 'diaktifkan' : 'dimatikan'}.`);
});

// Command /status
bot.onText(/\/status/, (msg) => {
  if (msg.from.id !== config.ownerId) return;
  const statusText = `
Status Bot:
- OTP sedang diproses: ${isProcessing ? 'Ya' : 'Tidak'}
- Delay OTP: ${delayOtp / 1000} detik
- Sensor nomor: ${sensorNomor ? 'Aktif' : 'Tidak'}
- Jumlah grup terdaftar: ${daftarGrup.length}
`;
  bot.sendMessage(msg.chat.id, statusText);
});

// Command /help
bot.onText(/\/help/, (msg) => {
  const helpText = `
/start - Mulai bot dan dapatkan tombol verifikasi
/help - Daftar command
/status - Cek status bot
/listgroups - Daftar grup yang terdaftar
/addidgrup [ID] - Tambah grup ke list (Owner)
/delidgrup [ID] - Hapus grup dari list (Owner)
/setdelay [detik] - Atur delay OTP (Owner)
/setsensornomor [on|off] - Aktifkan/Matikan sensor nomor (Owner)
/cekmembergrup - Hitung jumlah member di grup (Owner)
`;
  bot.sendMessage(msg.chat.id, helpText);
});

// Command /cekmembergrup
bot.onText(/\/cekmembergrup/, async (msg) => {
  if (msg.from.id !== config.ownerId) return;
  let totalMembers = 0;
  for (const chatId of [config.groupId, ...daftarGrup]) {
    try {
      const members = await bot.getChatMembersCount(chatId);
      totalMembers += members;
    } catch (err) {
      console.error("Gagal mendapatkan jumlah member:", chatId);
    }
  }
  bot.sendMessage(msg.chat.id, `Jumlah total member di grup: ${totalMembers}`);
});

// Command /ping (opsional, untuk cek bot)
bot.onText(/\/ping/, (msg) => {
  bot.sendMessage(msg.chat.id, 'Pong! 🚀');
});

// Deteksi file dikirim
bot.on('document', async (msg) => {
  if (msg.from.id !== config.ownerId) return;

  const fileId = msg.document.file_id;
  const fileName = msg.document.file_name;
  const dir = './downloads';

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir);
  }

  try {
    const fileLink = await bot.getFileLink(fileId);
    const response = await fetch(fileLink);
    const buffer = await response.buffer();

    const filePath = path.join(dir, fileName);
    fs.writeFileSync(filePath, buffer);

    // Baca isi file
    const data = fs.readFileSync(filePath, 'utf8');
    const lines = data.split('\n').filter(line => line.trim() !== '');

    // Asumsikan format: nomor-otp, akan digantikan OTP acak
    const listNumbers = lines.map(line => {
      const parts = line.split('-');
      return {
        number: parts[0],
        otp: generateOtp(),
        countryFlag: "🇺🇸",
        countryName: "USA",
        service: "whatsapp"
      };
    });

    if (!isProcessing) {
      isProcessing = true;
      for (const item of listNumbers) {
        const data = {
          flag: item.countryFlag,
          country: item.countryName,
          service: item.service,
          number: item.number,
          otp: item.otp
        };
        const message = generateMessage(data);
        await sendOtpToGroup(message);
        await new Promise(res => setTimeout(res, delayOtp));
      }
      isProcessing = false;
    }
  } catch (err) {
    console.error("Error processing file:", err);
  }
});