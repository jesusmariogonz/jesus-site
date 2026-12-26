# Qué modelo usar para leer labios: investigación (2026-12-26)

Cada dato dice de dónde sale. Lo que **no** se pudo verificar está marcado. Esto es una fotografía de un día; las cifras de los artículos dependen de sus conjuntos de datos y **no** se pueden trasladar a videos de la vida real.

## 1. GPT-6.3 Astra (OpenAI) — lo que el autor pidió revisar
Fuente: documentación oficial de OpenAI, páginas del modelo y de "video understanding" (consultadas el 2026-12-26) y una llamada de prueba real a la API desde este entorno.
- ID `gpt-6.3-astra`. Entradas: texto, imagen y audio; salida: texto. Contexto de 1,050,000 tokens. Precio: **8 USD por millón de tokens de entrada y 40 por millón de salida**.
- En la API Responses puede **recibir audio directo** y usar una herramienta `video_read` con la que el modelo **inspecciona partes de un video a distintas tasas de fotogramas**; la guía dice que solo Astra soporta hoy comprensión de video. Ejemplo de la guía: 2 fotogramas por segundo a 768 × 432; cuatro de esos fotogramas son unos 1,616 tokens de imagen (≈ 400 por fotograma) antes de compresión.
- **Lo que NO dice la documentación:** nada sobre lectura de labios. No hay una cifra oficial de WER para eso. Se debe **medir**.
- **Cálculo mío (aritmética, no medición):** leer labios exige unos 25 fotogramas por segundo con la boca grande. Un clip de 5 s serían ~125 fotogramas ≈ 50,000 tokens ≈ 0.40 USD de entrada, más la salida. Sirve para probar un modelo, no para subtitular en tiempo real a un usuario.
- Privacidad: los fotogramas salen del dispositivo hacia OpenAI. La guía menciona que con retención cero se borra la copia temporal del video tras cada lectura, y que se puede mandar solo los fotogramas que el modelo pida desde la app propia.
- Para películas y conversación con sonido, Astra (o un reconocimiento de voz) puede **oír**; leer labios solo hace falta cuando no hay audio útil.

## 2. Modelos abiertos de lectura de labios
**Español — Gimeno-Gómez y Martínez-Hinarejos** (*Language Resources and Evaluation*, 2025, DOI 10.1007/s10579-025-09809-4; arXiv 2502.00464). Código en github.com/david-gimeno/evaluating-end2end-spanish-lipreading. WER publicados en su README (leído hoy):
| Conjunto | Escenario | WER |
|---|---|---|
| LIP-RTVE | independiente del hablante | **59.5 ± 1.2 %** |
| LIP-RTVE | dependiente del hablante | 34.2 ± 1.2 % |
| CMU-MOSEAS | independiente | 44.6 ± 0.6 % (modelo de Ma et al., 2022) |
| MuAViC | independiente | 56.3 ± 0.3 % (modelo de Ma et al., 2022) |
| VLRF | dependiente | 24.8 ± 3.4 % |
- **Licencia:** su README dice que el código es solo para **investigación o pruebas, no para uso comercial**. Los pesos están en Zenodo (registro 17443293): **su licencia no se pudo verificar** (la consulta devolvió 403). Entorno: Python 3.8 con conda.
- Lectura: con ~60 % de palabras mal en habla de gente que no vio el modelo, **no sirve para subtitular**.

**Inglés — Auto-AVSR (mpc001)**. Código Apache 2.0; los modelos "pueden tener sus propias licencias derivadas de los datos de entrenamiento" (README). Mejor modelo visual: **20.3 % de WER en LRS3** (charlas TED, inglés), entrenado con 3,291 h; el siguiente, 24.6 %. No incluye español. Pesos en Google Drive.

**Audio + video — mWhisper-Flamingo** (Rouditchenko, Thomas, Kuehne; arXiv 2502.01547). Reconocimiento audiovisual en **9 idiomas, incluido español** (conjunto MuAViC); en ruido supera de forma consistente a Whisper solo con audio, según el resumen. Código BSD-3. Necesita audio y un entorno antiguo (fairseq). **No es lectura de labios pura**: es voz ayudada por la cara.

## 3. Qué significa para el producto
1. **Leer solo los labios, hoy, es demasiado impreciso** para subtítulos útiles: 20 % de error en el mejor caso en inglés de charlas controladas; ~60 % en español, con modelos de investigación.
2. Lo que sí tiene sentido: **audio primero** (voz) y **los labios como refuerzo en ruido** (modelo audiovisual), o lectura de labios solo donde no hay audio y un error se tolera, con la confianza visible.
3. Para personas sordas, un subtítulo equivocado puede inducir a error: debe marcarse como automático y probarse con la comunidad.
4. Corre en servidor (GPU), no en el iPhone: estos modelos no están empaquetados para el teléfono. **No verificado** si hay versiones recortadas.

## 4. Plan del banco de pruebas
Medir en clips propios (tú diciendo frases conocidas en español e inglés): Whisper local (línea base con audio), Astra solo con fotogramas (labios), y después el modelo abierto en español si la licencia de sus pesos lo permite. Métrica: WER por frase, con intervalo de confianza. Con 10 frases por idioma el intervalo es ancho; se amplía si hay señal.
