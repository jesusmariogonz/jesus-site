#!/usr/bin/env python3
"""Música de fondo sintética por línea editorial.
Uso: python3 scripts/musica_fondo.py <perfil> <duracion_s> <salida.wav> [semilla]
Perfiles: estoico | liderazgo | ia | psicologia
Cubre TODA la duración (el generador anterior se apagaba hacia el seg. 57)."""
import sys, zlib, wave
import numpy as np

PERFILES = {
  # acordes (Hz), segundos por acorde, escala de campanas, nivel de campanas, pulso grave (BPM, 0 = sin)
  "estoico":   dict(ac=[[110,165,220,261.63],[87.31,130.81,174.61,261.63],[130.81,196,261.63,329.63],[98,146.83,196,293.66]],
                    seg=9.5, sc=[440,523.25,587.33,659.25,783.99,880], campana=.035, cada=5.0, pulso=0, reverb=1.9, brillo=1.0),
  "liderazgo": dict(ac=[[130.81,196,261.63,329.63],[110,164.81,220,329.63],[87.31,130.81,174.61,261.63],[98,146.83,196,293.66]],
                    seg=7.0, sc=[523.25,587.33,659.25,783.99,880,1046.5], campana=.04, cada=3.6, pulso=0, reverb=1.5, brillo=1.35),
  "ia":        dict(ac=[[82.41,123.47,164.81,246.94],[73.42,110,146.83,220],[65.41,98,130.81,196],[73.42,110,146.83,220]],
                    seg=6.0, sc=[659.25,739.99,987.77,1108.7,1318.5], campana=.02, cada=1.5, pulso=72, reverb=1.1, brillo=1.6),
  "psicologia":dict(ac=[[146.83,220,293.66,349.23],[98,146.83,196,293.66],[110,164.81,220,329.63],[130.81,196,261.63,329.63]],
                    seg=8.0, sc=[587.33,659.25,698.46,880,987.77], campana=.03, cada=4.2, pulso=0, reverb=1.7, brillo=1.15),
}

def main():
    perfil, D, salida = sys.argv[1], float(sys.argv[2]), sys.argv[3]
    semilla = int(sys.argv[4]) if len(sys.argv) > 4 else zlib.crc32(salida.encode()) % 10000
    P = PERFILES[perfil]
    sr = 44100; n = int(sr*D); t = np.arange(n)/sr
    rng = np.random.default_rng(semilla)

    def note(f, t0, dur, amp, att=2.5, rel=3.5):
        m = (t >= t0) & (t < t0+dur+rel); tt = t[m]-t0
        env = np.minimum(1, tt/att)*np.where(tt > dur, np.exp(-(tt-dur)*1.3), 1)
        s = sum(a*np.sin(2*np.pi*f*k*tt+ph) for k, a, ph in [(1,1,0),(2,.35*P["brillo"],1),(3,.12*P["brillo"],2),(1.003,.6,.5),(0.997,.6,.9)])
        out = np.zeros(n); out[m] = amp*env*s; return out

    x = np.zeros(n); i = 0
    while i*P["seg"] < D:
        ch = P["ac"][i % 4]
        for f in ch: x += note(f, i*P["seg"], P["seg"], .06)
        x += note(ch[0]/2, i*P["seg"], P["seg"], .10); i += 1
    for tt in np.arange(3.0+rng.random()*2, D-3, P["cada"]*(0.8+0.4*rng.random())):
        f = P["sc"][int(rng.integers(0, len(P["sc"])))]; m = t >= tt; d = t[m]-tt
        x[m] += P["campana"]*np.sin(2*np.pi*f*d)*np.exp(-d*1.6)*(d < 6)
    if P["pulso"]:   # latido grave suave
        per = 60.0/P["pulso"]
        for tt in np.arange(2.0, D-2, per):
            m = t >= tt; d = t[m]-tt
            x[m] += .05*np.sin(2*np.pi*(52+30*np.exp(-d*18))*d)*np.exp(-d*7)*(d < .6)
    L = int(sr*3.2); ir = rng.standard_normal(L)*np.exp(-np.arange(L)/sr*P["reverb"]); ir[0] = 0
    N = 1 << int(np.ceil(np.log2(n+L)))
    wet = np.fft.irfft(np.fft.rfft(x, N)*np.fft.rfft(ir, N), N)[:n]; wet /= np.abs(wet).max()+1e-9
    mx = np.abs(x).max()+1e-9
    y = .55*x/mx + .55*wet
    y *= np.minimum(1, t/3)*np.minimum(1, (D-t)/1.0)
    y = y/np.abs(y).max()*.7
    st = np.stack([y, np.roll(y, int(sr*.012))], 1)
    with wave.open(salida, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((st*32767).astype('<i2').tobytes())
    print(f"música ok · perfil={perfil} · {D:.1f}s · semilla={semilla}")

if __name__ == "__main__":
    main()
