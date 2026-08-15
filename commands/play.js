import ytdl from '@distube/ytdl-core';
import yts from 'yt-search';
import fs from 'fs';
import os from 'os';
import path from 'path';

export async function handlePlay(sock, msg, jid, query) {
  if (!query) {
    await sock.sendMessage(jid, {
      text: 'Uso: /play <nombre de la canción o link de YouTube>',
    });
    return;
  }

  await sock.sendMessage(jid, { text: `🔎 Buscando "${query}"...` });

  let videoUrl = query;

  if (!ytdl.validateURL(query)) {
    const search = await yts(query);
    const video = search.videos[0];
    if (!video) {
      await sock.sendMessage(jid, { text: 'No encontré resultados.' });
      return;
    }
    videoUrl = video.url;
    await sock.sendMessage(jid, {
      text: `🎵 ${video.title}\n⏱ ${video.timestamp}\n⬇️ Descargando...`,
    });
  }

  const tmpPath = path.join(os.tmpdir(), `${Date.now()}.mp3`);

  await new Promise((resolve, reject) => {
    const stream = ytdl(videoUrl, {
      filter: 'audioonly',
      quality: 'highestaudio',
    });
    const writeStream = fs.createWriteStream(tmpPath);
    stream.pipe(writeStream);
    writeStream.on('finish', resolve);
    writeStream.on('error', reject);
    stream.on('error', reject);
  });

  const audioBuffer = fs.readFileSync(tmpPath);

  await sock.sendMessage(jid, {
    audio: audioBuffer,
    mimetype: 'audio/mpeg',
    ptt: false,
  });

  fs.unlinkSync(tmpPath);
}
