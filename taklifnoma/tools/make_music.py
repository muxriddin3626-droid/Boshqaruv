"""Saytning o'z kuylarini noldan yozadi (kuy, garmoniya va tovushlar shu faylda). Kerak: numpy, ffmpeg.
Ishga tushirish: python3 tools/make_music.py [kuy_nomi ...]
Yozuv: "5:2 3:1" — 5-pog'ona 2 zarb, keyin 3-pog'ona 1 zarb; r — pauza; | — takt; 8 = yuqori 1."""
import os
import subprocess
import sys
import numpy as np

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'music')
MAJOR, MINOR, DORIAN = [0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 8, 10], [0, 2, 3, 5, 7, 9, 10]
rng = np.random.default_rng(1)

def midi(root, scale, d):
    return root + 12 * ((d - 1) // 7) + scale[(d - 1) % 7]
def bars(s):
    return [[(None if n[0] == 'r' else int(n.split(':')[0]), float(n.split(':')[1])) for n in b.split()] for b in s.split('|')]

# ---------- cholg'ular: (midi, davomiylik, kuch) -> to'lqin
def partials(m, dur, amps, decay, inh=0.0, attack=.003):
    f = 440 * 2 ** ((m - 69) / 12)
    t = np.arange(int(SR * dur)) / SR
    y = np.zeros_like(t)
    for k, a in enumerate(amps, 1):
        fk = f * k * np.sqrt(1 + inh * k * k)
        if fk < 15000:
            y += a * np.sin(2 * np.pi * fk * t + k * .7) * np.exp(-t * decay(k))
    y *= np.minimum(t / attack, 1)
    n = min(len(y), int(.03 * SR))
    y[-n:] *= np.linspace(1, 0, n)
    return y
def piano(m, dur, v):
    b = .45 + (m - 48) * .022
    amps = [np.exp(-(k - 1) * (.62 - v * .22)) * (1 if k % 7 else .3) for k in range(1, 13)]
    y = partials(m, max(dur + .7, 1.6), amps, lambda k: b * (1 + .42 * k), 3e-4, .004)
    y += .35 * partials(m + .04, max(dur + .7, 1.6), amps[:5], lambda k: b * .5 * (1 + .3 * k), 3e-4, .006)
    return y * v * .5
def pluck(m, dur, v, pos=.4, bright=1.0, d0=.9):
    amps = [np.sin(np.pi * k * pos) / k ** (1.7 - .45 * bright) for k in range(1, 22)]
    return partials(m, dur, amps, lambda k: d0 * (1 + (m - 50) * .02) + .10 * k * k ** .6 / bright, 5e-5, .002) * v
harp = lambda m, d, v: pluck(m, 2.8, v * .7, .42, .8, .9)
dutor = lambda m, d, v: pluck(m, 1.3, v * .75, .16, 1.5, 2.3)
def bell(m, dur, v):
    f = 440 * 2 ** ((m - 69) / 12)
    t = np.arange(int(SR * 2.6)) / SR
    y = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for r, a, d in ((1, 1, 1.7), (2, .32, 2.6), (3.01, .16, 4), (5.4, .1, 9)) if f * r < 15000)
    return y * np.minimum(t / .002, 1) * np.minimum((2.6 - t) / .1, 1) * v * .55
def box(m, dur, v):
    return partials(m, 1.9, [1, .12, .03, .22, .02, .05], lambda k: 2.1 + .9 * k, 0, .0015) * v * .6
def pad(m, dur, v):
    n = int(SR * (dur + 1.2))
    t = np.arange(n) / SR
    f = 440 * 2 ** ((m - 69) / 12)
    y = sum(np.sin(2 * np.pi * f * k * (1 + dt) * t + p) / k ** 1.9 for k in range(1, 7) for dt, p in ((-.0022, 0), (.0004, 2), (.0025, 4)))
    e = np.minimum(t / .9, 1) * np.minimum((t[-1] - t) / 1.2, 1)
    return y * np.sin(e * np.pi / 2) ** 2 * v * .13
def nay(m, dur, v, prev=None):
    n = int(SR * (dur + .12))
    t = np.arange(n) / SR
    slide = (prev - m if prev and abs(prev - m) < 6 else -1) * np.exp(-t / .035)
    vib = .16 * np.sin(2 * np.pi * 5.1 * t) * np.clip((t - .35) / .5, 0, 1)
    ph = 2 * np.pi * np.cumsum(440 * 2 ** ((m + slide + vib - 69) / 12)) / SR
    y = np.sin(ph) + .28 * np.sin(2 * ph) + .13 * np.sin(3 * ph) + .04 * np.sin(4 * ph)
    breath = np.convolve(rng.normal(0, 1, n), np.hanning(14) / 7, 'same') * .07
    e = np.minimum(t / .07, 1) * np.minimum((t[-1] - t) / .12, 1) * (1 + .06 * np.sin(2 * np.pi * 5.1 * t))
    return (y + breath) * e * v * .34
def doira(kind, v):
    t = np.arange(int(SR * .5)) / SR
    if kind == 'd':                                                    # dum: past zarb
        return np.sin(2 * np.pi * (78 * t + 2.2 * (1 - np.exp(-t * 28)))) * np.exp(-t * 11) * v
    noise = np.diff(rng.normal(0, 1, len(t) + 1))                       # tak: chetdagi zarb
    return (.22 * noise * np.exp(-t * 75) + .5 * np.sin(2 * np.pi * 410 * t) * np.exp(-t * 48)) * v

class Track:
    def __init__(self, bpm, beats):
        self.b = 60 / bpm
        self.n = int(SR * (beats * self.b + 3.2))
        self.dry, self.wet = np.zeros((2, self.n)), np.zeros((2, self.n))
    def add(self, y, beat, pan=0.0, rev=.3, human=.006):
        i = max(0, int(SR * (beat * self.b + rng.uniform(0, human))))
        y = y[:self.n - i]
        for ch, g in ((0, np.cos((pan + 1) * np.pi / 4)), (1, np.sin((pan + 1) * np.pi / 4))):
            self.dry[ch, i:i + len(y)] += y * g
            self.wet[ch, i:i + len(y)] += y * g * rev
    def melody(self, tune, inst, root, scale, bar, v=.8, pan=0.0, rev=.35, legato=False, octave=0):
        beat, prev = 0, None
        for i, b in enumerate(tune):
            assert abs(sum(d for _, d in b) - bar) < 1e-6, f'takt {i+1}: {b}'
            for j, (d, l) in enumerate(b):
                if d is not None:
                    m = midi(root, scale, d) + octave
                    vv = v * (1 if j == 0 else .86) * (.92 + .16 * np.sin(np.pi * (i % 8) / 7))
                    self.add(nay(m, l * self.b, vv, prev) if legato else inst(m, l * self.b, vv), beat, pan, rev)
                    prev = m
                beat += l
    def save(self, name):
        L = int(SR * 2.4)
        t = np.arange(L) / SR
        out = self.dry.copy()
        N = 1 << int(np.ceil(np.log2(self.n + L)))
        for ch in (0, 1):                                              # zal aks-sadosi
            ir = np.random.default_rng(10 + ch).normal(0, 1, L) * np.exp(-t * 2.9) * np.minimum(t / .012, 1)
            ir = np.convolve(ir, np.ones(5) / 5, 'same')
            ir /= np.sqrt((ir ** 2).sum())
            out[ch] += np.fft.irfft(np.fft.rfft(self.wet[ch], N) * np.fft.rfft(ir, N), N)[:self.n]
        f = int(SR * 2.4)
        out[:, -f:] *= np.cos(np.linspace(0, np.pi / 2, f)) ** 2
        out = np.tanh(out / np.abs(out).max() * 1.15) * .8
        p = subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'loudnorm=I=-18:TP=-2:LRA=11', '-ar', str(SR), '-b:a', '96k', '-map_metadata', '-1', f'{OUT}/{name}.mp3'], input=out.T.astype(np.float32).tobytes())
        assert p.returncode == 0

def triad(root, scale, c, low=0):
    return [midi(root, scale, c + k) + low for k in (0, 2, 4)]
def pads(tr, chords, root, scale, bar, v=.5):
    for i, c in enumerate(chords):
        for k, m in enumerate(triad(root, scale, c)):
            while m > root + 9: m -= 12
            tr.add(pad(m, bar * tr.b, v), i * bar, (-.5, 0, .5)[k], .5)

