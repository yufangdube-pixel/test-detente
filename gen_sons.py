"""Fabrique les cinq sons intégrés de Porte-courage. Chacun est un bruit calculé sur une période exacte
(synthèse dans le domaine fréquentiel : la fin se raccorde au début), donc sans droit d'auteur et sans coupure.
Usage : python3 -I gen_sons.py DOSSIER_SORTIE      (demande numpy ; écrit les cinq .wav dans le dossier)
Les fichiers du dépôt sortent de ce programme, octet pour octet (graine fixe) : ne change rien ici sans refaire les .wav.
"""
import sys, wave
import numpy as np

SR = 22050
SECONDS = 16
N = SR * SECONDS
TARGET_RMS = 0.178   # même niveau que bruit-blanc.wav
MAX_PEAK = 0.9
rng = np.random.default_rng(20261212)
freqs = np.fft.rfftfreq(N, 1 / SR)


def from_spectrum(amp):
    """Bruit périodique : amplitude imposée, phases au hasard."""
    ph = rng.uniform(0, 2 * np.pi, len(freqs))
    spec = amp * np.exp(1j * ph)
    spec[0] = 0
    return np.fft.irfft(spec, N)


def band(lo, hi, soft=0.25):
    """Fenêtre passe-bande douce (montée/descente en cosinus, en octaves)."""
    f = np.maximum(freqs, 1e-9)
    up = np.clip((np.log2(f) - np.log2(lo)) / soft, 0, 1)
    down = np.clip((np.log2(hi) - np.log2(f)) / soft, 0, 1)
    return (0.5 - 0.5 * np.cos(np.pi * up)) * (0.5 - 0.5 * np.cos(np.pi * down))


def normalise(x, target=TARGET_RMS):
    """Ramène au niveau cible, puis écrase doucement les rares pics (limiteur tanh)."""
    x = x - x.mean()
    g = target / x.std()
    for _ in range(12):
        y = MAX_PEAK * np.tanh(x * g / MAX_PEAK)
        r = y.std()
        if abs(r - target) < 0.002:
            break
        g *= target / r
    return y


def write(path, x):
    pcm = np.clip(x, -1, 1)
    pcm = (pcm * 32767).astype('<i2')
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def periodic_env(cycles_amps, power=1.0):
    t = np.arange(N) / N
    e = np.zeros(N)
    for c, a in cycles_amps:
        e += a * np.sin(2 * np.pi * c * t + rng.uniform(0, 2 * np.pi))
    e = (e - e.min()) / (e.max() - e.min())
    return e ** power


def impulses(rate_per_s, shape):
    """Impulsions aléatoires (positions et amplitudes) placées sur un cercle, puis filtrées par `shape`."""
    n = rng.poisson(rate_per_s * SECONDS)
    pos = rng.integers(0, N, n)
    amp = rng.gamma(3.0, 1 / 3.0, n)
    sig = np.zeros(N)
    np.add.at(sig, pos, amp)
    return np.fft.irfft(np.fft.rfft(sig) * shape, N)


f = np.maximum(freqs, 1.0)

# Bruit blanc : spectre plat. Plus clair, donc niveau un peu plus bas (l'oreille est sensible aux aigus).
blanc = normalise(from_spectrum(band(30, 10500, 0.3)), 0.10)

# Bruit brun : amplitude en 1/f, graves renforcés
brun = normalise(from_spectrum(band(35, 6000, 0.5) / f))

# Vagues : un lit grave continu + un "chuintement" qui monte et redescend
lit = from_spectrum(band(40, 2500, 0.5) / f ** 0.8)
lit /= lit.std()
chuintement = from_spectrum(band(600, 9000, 0.7) / f ** 0.3)
chuintement /= chuintement.std()
env = periodic_env([(2, 1.0), (3, 0.45), (5, 0.2)], power=2.2)
vagues = normalise(lit * (0.35 + 0.65 * env) + chuintement * (0.04 + 0.55 * env), 0.15)

# Pluie douce : voile dense + gouttes moyennes + quelques grosses gouttes plus graves
voile = impulses(9000, band(1500, 9500, 0.6))
voile /= voile.std()
gouttes = impulses(260, band(1800, 7500, 0.5))
gouttes /= gouttes.std()
grosses = impulses(22, band(700, 3200, 0.5))
grosses /= grosses.std()
pluie = normalise(voile * 1.0 + gouttes * 0.55 + grosses * 0.22, 0.10)

out = sys.argv[1]
for name, x in [('blanc-clair', blanc), ('bruit-brun', brun), ('vagues', vagues), ('pluie', pluie)]:
    write(f'{out}/{name}.wav', x)
    seam = abs(x[0] - x[-1])
    step = np.abs(np.diff(x)).mean()
    print(f'{name}: rms={x.std():.3f} peak={np.abs(x).max():.3f} raccord={seam:.4f} (pas moyen {step:.4f})')

# ---------------------------------------------------------------------------------------------
# Bruit doux (refait en décembre 2026) : plus rond, aigus adoucis, niveau perçu plus bas que l'ancien.
# Son propre générateur aléatoire : les quatre sons ci-dessus ne changent pas si on modifie celui-ci.
TARGET_A = -22.5   # niveau perçu visé, en dBFS pondéré A (l'ancien « Bruit doux » : -17,2)
rng_doux = np.random.default_rng(20261212 + 7)
fd = np.fft.rfftfreq(N, 1 / SR); fd[0] = 1e-3


def a_weight(fr):
    f2 = fr ** 2
    ra = (12194 ** 2 * f2 ** 2) / ((f2 + 20.6 ** 2) * np.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2))
    return ra / ra[np.argmin(abs(fr - 1000))]


def a_level(x):
    xa = np.fft.irfft(np.fft.rfft(x) * a_weight(np.fft.rfftfreq(len(x), 1 / SR)), len(x))
    return 20 * np.log10(xa.std())


# Pente douce (comme un souffle de ventilateur lointain), graves tenus, aigus qui descendent vite.
amp = fd ** -0.5 / np.sqrt(1 + (70 / fd) ** 4) / np.sqrt(1 + (fd / 1500) ** 4)
amp[0] = 0
doux = np.fft.irfft(amp * np.exp(1j * rng_doux.uniform(0, 2 * np.pi, len(fd))), N)
doux -= doux.mean()
doux *= 10 ** ((TARGET_A - a_level(doux)) / 20)
assert 20 * np.log10(np.abs(doux).max()) < -3.0   # jamais près de l'écrêtage

write(f'{out}/bruit-doux.wav', doux)
step = np.abs(np.diff(doux))
print(f'bruit-doux: A={a_level(doux):.1f} dBFS(A) crete={20*np.log10(np.abs(doux).max()):.1f} dBFS raccord={abs(doux[0]-doux[-1]):.4f} (pas moyen {step.mean():.4f})')
