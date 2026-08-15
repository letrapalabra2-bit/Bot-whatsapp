# Bot de WhatsApp (Baileys + IA)

## Requisitos
- Node.js 18+
- ffmpeg (ya incluido vía `ffmpeg-static`, no necesitas instalarlo aparte)

## Instalación

```bash
npm install
cp .env.example .env
```

Edita `.env` y coloca `AI_PROVIDER` (`gemini`, `openai` o `claude`) y tu
`AI_API_KEY` correspondiente a ese proveedor. `AI_MODEL` es opcional, cada
proveedor ya tiene un modelo por defecto razonable.

## Ejecutar

```bash
npm start
```

Va a aparecer un código QR en la terminal: escanéalo desde WhatsApp
(Ajustes > Dispositivos vinculados > Vincular dispositivo). Después de la
primera vez, la sesión queda guardada en la carpeta `auth_info/` y no
necesitas volver a escanear (mientras no cierres sesión desde el celular).

## Comandos disponibles

- `/sticker` (o `/s`) — responde a una imagen o video con este comando, o
  envía una imagen/video con el caption `/sticker`, para convertirlo en
  sticker.
- `/play <nombre o link>` — busca en YouTube y envía el audio como nota de
  voz/archivo.
- `/ai <pregunta>` (o `/ia`) — le pregunta algo a la IA configurada.
- `/ping` — prueba rápida de que el bot está vivo.

## Agregar más comandos

Cada comando vive en su propio archivo dentro de `commands/`. Para agregar
uno nuevo:

1. Crea `commands/nombre.js` exportando una función `handleNombre(sock, msg, jid, args)`.
2. Impórtala en `index.js`.
3. Agrega un `case 'nombre':` dentro del `switch` en `messages.upsert`.

## Deploy 24/7 en Railway

Los contenedores de Railway son efímeros: si no usas un **volumen
persistente**, cada redeploy borra la carpeta `auth_info/` y tendrás que
volver a escanear el QR. Pasos:

1. Sube este proyecto a un repo de GitHub (usa el `.gitignore` incluido
   para no subir `node_modules/`, `.env` ni `auth_info/`).
2. En Railway: **New Project > Deploy from GitHub repo**, selecciona el repo.
3. En la pestaña **Variables**, agrega:
   - `AI_PROVIDER` (`gemini`, `openai` o `claude`)
   - `AI_API_KEY`
   - `AI_MODEL` (opcional)
   - `AUTH_PATH=/data/auth_info`
4. En la pestaña **Volumes**, crea un volumen y móntalo en `/data`
   (tamaño 1GB es más que suficiente). Esto es lo que hace que la sesión
   sobreviva a reinicios y redeploys.
5. Railway va a instalar dependencias y correr `node index.js`
   automáticamente (usa `railway.json` incluido).
6. La primera vez, ve a la pestaña **Deployments > View Logs** para ver
   el QR (se imprime en la terminal) y escanéalo desde tu WhatsApp. No
   vas a poder escanear un QR desde los logs con la cámara directamente
   bien fácil por texto plano — si se ve distorsionado, considera
   correrlo una vez en local primero, subir la carpeta `auth_info/`
   generada al volumen manualmente (via Railway CLI: `railway volume`
   o `railway run`), y luego sí desplegar.

## Notas importantes

- Baileys es una librería **no oficial**: usa el protocolo de WhatsApp Web,
  no la API oficial de Meta. Es gratis pero existe riesgo (bajo, si no
  haces spam) de que el número sea bloqueado. Para un bot de uso personal
  o de un grupo pequeño el riesgo es mínimo.
- Para producción, deploy en Railway/VPS funciona bien (igual que hiciste
  con tu bot de Discord), pero recuerda persistir la carpeta `auth_info/`
  entre reinicios o tendrás que re-escanear el QR cada vez.
- La descarga de música de YouTube puede violar los Términos de Servicio
  de YouTube dependiendo del uso que le des; úsalo bajo tu propio criterio.
"# Bot-whatsapp" 