# ---------- kuylar: nom -> (gamma, akkordlar, kuy); test kuchli zarbni akkordga solishtiradi
SONGS = {
    'arfa': (MAJOR, [1, 6, 4, 5, 1, 3, 4, 5, 6, 3, 4, 1, 4, 1, 5, 1], '5:2 3:1 5:1|8:3 7:1|6:2 4:1 6:1|5:3 r:1|5:2 8:1 9:1|10:2 7:2|8:2 6:1 4:1|5:4|8:2 10:1 9:1|7:3 5:1|6:2 8:1 6:1|5:3 3:1|4:2 6:1 8:1|5:2 3:2|2:2 4:1 2:1|1:4'),
    'pianino': (MAJOR, [4, 5, 3, 6, 4, 5, 1, 1, 4, 5, 3, 6, 2, 5, 1, 1], '8:1.5 6:.5 5:1 4:1|7:2 5:1 7:1|10:1.5 9:.5 7:2|8:3 r:1|6:1 8:1 11:2|9:2 7:2|8:2 5:1 3:1|5:4|8:1 6:1 4:2|5:1 7:1 9:2|7:2 10:1 9:1|8:2 6:2|4:1 6:1 9:2|7:2 5:2|8:4|r:4'),
    'vals': (MAJOR, [1, 1, 5, 5, 5, 5, 1, 1, 1, 1, 4, 4, 2, 5, 1, 1, 6, 6, 3, 3, 4, 4, 1, 1, 2, 2, 5, 5, 4, 5, 1, 1], '5:2 3:1|5:2 8:1|7:2 5:1|9:3|9:2 7:1|9:1 8:1 7:1|8:2 5:1|3:3|5:2 8:1|10:2 8:1|11:2 8:1|6:3|6:1 9:1 8:1|7:2 9:1|8:3|8:2 r:1|10:2 8:1|6:2 8:1|7:2 5:1|3:3|4:1 6:1 8:1|11:2 8:1|10:2 8:1|5:3|6:2 9:1|11:2 9:1|9:2 7:1|5:3|8:2 6:1|7:2 9:1|8:3|8:2 r:1'),
    'quticha': (MAJOR, [1, 5, 6, 3, 4, 1, 2, 5, 1, 5, 6, 3, 4, 1, 5, 1], '3:.5 5:.5 8:1 5:1 3:1|2:.5 5:.5 7:1 5:2|8:.5 6:.5 10:1 8:1 6:1|7:2 5:2|6:.5 8:.5 11:1 8:1 6:1|5:1 8:1 5:2|4:.5 6:.5 9:1 6:1 4:1|5:3 r:1|10:1 8:.5 5:.5 8:2|9:1 7:.5 5:.5 7:2|8:1 10:1 8:1 6:1|7:1 5:1 3:2|4:.5 6:.5 8:1 6:2|5:.5 8:.5 10:1 8:2|9:1 7:1 5:1 7:1|8:4'),
    'qish': (MAJOR, [1, 3, 4, 5, 6, 4, 2, 5, 1, 3, 4, 1, 2, 4, 5, 1], '8:1 r:.5 5:.5 8:1 10:1|7:3 5:1|8:1 6:1 11:1 8:1|9:4|10:1 r:.5 8:.5 6:1 8:1|11:3 8:1|9:1 6:1 4:1 6:1|7:3 r:1|5:1 8:1 10:2|10:1 7:1 5:2|6:1 8:1 11:2|10:3 8:1|9:2 11:1 9:1|8:2 6:2|7:1 9:1 7:1 5:1|8:4'),
    'tun': (MINOR, [1, 6, 3, 7, 1, 4, 6, 7, 6, 3, 4, 1], '5:2 3:1 5:1|8:3 r:1|7:2 5:1 3:1|4:3 r:1|5:1 8:1 10:2|11:2 8:1 6:1|8:2 10:1 8:1|9:3 r:1|10:2 8:1 6:1|7:2 5:2|4:1 6:1 8:2|5:4'),
}
def arfa(tr, ch, tune, sc, R=62):
    for i, c in enumerate(ch):
        a = triad(R - 12, sc, c)
        for j, m in enumerate([a[0], a[1], a[2], a[0] + 12, a[1] + 12, a[0] + 12, a[2], a[1]]):
            tr.add(harp(m, 1, .5 if j else .7), i * 4 + j * .5, -.35 + j * .08, .4)
    pads(tr, ch, R - 12, sc, 4, .4)
    tr.melody(tune, harp, R, sc, 4, .95, .15, .45, octave=12)
def pianino(tr, ch, tune, sc, R=60):
    for i, c in enumerate(ch):
        a = triad(R - 12, sc, c)
        tr.add(piano(a[0] - 12, 3, .6), i * 4, -.25, .3)
        for j, m in enumerate((a[0], a[2], a[1] + 12, a[2])):
            tr.add(piano(m, 1, .33), i * 4 + j + (.5 if j == 3 else 0), -.2, .3)
    tr.melody(tune, piano, R, sc, 4, .85, .15, .4, octave=12)
def vals(tr, ch, tune, sc, R=65):
    for i, c in enumerate(ch):
        a = triad(R - 12, sc, c)
        tr.add(piano(a[0] - 12, 1, .7), i * 3, -.3, .25)
        for q in (1, 2):
            for m in a: tr.add(piano(m, .4, .26), i * 3 + q, -.1, .25)
    pads(tr, ch, R - 12, sc, 3, .35)
    tr.melody(tune, piano, R, sc, 3, .85, .2, .35, octave=12 if R < 62 else 0)
    tr.melody(tune[16:], box, R, sc, 3, 0, 0)                           # taktlar hisobini tekshiradi
    for i, b in enumerate(tune[16:], 16):                               # ikkinchi yarmida qo'ng'iroqcha qo'shiladi
        if b[0][0]: tr.add(box(midi(R, sc, b[0][0]) + 12, 1, .4), i * 3, .5, .6)
def quticha(tr, ch, tune, sc, R=72):
    for i, c in enumerate(ch):
        a = triad(R - 12, sc, c)
        for j, m in enumerate((a[0], a[2], a[1], a[2])): tr.add(box(m, 1, .45), i * 4 + j, -.3, .4)
    tr.melody(tune, box, R, sc, 4, .9, .2, .5)
def qish(tr, ch, tune, sc, R=67):
    pads(tr, ch, R - 12, sc, 4, .6)
    for i, c in enumerate(ch):
        a = triad(R - 12, sc, c)
        for j in range(8): tr.add(box((a + [a[0] + 12])[(0, 2, 3, 2, 1, 2, 3, 2)[j]] + 12, .5, .2), i * 4 + j * .5, .5 if j % 2 else -.5, .6)
    tr.melody(tune, bell, R, sc, 4, .8, 0, .6)
def tun(tr, ch, tune, sc, R=57):
    pads(tr, ch, R - 12, sc, 4, .8)
    pads(tr, ch, R, sc, 4, .3)
    for i, c in enumerate(ch):
        a = triad(R - 12, sc, c)
        tr.add(piano(a[0], 4, .5), i * 4, -.3, .5)
        tr.add(piano(a[2], 3, .3), i * 4 + 1.5, -.1, .5)
        tr.add(piano(a[1] + 12, 2, .3), i * 4 + 2.5, .1, .5)
    tr.melody(tune, piano, R, sc, 4, .75, .2, .7, octave=12)

DUTOR = '1:1 2:.5 3:.5 4:1 3:1|5:1 4:.5 3:.5 2:2|3:.5 4:.5 5:1 6:.5 5:.5 4:1|5:3 r:1|5:.5 6:.5 7:1 6:.5 5:.5 4:1|5:1 4:.5 3:.5 4:2|3:.5 2:.5 3:1 2:.5 1:.5 0:1|1:3 r:1|8:1 7:.5 6:.5 7:1 5:1|6:.5 7:.5 8:1 9:1 8:1|10:1 9:.5 8:.5 9:.5 8:.5 7:1|8:3 r:1|8:.5 7:.5 6:1 7:.5 6:.5 5:1|6:.5 5:.5 4:1 5:2|4:.5 3:.5 4:1 3:.5 2:.5 0:1|1:3 r:1'
def strings(m, dur, v, prev=None):
    """Torli cholg'u: asta kirib, tebranib turadi"""
    n = int(SR * (dur + .25))
    t = np.arange(n) / SR
    slide = (prev - m if prev and abs(prev - m) < 5 else 0) * np.exp(-t / .05)
    vib = .13 * np.sin(2 * np.pi * 5.4 * t) * np.clip((t - .25) / .5, 0, 1)
    ph = 2 * np.pi * np.cumsum(440 * 2 ** ((m + slide + vib - 69) / 12)) / SR
    y = sum(np.sin(k * ph + k) / k ** 1.45 * np.exp(-((k * 440 * 2 ** ((m - 69) / 12)) / 4200) ** 2) for k in range(1, 12))
    return y * np.minimum(t / .16, 1) ** 1.3 * np.minimum((t[-1] - t) / .25, 1) * v * .3
