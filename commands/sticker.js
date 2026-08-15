import { downloadMediaMessage } from '@whiskeysockets/baileys';
import sharp from 'sharp';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegPath from 'ffmpeg-static';
import fs from 'fs';
import os from 'os';
import path from 'path';

ffmpeg.setFfmpegPath(ffmpegPath);

export async function handleSticker(sock, msg, jid) {
  // Busca la imagen/video en el mensaje actual o en el mensaje citado (reply)
  const quoted = msg.message.extendedTextMessage?.contextInfo?.quotedMessage;
  const targetMsg = quoted
    ? { message: quoted, key: msg.key }
    : msg;

  const type = quoted
    ? Object.keys(quoted)[0]
    : Object.keys(msg.message)[0];

  if (!['imageMessage', 'videoMessage'].includes(type)) {
    await sock.sendMessage(jid, {
      text: 'Responde a una imagen o video con /sticker, o envía una imagen con el caption /sticker',
    });
    return;
  }

  const buffer = await downloadMediaMessage(
    targetMsg,
    'buffer',
    {},
    { logger: undefined }
  );

  const tmpDir = os.tmpdir();
  const isVideo = type === 'videoMessage';

  if (isVideo) {
    // Convierte video corto a sticker animado (webp)
    const inputPath = path.join(tmpDir, `${Date.now()}.mp4`);
    const outputPath = path.join(tmpDir, `${Date.now()}.webp`);
    fs.writeFileSync(inputPath, buffer);

    await new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .outputOptions([
          '-vcodec libwebp',
          '-vf scale=512:512:force_original_aspect_ratio=decrease,fps=15',
          '-loop 0',
          '-t 6',
          '-preset default',
          '-an',
          '-vsync 0',
        ])
        .toFormat('webp')
        .save(outputPath)
        .on('end', resolve)
        .on('error', reject);
    });

    const webpBuffer = fs.readFileSync(outputPath);
    await sock.sendMessage(jid, { sticker: webpBuffer });

    fs.unlinkSync(inputPath);
    fs.unlinkSync(outputPath);
  } else {
    // Convierte imagen a sticker (webp) con sharp
    const webpBuffer = await sharp(buffer)
      .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp()
      .toBuffer();

    await sock.sendMessage(jid, { sticker: webpBuffer });
  }
}
