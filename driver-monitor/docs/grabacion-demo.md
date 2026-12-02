# Cómo grabar y publicar la demostración en video

> Los comandos de Fedora/GNOME están escritos para Fedora 39 (GNOME 45) a partir de la documentación habitual de GNOME;
> **no se ejecutaron en tu equipo desde aquí**. Si algo no coincide, es normal: pega el error y se ajusta.

## 1. Antes de grabar
- Activa **No molestar** (GNOME: clic en la fecha/hora de la barra superior → *No molestar*) para que no aparezcan notificaciones.
- Cierra pestañas y ventanas ajenas. Navegador en una sola pestaña con el dashboard, zoom al 100 %.
- Deja la terminal con `streamlit run app.py` ya corriendo y la página cargada.
- **Marca "Detectar celular (modelo de objetos)" antes de pulsar START CAMERA** (viene desmarcada y no se puede cambiar con la cámara encendida).
- Buena luz de frente. **El video mostrará tu cara** (el dashboard enseña la webcam): decide si te parece bien. Alternativa sin cámara: Modo Demo.
- Sube el volumen si quieres que se note la alarma, pero ten en cuenta que el grabador de GNOME **no graba audio**.

## 2. Grabar la pantalla (Fedora / GNOME)
**Opción A, la más simple (sin instalar nada):**
1. Pulsa la tecla **Impr Pant** (`Print`): se abre la herramienta de captura.
2. Cambia al modo de **video** (icono de cámara de video), elige *Pantalla* o *Selección* (recomiendo seleccionar solo la ventana del navegador).
3. Pulsa el botón de grabar. Para **detener**, haz clic en el **círculo rojo** de la barra superior.
4. El archivo queda en `~/Vídeos/Screencasts/` (o `~/Videos/Screencasts/`) como `.webm`.

Atajo: `Ctrl + Shift + Alt + R` inicia y detiene la grabación de pantalla completa.

Si la grabación **se corta a los 30 segundos**, quita el límite y vuelve a grabar:
```bash
gsettings set org.gnome.settings-daemon.plugins.media-keys max-screencast-length 0
```

**Opción B, si quieres narrar con voz:** OBS Studio.
```bash
flatpak install flathub com.obsproject.Studio
```
En OBS: fuente *Captura de pantalla (PipeWire)* + tu micrófono → *Iniciar grabación*.

## 3. Guion sugerido (2–3 minutos)
Sigue este orden; la página del proyecto describe lo mismo. **Si el dashboard hace algo que no esperabas, déjalo en el video**: es parte honesta del ejercicio.

| Tiempo aprox. | Qué hacer | Qué debería verse |
|---|---|---|
| 0:00 | Muestra el dashboard apagado y el aviso de prototipo | Panel en reposo, NORMAL |
| 0:10 | **START CAMERA** | Video en vivo con ojos, boca y rostro dibujados; Camera: Connected, Face: Detected, FPS |
| 0:20 | **CALIBRATE**, mirando al frente 5 s | Barra de progreso y el mensaje "Calibrado: EAR abierto…" |
| 0:30 | Conducción normal: mira al frente y parpadea | Riesgo en NORMAL; el parpadeo no sube nada |
| 0:40 | Gira la cabeza a un lado ≈ 3 s | HEAD DISTRACTION; el riesgo sube |
| 0:55 | Cierra los ojos ≥ 2 s | Cierre prolongado; sube el riesgo; banner y alarma si llega a CRITICAL |
| 1:20 | Bosteza (boca muy abierta ≥ 1,5 s) | YAWNING |
| 1:35 | Cabecea hacia abajo | Distracción por cabeza abajo (aunque el modelo pierda el rostro un momento) |
| 1:50 | Celular en la mano, frente a la cámara ≥ 1 s | Recuadro rojo, PHONE DETECTED, banner |
| 2:05 | Mira un celular en tu regazo, cabeza baja ≥ 2 s | LOOKING DOWN (phone?) |
| 2:20 | Muestra el **Risk Timeline** y el **historial de eventos (SQLite)** | La curva de riesgo y las filas guardadas |
| 2:35 | **STOP CAMERA** | Estado detenido |

## 4. Comprimir para la web
Un video de pantalla sin comprimir pesa cientos de MB. Objetivo: **≤ 25 MB** (el repositorio del sitio ya es grande y GitHub avisa desde 50 MB).
```bash
sudo dnf install ffmpeg-free
mkdir -p ~/demo && cd ~/demo
cp ~/Vídeos/Screencasts/"<NOMBRE-DEL-ARCHIVO>.webm" original.webm      # ajusta ruta y nombre

# 1280 px de ancho, 24 fps, VP9, sin audio
ffmpeg -i original.webm -vf "scale=1280:-2,fps=24" -c:v libvpx-vp9 -crf 34 -b:v 0 -an demo.webm

# imagen de portada (cámbiale el segundo a un momento representativo)
ffmpeg -i demo.webm -ss 00:00:30 -frames:v 1 -q:v 3 poster.jpg

ls -lh demo.webm poster.jpg
```
- Si pesa más de 25 MB: sube `-crf` (36–40) o baja a `scale=960:-2`.
- Con narración, quita `-an` y añade `-c:a libopus`.
- WebM/VP9 lo reproducen Chrome, Firefox, Edge y las versiones recientes de Safari. Para un `.mp4` (H.264) hace falta el `ffmpeg` completo de RPM Fusion; no es necesario.

**Antes de publicarlo, míralo completo**: notificaciones, pestañas, tu cara, cualquier cosa que no quieras mostrar.

## 5. Publicarlo en el sitio
La página `/proyectos/driver-monitoring` busca estos archivos en `public/proyectos/driver-monitoring/` y, si existen, muestra el reproductor:
`demo.webm` (obligatorio, o `demo.mp4`) y `poster.jpg` (opcional).
```bash
cd ~/jesus-site
mkdir -p public/proyectos/driver-monitoring
cp ~/demo/demo.webm ~/demo/poster.jpg public/proyectos/driver-monitoring/
git add public/proyectos/driver-monitoring/demo.webm public/proyectos/driver-monitoring/poster.jpg
git commit -m "Video de demostración de AI Driver Monitoring"
git -c http.version=HTTP/1.1 push origin driver-monitor-entrega-1
```
Mientras los archivos no existan, la página muestra "La grabación de pantalla de la demostración se publicará aquí" en lugar de un reproductor roto.
Para que el sitio público lo muestre, la rama tiene que llegar a `main` (eso lo decides tú).