VISOL = '3:2 5:1 8:1|7:3 5:1|6:1.5 5:.5 3:1 6:1|4:3 r:1|6:1 8:1 9:1 8:1|7:2 3:2|4:1 5:1 6:1 4:1|5:3 r:1|10:2 9:1 8:1|9:3 7:1|8:1.5 7:.5 6:1 10:1|8:3 6:1|11:2 10:1 9:1|10:2 7:1 5:1|5:1 4:1 7:1 9:1|8:4'
def visol_song():
    """Oltin nur dizayni uchun: pianino ustida torli cholg'u kuyi, ikkinchi yarmi keng ochiladi"""
    ch, tune, R = [1, 5, 6, 4, 4, 3, 2, 5, 1, 5, 6, 4, 2, 3, 5, 1], bars(VISOL), 67
    for i, (c, b) in enumerate(zip(ch, tune)): assert (b[0][0] - c) % 7 in (0, 2, 4), i + 1
    tr = Track(74, 4 * (len(ch) + 2))
    for i, c in enumerate([1, 4] + ch):
        a, big = triad(R - 12, MAJOR, c), i >= 10
        tr.add(piano(a[0] - 12, 4, .6 if big else .45), i * 4, -.3, .4)
        for j, q in enumerate((0, 2, 3, 4, 5, 4, 3, 2)):
            tr.add(piano((a + [a[0] + 12, a[1] + 12, a[2] + 12])[q], 1, .34 if j else .42), i * 4 + j * .5, -.3 + j * .07, .45)
        for m in a: tr.add(pad(m, 4 * tr.b, .75 if big else .4), i * 4, .1, .6)
        if big:
            for j, q in enumerate((0, 1, 2, 3)): tr.add(harp((a + [a[0] + 12])[q] + 12, 1, .4), i * 4 + 2 + j * .5, .5, .6)
    tr.melody([[(None, 4.0)]] * 2 + tune[:8], piano, R, MAJOR, 4, .8, .1, .5)
    beat, prev = 40, None
    for b in tune[8:]:
        for d, l in b:
            m = midi(R, MAJOR, d)
            tr.add(strings(m, l * tr.b, .95, prev), beat, .1, .6); tr.add(strings(m - 12, l * tr.b, .4), beat, -.3, .6)
            tr.add(piano(m, l * tr.b, .4), beat, .2, .4)
            beat, prev = beat + l, m
    tr.save('visol')
ISHQ = '5:3 4:.5 3:.5|1:3 3:1|5:2 7:2|7:1.5 6:.5 5:1 4:1|4:2 6:1 8:1|5:3 3:1|4:1 3:1 2:1 4:1|5:3 r:1|8:2 7:.5 8:.5 10:1|10:1.5 9:.5 8:1 6:1|7:2 9:1 10:1|9:2 7:2|8:1 6:1 4:1 6:1|8:1.5 7:.5 5:2|6:1 5:1 4:1 2:1|1:4'
def ishq_song():
    """Qirmizi gul dizayni uchun: violonchel yakkaxon, ostida pianino; ikkinchi yarmida skripka qo'shiladi"""
    ch, tune, R = [1, 6, 3, 7, 4, 1, 7, 5, 1, 6, 3, 7, 4, 1, 4, 1], bars(ISHQ), 62
    for i, (c, b) in enumerate(zip(ch, tune)): assert (b[0][0] - c) % 7 in (0, 2, 4), i + 1
    tr = Track(68, 4 * (len(ch) + 2))
    for i, c in enumerate([1, 1] + ch):
        a, big = triad(R - 12, MINOR, c), i >= 10
        if c == 5: a[1] += 1                                            # beshinchi pog'ona katta uchtovushlik
        tr.add(piano(a[0] - 12, 4, .62), i * 4, -.3, .4)
        for j, q in enumerate((0, 2, 3, 4, 3, 2, 3, 2)):
            tr.add(piano((a + [a[0] + 12, a[1] + 12])[q], 1, .36 if j else .45), i * 4 + j * .5, -.35 + j * .08, .5)
        for m in a: tr.add(pad(m, 4 * tr.b, .8 if big else .45), i * 4, .1, .6)
        if big: tr.add(doira('d', .5), i * 4, 0, .7)
    beat, prev = 8, None
    for i, b in enumerate(tune):
        for d, l in b:
            if d is not None:
                m = midi(R, MINOR, d)
                tr.add(strings(m - 12, l * tr.b, 1.05, prev and prev - 12), beat, -.1, .6)
                if i >= 8: tr.add(strings(m, l * tr.b, .75, prev), beat, .35, .7)
                prev = m
            beat += l
    tr.save('ishq')
def sub(m, dur, v):
    """Chuqur bas: zarb bilan boshlanib, cho'zilib so'nadi. Telefon karnayida ham eshitilishi uchun ustki tovushlari bor"""
    t = np.arange(int(SR * (dur + .15))) / SR
    f = 440 * 2 ** ((m - 69) / 12)
    ph = 2 * np.pi * (f * t + f * 2.2 * .035 * (1 - np.exp(-t / .035)))
    y = np.tanh(1.9 * np.sin(ph)) + .22 * np.sin(2 * ph) * np.exp(-t * 2) + .16 * np.sin(3 * ph) * np.exp(-t * 3)
    return y * np.minimum(t / .004, 1) * np.exp(-t * .55) * np.minimum((t[-1] - t) / .15, 1) * v * .42
def snap(v):
    t = np.arange(int(SR * .22)) / SR
    n = np.diff(rng.normal(0, 1, len(t) + 1))
    body = np.sin(2 * np.pi * 1850 * t) * np.exp(-t * 95) + .5 * np.sin(2 * np.pi * 2600 * t) * np.exp(-t * 120)
    return (.4 * body + .13 * n * (np.exp(-t * 60) + .8 * np.exp(-np.maximum(t - .012, 0) * 90) * (t > .012))) * v
def ooh(m, dur, v, prev=None):
    """So'zsiz mayin ovoz: tovushdan tovushga sirg'alib o'tadi"""
    n = int(SR * (dur + .3))
    t = np.arange(n) / SR
    slide = (prev - m if prev and abs(prev - m) < 8 else -2) * np.exp(-(t / .11) ** 1.6)
    vib = .22 * np.sin(2 * np.pi * 5.3 * t) * np.clip((t - .35) / .7, 0, 1)
    f = 440 * 2 ** ((m + slide + vib - 69) / 12)
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.zeros(n)
    for k in range(1, 14):                                              # "u" va "o" orasidagi formantlar
        fk = f * k
        a = np.exp(-((fk - 420) / 210) ** 2) + .42 * np.exp(-((fk - 860) / 190) ** 2) + .07 * np.exp(-((fk - 2650) / 420) ** 2) + .10 / k
        y += a * np.sin(k * ph + k * k * .4)
    air = np.convolve(rng.normal(0, 1, n), np.hanning(9) / 4.5, 'same') * .035
    e = np.minimum(t / .13, 1) * np.minimum((t[-1] - t) / .3, 1)
    return (y + air) * e * v * .5
BAXMAL = '5:3 4:1|3:2 1:2|6:1 5:1.5 3:1.5|4:4|5:1 7:3|6:2 5:1 3:1|4:1.5 5:.5 7:2|5:3 r:1|8:3 7:1|10:2 8:1 7:1|6:1 8:2 10:1|9:3 7:1|8:1 7:1 5:2|6:3 5:1|4:2 2:1 4:1|1:4'
def baxmal_song():
    """Qirmizi gul dizayni uchun: zamonaviy, sekin; chuqur bas, qarsillash, chertma va so'zsiz ovoz"""
    ch, tune, R = [1, 1, 6, 4, 3, 6, 7, 5, 1, 3, 6, 7, 1, 6, 7, 1], bars(BAXMAL), 56
    ch[14] = 4
    for i, (c, b) in enumerate(zip(ch, tune)): assert (b[0][0] - c) % 7 in (0, 2, 4), i + 1
    seq = [1, 6] + ch
    tr = Track(70, 4 * len(seq))
    for i, c in enumerate(seq):
        a, big, bt = triad(R, MINOR, c), i >= 10, i * 4
        low = a[0] - 12
        while low > 45: low -= 12
        while low < 32: low += 12
        if i >= 1:
            for q, l, v in (((0, 2.4, 2.1), (2.5, 1.4, 1.6)) if i % 2 else ((0, 1.4, 2.1), (1.5, 1.4, 1.3), (3, .95, 1.6))):
                tr.add(sub(low, l * tr.b, v), bt + q, 0, .04, .001)
        if i >= 2:
            for q in (1, 3): tr.add(snap(1.3), bt + q, .12, .45, .003)
        arp = [a[0], a[2], a[1] + 12, a[2], a[0] + 12, a[2], a[1] + 12, a[2] + 12]
        for j, m in enumerate(arp):
            tr.add(pluck(m + 12, 1.1, .5 if j % 4 else .64, .3, .6, 2.0), bt + j * .5, .45 if j % 2 else -.45, .55)
            if big: tr.add(box(m + 24, .5, .10), bt + j * .5 + .25, -.5 if j % 2 else .5, .7)
        for m in a: tr.add(pad(m, 4 * tr.b, .75 if big else .5), bt, 0, .6)
    beat, prev = 8, None
    for i, b in enumerate(tune):
        for d, l in b:
            if d is not None:
                m = midi(R, MINOR, d)
                tr.add(ooh(m, l * tr.b, .56, prev), beat, 0, .75)
                if i >= 8:                                              # ikkinchi ovoz: gammada uchlik pastda
                    lo = midi(R, MINOR, d - 2)
                    tr.add(ooh(lo, l * tr.b, .3), beat, -.55, .8)
                prev = m
            beat += l
    tr.save('baxmal')
