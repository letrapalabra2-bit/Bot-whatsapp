import 'dotenv/config';
import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import qrcode from 'qrcode-terminal';
import pino from 'pino';

import { handleSticker } from './commands/sticker.js';
import { handlePlay } from './commands/play.js';
import { handleAI } from './commands/ai.js';

const PREFIX = process.env.PREFIX || '/';

const AUTH_PATH = process.env.AUTH_PATH || 'auth_info';

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState(AUTH_PATH);
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: false,
  });

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      console.log('Escanea este QR con tu WhatsApp:');
      qrcode.generate(qr, { small: true });
    }

    if (connection === 'close') {
      const shouldReconnect =
        new Boom(lastDisconnect?.error)?.output?.statusCode !==
        DisconnectReason.loggedOut;
      console.log('Conexión cerrada. Reconectando:', shouldReconnect);
      if (shouldReconnect) startBot();
    } else if (connection === 'open') {
      console.log('✅ Bot conectado a WhatsApp');
    }
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;
    const msg = messages[0];
    if (!msg.message || msg.key.fromMe) return;

    const jid = msg.key.remoteJid;
    const body =
      msg.message.conversation ||
      msg.message.extendedTextMessage?.text ||
      msg.message.imageMessage?.caption ||
      msg.message.videoMessage?.caption ||
      '';

    if (!body.startsWith(PREFIX)) return;

    const [rawCmd, ...args] = body.slice(PREFIX.length).trim().split(/\s+/);
    const cmd = rawCmd.toLowerCase();
    const text = args.join(' ');

    try {
      switch (cmd) {
        case 'sticker':
        case 's':
          await handleSticker(sock, msg, jid);
          break;

        case 'play':
        case 'music':
          await handlePlay(sock, msg, jid, text);
          break;

        case 'ai':
        case 'ia':
          await handleAI(sock, msg, jid, text);
          break;

        case 'ping':
          await sock.sendMessage(jid, { text: 'pong 🏓' });
          break;

        default:
          // Comando no reconocido: no responder nada, o descomenta la línea de abajo
          // await sock.sendMessage(jid, { text: `Comando "${cmd}" no existe.` });
          break;
      }
    } catch (err) {
      console.error(`Error en comando ${cmd}:`, err);
      await sock.sendMessage(jid, {
        text: '❌ Ocurrió un error ejecutando el comando.',
      });
    }
  });
}

startBot();