UMR = '3:2 5:2|8:3 7:1|5:3 3:1|4:2 2:2|5:2 8:2|6:1 8:1 10:2|8:2 6:1 4:1|5:3 r:1|10:2 9:1 8:1|10:3 8:1|7:1 9:1 12:2|11:1 9:1 7:2|8:2 10:1 12:1|13:2 12:1 10:1|11:1 10:1 8:1 6:1|8:4'
def umr_song():
    """Kino dizayni uchun: yakka pianino asta boshlanadi, keyin ovoz, torlar va zarblar bilan kengayadi"""
    ch, tune, R = [1, 6, 3, 7, 1, 6, 4, 5, 1, 6, 3, 7, 1, 6, 4, 1], bars(UMR), 60
    for i, (c, b) in enumerate(zip(ch, tune)): assert (b[0][0] - c) % 7 in (0, 2, 4), i + 1
    seq = [1, 6] + ch
    tr = Track(63, 4 * len(seq))
    for i, c in enumerate(seq):
        a, bt = triad(R - 12, MINOR, c), i * 4
        if c == 5: a[1] += 1
        mid, big = i >= 6, i >= 10
        tr.add(piano(a[0] - 12, 4, .7 if big else .5), bt, -.3, .5)
        for j, q in enumerate((0, 2, 4, 3, 5, 3, 4, 2) if big else (0, 2, 3, 4)):
            step = .5 if big else 1
            tr.add(piano((a + [m + 12 for m in a])[q], 1.4, .36 if j else .46), bt + j * step, -.3 + j * .08, .6)
        if mid:
            for m in a: tr.add(pad(m, 4 * tr.b, .85 if big else .5), bt, .1, .6)
        if big:
            low = a[0] - 12
            while low > 43: low -= 12
            tr.add(sub(low, 3 * tr.b, 1.3), bt, 0, .05, .001)
            for q, v in ((0, .9), (2.5, .5)): tr.add(doira('d', v), bt + q, 0, .8)
            tr.add(snap(.6), bt + 2, .2, .9)
    beat, prev = 8, None
    for i, b in enumerate(tune):
        for d, l in b:
            if d is not None:
                m = midi(R, MINOR, d)
                tr.add(piano(m, l * tr.b, .75 if i < 8 else .5), beat, .15, .6)
                if 4 <= i: tr.add(ooh(m - 12, l * tr.b, .36, prev and prev - 12), beat, -.1, .8)
                if i >= 8: tr.add(strings(m, l * tr.b, .8, prev), beat, .3, .7); tr.add(strings(m - 12, l * tr.b, .6), beat, -.35, .7)
                prev = m
            beat += l
    tr.save('umr')
# 3D dizaynlar kuylari: nom -> bpm, takt, gamma, asosiy tovush, akkordlar, kuy, yetakchi, jo'r, zarb, ikkinchi yarimda qo'shiluvchi
WOW = {
    'sahna': (66, 4, MINOR, 57, [1, 6, 3, 7, 1, 4, 6, 5, 1, 6, 3, 7, 4, 6, 5, 1], '5:3 8:1|8:2 7:1 6:1|7:2 5:2|4:1 5:1 7:2|8:3 10:1|11:2 10:1 8:1|10:2 8:1 6:1|7:4|12:3 10:1|10:2 8:2|12:1 10:1 7:2|9:2 11:2|11:2 10:1 8:1|10:3 8:1|9:1 7:1 5:2|8:4', 'strings', 'piano', 'katta', 'strings'),
    'samarqand': (92, 4, DORIAN, 62, [1, 1, 4, 1, 7, 1, 4, 5, 1, 1, 4, 1, 7, 4, 5, 1], '1:1 3:.5 4:.5 5:2|5:1 6:.5 5:.5 4:1 3:1|4:1 6:.5 7:.5 8:2|5:3 r:1|7:1 6:.5 5:.5 4:1 2:1|3:1 4:.5 5:.5 3:2|4:1 3:.5 2:.5 1:1 4:1|5:3 r:1|8:1.5 9:.5 10:2|10:.5 9:.5 8:.5 7:.5 8:2|11:1 10:.5 9:.5 8:1 6:1|8:3 5:1|7:1 9:1 8:.5 7:.5 5:1|6:1 8:.5 7:.5 6:1 4:1|5:1 4:.5 3:.5 2:2|1:4', 'nay', 'dutor', 'doira', 'strings'),
    'olmos': (72, 4, MAJOR, 65, [1, 5, 6, 4, 1, 3, 4, 5, 6, 4, 1, 5, 6, 3, 4, 1], '10:2 9:1 8:1|9:2 7:1 5:1|8:3 6:1|6:1 8:1 11:2|10:2 12:1 10:1|7:2 10:2|8:1 11:1 10:1 8:1|9:4|10:1 13:1 12:2|11:2 10:1 8:1|12:2 10:1 8:1|9:3 7:1|8:1 10:1 13:2|12:2 10:1 7:1|11:1 10:1 8:2|8:4', 'harp', 'quti', 'mayin', 'ooh'),
    'tolqin': (63, 4, MAJOR, 62, [4, 1, 5, 6, 4, 1, 2, 5, 4, 1, 3, 6, 4, 5, 1, 1], '6:2 8:2|5:3 3:1|7:2 9:1 7:1|8:4|11:2 10:1 8:1|8:2 5:2|6:2 9:1 8:1|7:4|13:2 11:1 8:1|10:3 8:1|7:1 10:1 12:2|10:2 8:2|11:1 10:1 8:1 6:1|9:2 7:2|8:4|r:4', 'ooh', 'harp', 'mayin', 'piano'),
    'zarb': (76, 4, MINOR, 54, [1, 1, 6, 7, 1, 1, 4, 5, 6, 7, 1, 3, 6, 4, 7, 1], '8:1.5 7:.5 5:2|3:1 5:1 8:2|8:1.5 10:.5 8:2|9:2 7:2|10:1.5 9:.5 8:2|5:1 8:1 10:2|11:2 10:1 8:1|9:3 7:1|10:2 13:2|11:2 9:2|12:2 10:1 8:1|10:3 7:1|8:1 10:1 13:2|11:2 8:2|9:1 11:1 9:1 7:1|8:4', 'ooh', 'chertma', 'chuqur', 'strings'),
    'ertak': (96, 3, MAJOR, 67, [1, 5, 6, 3, 4, 1, 2, 5, 1, 5, 6, 3, 4, 5, 1, 1, 6, 3, 4, 1, 6, 3, 2, 5, 1, 5, 6, 3, 4, 5, 1, 1], '5:1 8:1 10:1|9:2 7:1|8:1 10:1 13:1|12:2 10:1|11:1 10:1 8:1|10:2 8:1|9:1 8:1 6:1|7:3|5:1 8:1 10:1|12:2 9:1|13:1 12:1 10:1|10:2 7:1|8:1 11:1 10:1|9:2 7:1|8:3|8:2 r:1|13:2 12:1|10:2 7:1|11:1 8:1 6:1|8:3|10:1 8:1 6:1|7:2 5:1|6:1 9:1 11:1|9:3|10:1 12:1 15:1|14:2 12:1|13:1 10:1 8:1|12:2 10:1|11:1 13:1 11:1|9:1 7:1 9:1|8:3|8:2 r:1', 'quti', 'harp', 'vals', 'strings'),
    'oydin': (60, 4, MINOR, 59, [1, 3, 6, 4, 1, 7, 6, 5, 3, 7, 6, 1, 4, 6, 7, 1], '5:4|7:1 5:1 3:2|8:3 6:1|6:1 4:1 8:2|10:3 9:1|9:1 7:1 11:2|10:2 8:2|9:3 r:1|12:2 10:2|11:1 9:1 7:2|8:1 10:1 13:2|12:3 10:1|11:2 8:2|10:1 8:1 6:2|7:2 9:2|8:4', 'nay', 'piano', 'mayin', 'ooh'),
    'bal': (118, 3, MAJOR, 63, [1, 1, 6, 6, 4, 4, 5, 5, 1, 1, 3, 3, 4, 2, 5, 1, 6, 6, 3, 3, 4, 4, 1, 1, 2, 2, 6, 6, 4, 5, 1, 1], '5:3|8:2 10:1|10:3|8:2 6:1|8:3|11:2 10:1|9:3|9:1 7:1 5:1|10:3|12:2 10:1|12:3|10:2 7:1|11:2 10:1|9:2 8:1|7:1 9:1 7:1|8:3|13:3|12:2 10:1|10:3|7:2 10:1|11:2 13:1|11:1 10:1 8:1|12:3|10:2 8:1|9:2 11:1|13:2 11:1|10:3|8:2 10:1|11:1 10:1 8:1|9:1 11:1 7:1|8:3|8:2 r:1', 'strings', 'piano', 'vals', 'strings'),
    'alla': (68, 4, MAJOR, 60, [1, 4, 1, 5, 6, 3, 4, 5, 1, 4, 3, 6, 2, 5, 1, 1], '5:1.5 6:.5 5:2|8:2 6:2|5:1 3:1 5:2|2:3 r:1|8:1.5 9:.5 8:2|7:2 5:2|6:1 8:1 6:1 4:1|5:4|10:1.5 9:.5 8:2|11:2 8:2|10:1 7:1 5:2|8:2 6:1 8:1|9:2 6:2|7:1 9:1 7:1 5:1|8:4|r:4', 'quti', 'piano', 'mayin', 'ooh'),
    'multfilm': (112, 4, MAJOR, 60, [1, 1, 4, 5, 6, 4, 2, 5, 1, 3, 4, 1, 4, 5, 1, 1, 6, 3, 4, 1, 6, 3, 2, 5, 1, 5, 6, 4, 4, 5, 1, 1], '5:1 8:1 8:.5 9:.5 10:1|8:1 5:1 8:2|11:1 11:.5 10:.5 9:1 8:1|9:2 7:1 5:1|8:1 10:1 13:1 12:1|11:1 10:.5 11:.5 8:2|9:1 11:1 10:1 9:1|7:3 r:1|5:1 8:1 8:.5 9:.5 10:1|12:1 10:1 7:2|11:1 11:.5 12:.5 13:1 11:1|10:2 8:2|11:1 10:1 9:1 8:1|7:1 9:1 11:1 9:1|8:1 10:.5 9:.5 8:2|8:2 r:2|13:1 12:.5 13:.5 10:2|12:1 11:.5 12:.5 7:2|11:1 13:1 15:1 13:1|12:2 10:2|13:1 15:1 13:1 10:1|14:1 12:1 10:2|11:1 9:1 11:1 13:1|12:3 r:1|15:1 13:.5 12:.5 10:1 12:1|14:1 12:1 9:2|13:1 12:1 10:1 8:1|11:2 13:2|11:1 13:1 11:1 8:1|9:1 11:1 9:1 7:1|8:1 10:1 12:1 15:1|15:2 r:2', 'piano', 'chertma', 'mayin', 'strings'),
    'kalit': (72, 4, MAJOR, 60, [1, 5, 6, 3, 4, 1, 2, 5, 1, 5, 6, 3, 4, 5, 1, 1, 6, 3, 4, 1, 6, 3, 2, 5, 4, 5, 3, 6, 4, 5, 1, 1], '5:.5 8:.5 10:1 8:2|9:1 7:1 5:2|8:.5 10:.5 12:1 10:2|10:1 9:1 7:2|8:1 6:1 11:1 10:1|10:2 8:2|9:1 11:1 9:1 6:1|7:3 r:1|8:.5 10:.5 12:1 10:2|12:1 11:1 9:2|13:1 12:1 10:2|12:1 10:1 7:2|11:1 10:1 8:1 6:1|7:1 9:1 11:1 9:1|8:4|8:2 r:2|13:1.5 12:.5 10:2|12:1.5 10:.5 7:2|8:1 11:1 13:2|12:2 10:2|13:1 15:1 13:1 10:1|14:1 12:1 10:2|11:1 9:1 13:1 11:1|12:3 r:1|15:1 13:1 11:2|14:1 11:1 9:2|12:1 10:1 14:1 12:1|13:2 10:2|11:1 13:1 11:1 8:1|9:2 7:2|8:4|8:2 r:2', 'quti', 'harp', 'mayin', 'strings'),
    'tovus': (76, 4, DORIAN, 59, [1, 4, 7, 1, 3, 4, 5, 1, 1, 7, 4, 1, 3, 7, 4, 1], '5:1.5 6:.5 8:2|8:1 6:1 4:2|7:1.5 6:.5 4:1 2:1|3:3 r:1|7:1 8:.5 7:.5 5:2|6:1.5 8:.5 11:2|9:1 8:1 7:1 5:1|8:4|12:1.5 11:.5 10:2|11:1 9:1 7:2|8:1 11:1 13:1 11:1|12:3 10:1|14:1.5 12:.5 10:2|11:1.5 9:.5 7:2|8:1 10:.5 9:.5 8:1 6:1|8:4', 'nay', 'harp', 'katta', 'strings'),
    'shar': (92, 4, MAJOR, 62, [1, 5, 4, 1, 6, 3, 4, 5, 1, 5, 6, 4, 1, 5, 4, 1], '5:1 8:1 10:1 12:1|12:1.5 11:.5 9:2|11:1 10:1 8:1 6:1|10:3 r:1|10:1 12:1 13:2|12:1 10:1 7:2|8:1 11:1 13:1 11:1|12:3 r:1|15:1.5 14:.5 12:2|14:1 12:1 9:2|13:1 12:1 10:1 13:1|15:2 13:2|12:1.5 10:.5 8:2|9:1 11:1 9:1 7:1|8:1 11:1 10:1 8:1|8:3 r:1', 'piano', 'chertma', 'mayin', 'strings'),
    'qorshar': (84, 3, MAJOR, 64, [1, 5, 6, 3, 4, 1, 2, 5, 6, 3, 4, 1, 4, 5, 1, 1], '8:1 7:1 8:1|9:2 5:1|10:1 9:1 8:1|7:3|6:1 8:1 11:1|10:2 8:1|9:1 8:1 6:1|7:2 r:1|13:1 12:1 10:1|12:2 10:1|11:1 10:1 8:1|12:3|13:1 11:1 8:1|9:1 11:1 7:1|8:3|8:2 r:1', 'quti', 'harp', 'vals', 'strings'),
    'qogoz': (104, 4, MAJOR, 65, [1, 6, 4, 5, 1, 3, 4, 5, 6, 4, 1, 5, 4, 5, 1, 1], '5:.5 5:.5 8:1 7:1 5:1|6:1 8:1 5:2|4:.5 6:.5 8:1 6:1 8:1|9:3 r:1|10:.5 10:.5 8:1 5:1 8:1|7:1 10:1 7:2|6:1 8:1 11:1 10:1|9:3 r:1|13:1 12:.5 10:.5 8:2|11:1 10:.5 8:.5 6:2|10:1 12:1 10:1 8:1|9:2 7:2|8:.5 10:.5 11:1 13:1 11:1|12:1 11:1 9:1 7:1|8:1 10:1 12:1 10:1|8:3 r:1', 'quti', 'chertma', 'mayin', 'piano'),
    'bayram': (120, 4, MAJOR, 62, [1, 4, 5, 1, 6, 4, 5, 5, 1, 4, 5, 6, 4, 5, 1, 1], '5:.5 5:.5 8:1 10:1 8:1|11:1 10:.5 8:.5 6:2|7:.5 7:.5 9:1 11:1 9:1|10:3 r:1|10:.5 10:.5 13:1 12:1 10:1|11:1 13:1 11:1 8:1|9:1 11:1 14:1 11:1|12:3 r:1|15:1 12:.5 10:.5 12:2|13:1 11:.5 8:.5 11:2|14:1 12:.5 11:.5 9:2|13:1 12:1 10:2|11:.5 11:.5 13:1 11:1 8:1|9:1 11:1 9:1 7:1|8:1 10:1 12:1 10:1|8:2 15:1 r:1', 'piano', 'chertma', 'mayin', 'quti'),
    'parvoz': (108, 4, MAJOR, 57, [1, 5, 6, 4, 1, 5, 4, 5, 6, 4, 1, 5, 6, 4, 5, 1], '5:1 8:1 9:1 10:1|9:3 5:1|8:1 10:1 12:1 13:1|11:3 r:1|10:1 12:1 15:1 12:1|14:2 12:1 9:1|11:1 13:1 11:1 8:1|9:3 r:1|13:1.5 12:.5 10:2|11:1.5 13:.5 15:2|15:1 14:.5 12:.5 10:2|12:1 11:1 9:2|13:1 15:1 13:1 10:1|11:1 13:1 11:1 8:1|9:1 11:1 14:2|15:3 r:1', 'piano', 'quti', 'chuqur', 'strings'),
    'jungli': (112, 4, MAJOR, 65, [1, 1, 4, 5, 1, 1, 2, 5, 4, 1, 4, 5, 6, 2, 5, 1], '8:.5 5:.5 8:.5 10:.5 8:1 5:1|8:.5 10:.5 12:1 10:2|11:.5 8:.5 11:.5 13:.5 11:1 8:1|9:3 r:1|8:.5 5:.5 8:.5 10:.5 12:1 10:1|8:1 10:1 8:2|9:1 11:.5 9:.5 6:1 9:1|7:3 r:1|11:1 13:.5 11:.5 8:2|10:1 12:.5 10:.5 8:2|11:.5 11:.5 13:1 11:1 8:1|9:1 11:1 9:2|10:.5 10:.5 13:1 12:1 10:1|9:1 11:1 9:1 6:1|7:1 9:1 11:1 9:1|8:3 r:1', 'quti', 'chertma', 'doira', 'piano'),
    'nafis': (82, 4, MAJOR, 58, [6, 4, 1, 5, 6, 4, 1, 5, 4, 5, 6, 3, 4, 2, 5, 5, 1, 5, 6, 3, 4, 1, 2, 5, 6, 4, 1, 5, 4, 5, 1, 1], '8:1.5 10:.5 8:1 6:1|8:2 11:1 10:1|10:1.5 8:.5 5:2|7:3 r:1|6:1 8:1 10:1 13:1|11:2 13:1 11:1|12:2 10:2|9:3 r:1|11:1.5 13:.5 11:1 8:1|9:1 11:1 14:2|13:1.5 12:.5 10:2|10:1 7:1 5:2|8:1 11:1 13:1 11:1|13:2 11:1 9:1|12:1.5 11:.5 9:2|9:2 r:2|15:2 12:1 10:1|14:1.5 12:.5 9:2|13:1 12:1 10:1 8:1|12:3 10:1|11:1 13:1 15:1 13:1|12:2 10:1 8:1|9:1 11:1 13:1 11:1|12:3 r:1|13:1.5 15:.5 13:1 10:1|11:2 13:1 11:1|10:1 12:1 15:2|14:2 12:1 9:1|11:1.5 10:.5 8:2|9:1 7:1 9:2|8:4|8:2 r:2', 'piano', 'harp', 'mayin', 'strings'),
    'raqs': (104, 3, MINOR, 57, [1, 1, 4, 4, 5, 5, 1, 1, 6, 6, 4, 4, 5, 5, 1, 1, 4, 4, 1, 1, 7, 7, 3, 3, 4, 4, 1, 1, 5, 5, 1, 1], '8:2 7:1|8:1 10:1 12:1|11:2 10:1|8:3|9:2 8:1|7:1 9:1 11:1|10:2 8:1|5:3|10:2 9:1|10:1 12:1 13:1|13:2 11:1|8:3|12:1 11:1 9:1|7:2 9:1|8:3|8:2 r:1|11:1 13:1 15:1|15:2 13:1|12:2 10:1|8:3|9:1 11:1 14:1|14:2 11:1|12:2 10:1|7:3|13:2 11:1|8:1 11:1 13:1|12:2 10:1|8:1 10:1 12:1|14:2 11:1|9:1 7:1 5:1|8:3|8:2 r:1', 'strings', 'piano', 'vals', 'quti'),
    'favvora': (70, 4, MAJOR, 60, [6, 4, 1, 5, 6, 4, 1, 5, 4, 5, 3, 6, 2, 4, 5, 5, 1, 5, 6, 4, 1, 5, 4, 5, 4, 5, 6, 1, 4, 5, 1, 1], '10:2 8:1 7:1|8:2 6:2|5:1 8:1 10:2|9:3 r:1|10:1 12:1 13:2|13:1 12:1 10:2|10:2 8:1 5:1|7:3 r:1|8:1 10:1 11:2|12:2 9:2|10:1 12:1 14:2|13:3 12:1|11:2 9:1 11:1|13:2 11:2|12:4|14:2 12:2|15:3 12:1|14:2 12:1 9:1|13:2 10:1 12:1|13:1 12:1 11:2|12:2 10:1 8:1|9:2 7:2|8:1 11:1 10:1 8:1|9:4|13:3 11:1|12:2 14:2|13:1 12:1 10:2|10:2 8:2|8:1 11:1 13:2|12:2 11:1 9:1|8:4|8:3 r:1', 'strings', 'piano', 'mayin', 'quti'),
    'oqqush': (76, 3, MINOR, 62, [1, 6, 3, 7, 4, 1, 6, 5, 1, 6, 4, 7, 3, 6, 5, 1, 3, 7, 4, 1, 6, 3, 4, 5, 1, 6, 3, 7, 4, 5, 1, 1], '8:2 7:1|8:1 10:1 13:1|12:2 10:1|9:3|11:2 10:1|8:2 5:1|6:1 8:1 10:1|9:3|12:2 10:1|13:2 10:1|11:1 13:1 15:1|14:3|12:1 10:1 7:1|10:2 8:1|9:1 7:1 5:1|8:3|14:2 12:1|11:1 9:1 7:1|8:2 11:1|10:3|13:1 12:1 10:1|10:2 7:1|8:1 9:1 11:1|9:3|15:2 12:1|13:2 10:1|12:1 10:1 7:1|9:2 7:1|8:1 11:1 10:1|9:2 7:1|8:3|8:2 r:1', 'strings', 'harp', 'mayin', 'quti'),
    'dala': (66, 4, MAJOR, 62, [1, 5, 6, 4, 1, 3, 4, 5, 6, 3, 4, 1, 2, 5, 1, 1], '5:3 3:1|7:2 5:2|8:3 7:1|6:2 4:2|5:1 8:1 10:2|10:1 9:1 7:2|8:2 6:1 8:1|9:4|13:2 12:1 10:1|10:2 7:2|11:1.5 10:.5 8:2|12:3 10:1|11:1 9:1 6:2|7:1 9:1 11:2|10:1 9:1 8:2|8:4', 'strings', 'harp', 'mayin', 'piano'),
    'kecha': (70, 4, MINOR, 60, [1, 6, 3, 7, 4, 1, 6, 5, 1, 6, 3, 7, 4, 6, 5, 1], '5:2 8:2|8:1.5 7:.5 6:2|7:2 10:1 9:1|9:3 7:1|8:1.5 9:.5 11:2|10:2 8:1 7:1|6:1 8:1 10:2|9:4|12:3 10:1|10:1 8:1 13:2|12:2 10:1 9:1|11:2 9:2|11:1.5 10:.5 8:2|10:1 8:1 6:2|7:2 9:2|8:4', 'piano', 'harp', 'katta', 'strings'),
    'bahor': (74, 4, MAJOR, 64, [1, 3, 4, 1, 6, 3, 2, 5, 1, 3, 4, 1, 4, 5, 6, 1], '3:1 5:1 8:2|7:2 5:2|6:1 8:1 11:1 10:1|8:3 5:1|10:2 8:1 6:1|7:1 10:1 7:2|9:2 8:1 6:1|7:4|12:2 10:1 8:1|10:2 12:2|13:2 11:1 8:1|12:3 10:1|11:1 10:1 8:1 6:1|9:1 11:1 9:1 7:1|8:2 10:2|8:4', 'piano', 'harp', 'mayin', 'strings'),
    # Har o'yinning o'z kuyi (cards.js: tur 'oyin' va 'taxta')
    'savol': (108, 4, MAJOR, 64, [1, 6, 4, 5, 1, 3, 4, 5, 6, 4, 2, 5, 4, 5, 1, 1], '5:.5 3:.5 5:1 8:1 r:1|8:.5 6:.5 8:1 10:1 r:1|11:1 10:.5 8:.5 6:1 8:1|9:2 7:1 r:1|10:.5 8:.5 10:1 12:1 r:1|12:.5 10:.5 7:1 10:2|11:.5 13:.5 11:1 8:1 6:1|9:3 r:1|13:1 12:.5 10:.5 8:2|11:1 10:.5 8:.5 6:2|9:.5 11:.5 13:1 11:1 9:1|12:3 r:1|13:.5 11:.5 8:1 11:1 13:1|14:1 12:1 9:1 11:1|10:1 8:.5 10:.5 12:1 10:1|8:3 r:1', 'quti', 'chertma', 'mayin', 'piano'),
    'tutqich': (124, 4, MAJOR, 60, [1, 1, 5, 5, 6, 6, 4, 5, 1, 3, 4, 1, 4, 5, 1, 1], '8:.5 9:.5 10:.5 8:.5 12:1 10:1|8:.5 9:.5 10:.5 8:.5 5:2|7:.5 8:.5 9:.5 7:.5 11:1 9:1|7:.5 8:.5 9:.5 7:.5 5:2|10:.5 11:.5 12:.5 10:.5 13:1 12:1|10:1 8:1 6:2|8:.5 10:.5 11:1 13:1 11:1|9:2 12:2|15:1 12:.5 10:.5 12:1 10:1|14:1 12:.5 10:.5 7:2|13:1 11:.5 8:.5 11:1 13:1|12:2 10:1 8:1|11:.5 13:.5 15:1 13:1 11:1|12:.5 14:.5 16:1 14:1 12:1|15:1 12:1 10:1 12:1|15:3 r:1', 'quti', 'harp', 'doira', 'piano'),
    'juftlik': (76, 4, MAJOR, 62, [6, 3, 4, 1, 2, 6, 4, 5, 6, 3, 4, 1, 2, 5, 1, 1], '8:1.5 10:.5 13:2|12:1.5 10:.5 7:2|8:1 11:1 10:1 8:1|10:3 r:1|9:1.5 11:.5 13:1 11:1|10:2 8:2|6:1 8:1 11:1 13:1|12:3 r:1|15:1.5 13:.5 10:2|14:1.5 12:.5 10:2|13:1 11:1 8:1 11:1|12:2 10:2|11:1 9:1 13:1 11:1|9:1 11:1 14:2|12:1 10:1 8:2|8:3 r:1', 'harp', 'piano', 'mayin', 'strings'),
    'sirli': (84, 4, MINOR, 62, [1, 7, 6, 5, 1, 4, 6, 5, 3, 7, 1, 6, 4, 1, 5, 1], '8:.5 7:.5 8:1 5:2|9:.5 8:.5 7:1 4:2|8:.5 7:.5 6:1 3:1 6:1|5:3 r:1|10:.5 9:.5 8:1 5:1 8:1|11:1 10:.5 9:.5 8:2|10:.5 8:.5 6:1 8:1 10:1|9:3 r:1|12:1 10:1 7:2|11:1 9:1 7:1 9:1|12:.5 10:.5 8:1 12:2|13:1 12:.5 10:.5 8:2|11:1 8:1 11:1 13:1|12:1 10:1 8:2|9:1 7:1 5:1 7:1|8:3 r:1', 'piano', 'quti', 'mayin', 'ooh'),
    'aylanma': (126, 3, MAJOR, 65, [1, 1, 4, 4, 5, 5, 1, 1, 6, 6, 4, 4, 2, 5, 1, 1, 4, 4, 1, 1, 5, 5, 6, 6, 4, 4, 1, 1, 5, 5, 1, 1], '8:1 10:1 12:1|12:2 10:1|13:1 11:1 8:1|11:3|9:1 11:1 14:1|12:2 9:1|10:1 8:1 5:1|8:3|10:1 13:1 12:1|10:2 8:1|11:1 13:1 11:1|8:3|9:1 11:1 9:1|7:1 9:1 11:1|10:2 9:1|8:3|13:1 15:1 13:1|11:2 13:1|12:1 15:1 12:1|10:3|14:1 12:1 9:1|11:2 9:1|10:1 13:1 15:1|13:3|11:1 13:1 15:1|13:2 11:1|12:1 10:1 8:1|10:3|12:1 11:1 9:1|14:2 12:1|15:3|15:2 r:1', 'quti', 'piano', 'vals', 'strings'),
    'suhbat': (70, 4, MAJOR, 59, [1, 4, 6, 5, 1, 3, 4, 5, 4, 5, 3, 6, 2, 5, 1, 1], '5:1 8:1.5 7:.5 5:1|6:2 8:2|10:1 8:1.5 6:.5 8:1|9:3 r:1|12:1 10:1.5 8:.5 10:1|7:2 10:2|11:1 10:1 8:1 6:1|9:3 r:1|13:2 11:1 8:1|12:2 9:1 11:1|10:1.5 12:.5 14:2|13:3 10:1|11:1 9:1 6:1 9:1|7:1 9:1 12:2|10:2 9:1 7:1|8:4', 'nay', 'harp', 'mayin', 'piano'),
    'shashka': (100, 4, DORIAN, 57, [1, 1, 7, 1, 4, 1, 7, 5, 1, 3, 4, 1, 7, 4, 5, 1], '8:.5 9:.5 10:.5 9:.5 8:1 5:1|8:1 10:1 12:2|11:.5 10:.5 9:.5 10:.5 11:1 7:1|8:3 r:1|11:.5 12:.5 13:.5 12:.5 11:1 8:1|10:1 8:1 5:2|9:.5 8:.5 7:1 9:1 11:1|12:3 r:1|15:1 14:.5 12:.5 12:2|14:.5 12:.5 10:1 12:2|13:.5 12:.5 11:1 8:1 11:1|12:3 r:1|11:.5 10:.5 9:1 11:1 14:1|13:1 11:1 8:2|9:.5 10:.5 12:1 9:1 7:1|8:3 r:1', 'harp', 'dutor', 'doira', 'strings'),
    'shaxmat': (66, 4, MINOR, 61, [1, 6, 4, 5, 1, 3, 7, 5, 6, 7, 3, 6, 4, 5, 1, 1], '8:2 10:1 12:1|13:3 12:1|11:1.5 10:.5 8:2|9:3 r:1|12:2 10:1 8:1|10:2 14:2|11:1 9:1 7:1 9:1|9:3 r:1|10:1 13:1 15:2|14:2 11:2|12:1 14:1 10:2|13:2 10:1 8:1|11:1 13:1 15:1 13:1|12:2 9:2|10:1 9:1 8:2|8:4', 'strings', 'harp', 'katta', 'quti'),
    'yurak4': (116, 4, MAJOR, 62, [4, 5, 3, 6, 4, 5, 1, 1, 4, 5, 3, 6, 2, 5, 1, 1], '8:1 11:.5 10:.5 8:1 6:1|9:1 12:.5 11:.5 9:2|10:1 12:.5 10:.5 7:1 10:1|8:2 10:2|11:1 13:.5 11:.5 8:1 11:1|12:1 11:.5 9:.5 7:2|8:1 10:1 12:1 10:1|8:3 r:1|13:1 15:.5 13:.5 11:2|14:1 12:.5 9:.5 12:2|14:1 12:1 10:1 12:1|13:2 10:2|11:.5 13:.5 16:1 13:1 11:1|12:.5 14:.5 16:1 14:1 12:1|15:1 12:1 10:1 12:1|15:3 r:1', 'piano', 'chertma', 'chuqur', 'quti'),
    'harf': (92, 4, MAJOR, 67, [1, 3, 6, 1, 4, 1, 2, 5, 6, 3, 4, 1, 4, 5, 1, 1], '5:1 r:.5 5:.5 8:1 7:1|7:1 r:.5 5:.5 3:2|6:1 r:.5 6:.5 10:1 8:1|8:2 5:1 r:1|8:1 r:.5 8:.5 11:1 10:1|10:1 8:1 5:2|6:1 9:1 8:1 6:1|7:3 r:1|10:1 r:.5 8:.5 13:1 12:1|12:1 10:1 7:2|11:1 r:.5 10:.5 8:1 6:1|10:2 8:1 r:1|11:1 8:1 11:1 13:1|12:1 9:1 7:1 9:1|10:1 8:1 9:1 7:1|8:3 r:1', 'harp', 'quti', 'mayin', 'piano'),
    'boyoq': (132, 4, DORIAN, 62, [1, 4, 1, 4, 3, 7, 4, 5, 1, 4, 1, 4, 3, 7, 4, 1], '8:1 10:.5 12:.5 r:.5 12:.5 10:1|11:1 13:1 11:1 8:1|12:1 10:.5 8:.5 r:.5 8:.5 10:1|11:3 r:1|10:1 12:.5 14:.5 r:.5 14:.5 12:1|11:1 9:1 7:1 9:1|8:.5 11:.5 13:1 11:1 8:1|9:3 r:1|15:1 12:.5 10:.5 r:.5 10:.5 12:1|13:1 11:1 8:1 11:1|12:1 15:.5 12:.5 r:.5 10:.5 8:1|13:3 r:1|14:1 12:1 10:1 12:1|11:1 14:1 11:1 9:1|13:1 11:.5 8:.5 11:1 13:1|15:3 r:1', 'piano', 'chertma', 'doira', 'strings'),
}
def wow_song(name):
    bpm, bar, sc, R, ch, tune, lead, acc, beat_, second = WOW[name]
    tune = bars(tune)
    for i, (c, b) in enumerate(zip(ch, tune)):                          # kuchli zarb akkordga mos bo'lsin
        assert abs(sum(l for _, l in b) - bar) < 1e-6, (name, i + 1)
        d = b[0][0]
        if d is not None and (d - c) % 7 not in (0, 2, 4): b[0] = (next(d + k for k in (1, -1, 2, -2) if (d + k - c) % 7 in (0, 2, 4)), b[0][1])
    intro = 2 if bar == 4 else 4
    seq = ch[:intro] + ch
    tr = Track(bpm, bar * len(seq))
    half = intro + len(ch) // 2
    LEAD = dict(piano=piano, harp=harp, quti=lambda m, d, v: box(m + 12, d, v * 1.3))
    ACC = dict(piano=lambda m, v: piano(m, 1.2, v * .8), harp=lambda m, v: harp(m + 12, 1, v), quti=lambda m, v: box(m + 24, 1, v * .8), chertma=lambda m, v: pluck(m + 12, 1.1, v * .9, .3, .6, 2.), dutor=lambda m, v: dutor(m, 1, v))
    for i, c in enumerate(seq):
        a, bt, big = triad(R - 12, sc, c), i * bar, i >= half
        if sc is MINOR and c == 5: a[1] += 1
        six = a + [m + 12 for m in a]
        low = a[0] - 12
        while low > 47: low -= 12
        while low < 33: low += 12
        if bar == 3:
            tr.add(piano(low + 12, 2, .55), bt, -.3, .3)
            for q in (1, 2):
                for m in a: tr.add(ACC[acc](m, .26), bt + q, -.15 + .2 * (q - 1), .35)
        else:
            pat = [0, 2, 1, 2, 3, 2, 1, 2] if acc == 'dutor' else [0, 2, 3, 4, 5, 4, 3, 2]
            for j, q in enumerate(pat): tr.add(ACC[acc](six[q], (.42 if j else .55) * (1 if big or i < intro else .85)), bt + j * .5, -.4 + j * .1, .5)
            tr.add(piano(low + 12, 3, .5), bt, -.2, .4)
        if i >= intro or acc != 'dutor':
            for k, m in enumerate(a): tr.add(pad(m, bar * tr.b, .75 if big else .45), bt, (-.5, 0, .5)[k], .6)
        if beat_ == 'chuqur' and i >= 1:
            for q, l, v in ((0, 1.8, 1.9), (2.5, 1.2, 1.4)): tr.add(sub(low, l * tr.b, v), bt + q, 0, .04, .001)
            if i >= intro:
                for q in (1, 3): tr.add(snap(1.2), bt + q, .1, .5, .003)
        if beat_ == 'katta' and i >= intro:
            tr.add(doira('d', 1.1 if big else .6), bt, 0, .9)
            if big: tr.add(doira('d', .7), bt + 2.5, 0, .9); tr.add(sub(low, 3 * tr.b, 1.1), bt, 0, .05, .001)
        if beat_ == 'doira' and i >= 1:
            for q, k, v in ((0, 'd', .9), (1, 't', .45), (1.5, 't', .3), (2, 'd', .6), (2.5, 't', .35), (3, 't', .5), (3.5, 't', .25)): tr.add(doira(k, v * (1 if big else .75)), bt + q, .15, .35)
        if beat_ in ('mayin', 'vals') and big:
            tr.add(sub(low, (bar - .5) * tr.b, .8), bt, 0, .05, .001)
            if bar == 4: tr.add(doira('d', .4), bt, 0, .7)
    beat, prev = intro * bar, None
    LONG = dict(strings=(strings, 1.05), nay=(nay, 1.), ooh=(ooh, .62))
    for i, b in enumerate(tune):
        for d, l in b:
            if d is not None:
                m, big = midi(R, sc, d), i >= len(tune) // 2
                if lead in LONG:
                    f, v = LONG[lead]
                    mm = m - 12 if lead == 'ooh' and m > 76 else m
                    tr.add(f(mm, l * tr.b, v, prev), beat, .08, .65)
                    prev = mm
                else: tr.add(LEAD[lead](m, l * tr.b, 1.0), beat, .12, .55)
                if big:
                    o = m - 12
                    if second == 'strings': tr.add(strings(o, l * tr.b, .55), beat, -.4, .7)
                    elif second == 'ooh': tr.add(ooh(o if o < 74 else o - 12, l * tr.b, .34), beat, -.4, .8)
                    else: tr.add(piano(o, l * tr.b, .5), beat, -.3, .6)
            beat += l
    tr.save(name)
def dutor_song():
    tune, R = bars(DUTOR), 57
    tr = Track(104, 4 * (2 + len(tune) + 8))
    seq = tune + tune[:7] + [tune[15]]
    def hits(i, soft):                                                  # usul: dum tak-tak dum tak
        for q, k, v in ((0, 'd', .8), (1, 't', .5), (1.5, 't', .35), (2, 'd', .6), (3, 't', .55), (3.5, 't', .25)):
            tr.add(doira(k, v * soft), i * 4 + q, .3, .2, .004)
    for i in range(2 + len(seq)): hits(i, .55 if i < 2 else .75)
    for i, b in enumerate(seq, 2):
        beat = i * 4
        for d, l in b:
            steps = max(1, int(round(l / .5))) if l < 3 else 6
            for s in range(steps):                                      # chertish: kuy tori + ochiq tor
                if d is not None:
                    v = .8 if s == 0 else .42
                    tr.add(dutor(midi(R, DORIAN, d), .5, v), beat + s * .5, -.15, .25)
                    tr.add(dutor(R - 5 if d in (2, 5, 0, 7) else R - 12, .5, v * .5), beat + s * .5 + .02, -.25, .2)
            beat += l
    tr.save('dutor')
NAY = '5:2 4:.5 3:.5 4:1|5:3 r:1|7:1.5 6:.5 5:1 4:1|5:1 3:1 4:2|3:1 2:.5 3:.5 1:2|r:1 1:1 3:1 4:1|5:1.5 6:.5 8:2|7:.5 8:.5 7:1 5:2|6:1 5:.5 4:.5 5:2|4:1 3:.5 2:.5 3:2|2:1 3:.5 2:.5 0:1 2:1|1:4'
def nay_song():
    tune, R = bars(NAY), 62
    tr = Track(64, 4 * (len(tune) + 1))
    for i in range(len(tune) + 1):
        for m, v in ((R - 24, .6), (R - 17, .45), (R - 12, .4)): tr.add(pad(m, 4 * tr.b, v), i * 4, 0, .5)
        for j, m in enumerate((R - 12, R - 5, R, R - 5)): tr.add(dutor(m, 1, .3), i * 4 + j, -.4, .4)
        for q, k, v in ((0, 'd', .5), (1.5, 't', .2), (2, 'd', .32), (3, 't', .26)): tr.add(doira(k, v), i * 4 + q, .35, .4)
    tr.melody([[(None, 4.0)]] + tune, None, R, DORIAN, 4, .8, .1, .6, legato=True, octave=12)
    tr.save('nay')

TEMPO = {'arfa': (80, 4), 'pianino': (72, 4), 'vals': (138, 3), 'quticha': (100, 4), 'qish': (88, 4), 'tun': (60, 4)}
if __name__ == '__main__':
    for name in sys.argv[1:] or [*SONGS, 'dutor', 'nay', 'visol', 'ishq', 'baxmal', 'umr', *WOW]:
        if name in WOW:
            wow_song(name)
            continue
        if name in SONGS:
            sc, ch, s = SONGS[name]
            tune = bars(s)
            assert len(tune) == len(ch), name
            for i, (c, b) in enumerate(zip(ch, tune)):                  # birinchi nota akkordda bo'lsin
                assert b[0][0] is None or (b[0][0] - c) % 7 in (0, 2, 4), (name, i + 1)
            bpm, bar = TEMPO[name]
            tr = Track(bpm, bar * len(ch))
            globals()[name](tr, ch, tune, sc)
            tr.save(name)
        else:
            globals()[name + '_song']()
