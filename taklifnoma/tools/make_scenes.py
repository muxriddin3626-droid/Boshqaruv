"""10 ta manzarali dizayn uchun fon (scene-*.svg) va belgi (seal-*.svg) chizadi.
Ishga tushirish: python3 tools/make_scenes.py"""
import math
import random
from make_patterns import save, gul, star

W, H = 390, 844

def grad(i, stops, x2=0, y2=1):
    return f'<linearGradient id="{i}" x1="0" y1="0" x2="{x2}" y2="{y2}">' + ''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops) + '</linearGradient>'
def scene(name, sky, body, defs=''):
    save(f'scene-{name}', W, H, f'<defs>{grad("s", sky)}{defs}</defs><rect width="{W}" height="{H}" fill="url(#s)"/>{body}')
def at(x, y, body, s=1.0, r=0, o=1):
    return f'<g transform="translate({x:.1f} {y:.1f}) rotate({r:.1f}) scale({s:.2f})"' + (f' opacity="{o}"' if o != 1 else '') + f'>{body}</g>'
def hill(y, amp, c, ph=0.0, n=2.0):
    p = [(x, y + amp * math.sin(x / W * math.pi * n + ph)) for x in range(0, W + 1, 13)]
    return f'<path d="M0 {H}L' + 'L'.join(f'{x} {v:.1f}' for x, v in p) + f'L{W} {H}z" fill="{c}"/>'
def dots(rnd, n, y0, y1, c, r0=.5, r1=1.7):
    return ''.join(f'<circle cx="{rnd.uniform(0, W):.0f}" cy="{rnd.uniform(y0, y1):.0f}" r="{rnd.uniform(r0, r1):.1f}" fill="{c}" fill-opacity="{rnd.uniform(.35, 1):.2f}"/>' for _ in range(n))

# ---------- shakllar (markazi 0,0; taxminan 100 birlik)
MOON = '<path d="M14-46A48 48 0 1 0 14 46A38 38 0 1 1 14-46z" fill="{c}"/>'
def flake(c='#fff', w=4):
    arm = f'<path d="M0 0V-46M0-18L-11-29M0-18L11-29M0-31L-8-39M0-31L8-39" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round"/>'
    return ''.join(f'<g transform="rotate({i*60})">{arm}</g>' for i in range(6))
def pine(c, snow):
    return ''.join(f'<path d="M0 {-100+i*24}L{16+i*7} {-62+i*26}H{-16-i*7}z" fill="{c}"/><path d="M0 {-100+i*24}L{7+i*3} {-83+i*25}L0 {-88+i*25}L{-7-i*3} {-83+i*25}z" fill="{snow}"/>' for i in range(3)) + f'<path d="M-4-12h8v18h-8z" fill="{c}"/>'
def lantern(a='#ffb347', b='#e8553a'):
    return f'<path d="M-24-34C-34-6-28 22-17 36H17C28 22 34-6 24-34C12-46-12-46-24-34z" fill="{b}"/><path d="M-14-37C-20-6-16 22-9 36H9C16 22 20-6 14-37C6-43-6-43-14-37z" fill="{a}"/><ellipse cy="30" rx="11" ry="7" fill="#fff3c4"/><path d="M-17 36H17" stroke="#7c2b1c" stroke-width="4"/>'
def butterfly(a, b, c='#4a3b5c'):
    w = f'<path d="M0-4C10-38 46-46 48-22C49-4 24 4 0 2z" fill="{a}"/><path d="M0 2C22 2 38 12 32 28C26 42 6 30 0 8z" fill="{b}"/><circle cx="33" cy="-22" r="5" fill="#fff" fill-opacity=".55"/><circle cx="21" cy="20" r="4" fill="#fff" fill-opacity=".5"/>'
    return f'{w}<g transform="scale(-1 1)">{w}</g><path d="M0-14V22" stroke="{c}" stroke-width="5" stroke-linecap="round"/><path d="M0-14C-3-24-8-28-12-30M0-14C3-24 8-28 12-30" fill="none" stroke="{c}" stroke-width="1.6"/>'
def maple(c, v='#fff'):
    half = 'M0-48L8-31L20-37L17-17L36-26L31-12L46-5L25 10L28 20L0 15'
    return f'<path d="{half}z" fill="{c}"/><path transform="scale(-1 1)" d="{half}z" fill="{c}"/><path d="M0-34V42M0 6L-26-12M0 6L26-12" fill="none" stroke="{v}" stroke-opacity=".55" stroke-width="2"/><path d="M0 14V44" stroke="{c}" stroke-width="4"/>'
def oval_leaf(c):
    return f'<path d="M0-44C24-26 22 14 0 34C-22 14-24-26 0-44z" fill="{c}"/><path d="M0-36V46M0-14L11-22M0-14L-11-22M0 4L13-6M0 4L-13-6" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>'
def tulip(c, d, h=120):
    return f'<path d="M0 0C4 {-h*.4:.0f} -3 {-h*.7:.0f} 0 {-h}" fill="none" stroke="#4f7a46" stroke-width="4"/><path d="M0 0C-26-14-32-52-24-80C-10-58-4-30 0 0z" fill="#6b9a5b"/><path d="M0-4C22-18 28-44 24-66C10-48 3-28 0-4z" fill="#5a8a4f"/><g transform="translate(0 {-h})"><path d="M0 4C-26 2-26-30-17-48C-10-42-6-36 0-52C6-36 10-42 17-48C26-30 26 2 0 4z" fill="{c}"/><path d="M0 4C-13-6-11-32 0-52C11-32 13-6 0 4z" fill="{d}"/></g>'
def flower(c, n=7):
    return ''.join(f'<ellipse transform="rotate({i*360/n:.0f})" cy="-13" rx="6" ry="11" fill="{c}"/>' for i in range(n)) + '<circle r="6" fill="#f3c65b"/>'

def yulduz():
    r = random.Random(4)
    b = dots(r, 130, 0, 660, '#fff') + at(300, 120, f'<circle r="92" fill="#f8e7b4" opacity=".09"/><circle r="66" fill="#f8e7b4" opacity=".1"/>' + MOON.format(c='#f8e7b4'), .85, -25)
    b += f'<path d="M-10 470C110 380 250 420 400 250" fill="none" stroke="#b8a4ee" stroke-opacity=".12" stroke-width="90" stroke-linecap="round"/>'
    b += hill(735, 22, '#1d1a4a', 1) + hill(770, 16, '#131033', 3, 3)
    for x in (24, 52, 74, 318, 346, 372): b += at(x, 792, pine('#0b0924', '#131033'), r.uniform(.55, .95))
    scene('yulduz', [(0, '#0b0d2e'), (.5, '#231d5a'), (.8, '#54408a'), (1, '#7a5aa0')], b)
    save('seal-yulduz', 120, 120, at(60, 60, MOON.format(c='#f8e7b4') + f'<polygon points="{star(26, 0, 15, 5, .42)}" fill="#fff"/>'))
def sakura():
    r = random.Random(8)
    def branch(pts_, seed):
        q = random.Random(seed)
        d = 'M' + 'L'.join(f'{x} {y}' for x, y in pts_)
        out = f'<path d="{d}" fill="none" stroke="#6d4a44" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>'
        for (x1, y1), (x2, y2) in zip(pts_, pts_[1:]):
            for _ in range(6):
                t = q.random(); s = q.uniform(.34, .72)
                out += at(x1 + (x2 - x1) * t + q.uniform(-24, 24), y1 + (y2 - y1) * t + q.uniform(-20, 24), gul(0, 0, 1, *q.choice([('#f7c6d2', '#e79bb0'), ('#fde4ea', '#f0b6c6'), ('#f2a9bd', '#dd8aa2')])), s, q.uniform(0, 72))
        return out
    b = '<circle cx="195" cy="330" r="150" fill="#fff" opacity=".5"/>' + hill(760, 18, '#f6d3da', .5) + hill(796, 12, '#efbfca', 2, 3)
    b += branch([(-10, 40), (70, 66), (150, 52), (232, 92)], 1) + branch([(70, 66), (108, 130), (96, 176)], 2) + branch([(400, 190), (350, 176), (318, 206)], 3) + branch([(400, 700), (330, 736), (262, 728)], 5)
    scene('sakura', [(0, '#fdeef1'), (.6, '#fff8f7'), (1, '#fbdfe5')], b)
    save('seal-sakura', 120, 120, at(60, 60, gul(0, 0, 1.3, '#f7c6d2', '#e38fa7')))
def qish():
    r = random.Random(3)
    b = dots(r, 60, 0, 640, '#fff', 1, 3) + at(322, 96, flake('#fff', 3), 1.25, 12, .8) + at(60, 190, flake('#fff', 3), .7, 0, .7) + at(350, 330, flake('#fff', 3), .5, 20, .6)
    b += hill(690, 26, '#d3e4f1', 2)
    for x, s in ((30, 1.1), (72, .8), (330, .95), (366, 1.25)): b += at(x, 724, pine('#4d7894', '#f4fafd'), s)
    b += hill(756, 14, '#f4fafd', .6)
    scene('qish', [(0, '#8fb7d3'), (.45, '#c3dcec'), (1, '#eaf4fa')], b)
    save('seal-qish', 120, 120, at(60, 60, flake('#3f7698', 5), 1.1))
def fonus():
    r = random.Random(6)
    b = dots(r, 50, 0, 420, '#ffe9c9', .4, 1.3)
    for x, y, s in ((58, 120, 1), (330, 80, .75), (346, 250, 1.1), (30, 300, .6), (120, 58, .5), (250, 170, .42), (28, 640, .8), (364, 612, .6)):
        b += at(x, y, f'<circle r="78" fill="#ffb347" opacity=".13"/>' + lantern(), s, r.uniform(-6, 6))
    b += hill(735, 14, '#43204f', 1, 3) + f'<rect y="752" width="{W}" height="92" fill="#2a1438"/>' + ''.join(f'<rect x="{r.uniform(0, 350):.0f}" y="{y}" width="{r.uniform(24, 70):.0f}" height="2" rx="1" fill="#ffb765" opacity=".45"/>' for y in range(764, 836, 7))
    scene('fonus', [(0, '#24123a'), (.5, '#58264f'), (.8, '#a9474e'), (1, '#e58a4e')], b)
    save('seal-fonus', 120, 120, at(60, 60, lantern(), 1.25))
def dengiz():
    b = '<circle cx="195" cy="560" r="120" fill="#ffe3b8" opacity=".5"/><circle cx="195" cy="560" r="78" fill="#fff0cf"/>'
    b += ''.join(at(x, y, '<path d="M-20 0C-12-10-5-8 0 0C5-8 12-10 20 0" fill="none" stroke="#2b6b7e" stroke-width="3" stroke-linecap="round"/>', s) for x, y, s in ((70, 150, 1), (110, 180, .7), (310, 120, .85), (335, 220, .55)))
    for i, c in enumerate(('#8fd0d3', '#58b0ba', '#2f8b9b', '#1d6c80')): b += hill(610 + i * 58, 9 + i, c, i * 1.7, 6 - i * .5)
    scene('dengiz', [(0, '#bfe6ea'), (.45, '#e9f6f1'), (.7, '#fde6c6'), (1, '#fbd3a8')], b)
    save('seal-dengiz', 120, 120, '<circle cx="60" cy="60" r="54" fill="#fff"/><clipPath id="c"><circle cx="60" cy="60" r="49"/></clipPath><g clip-path="url(#c)"><rect width="120" height="120" fill="#dff2f1"/><circle cx="60" cy="54" r="19" fill="#f7b96a"/><path d="M0 66Q15 56 30 66T60 66T90 66T120 66V120H0z" fill="#58b0ba"/><path d="M0 82Q15 72 30 82T60 82T90 82T120 82V120H0z" fill="#1d6c80"/></g>')
    save('wave-dengiz', 240, 60, '<path d="M0 34Q30 10 60 34T120 34T180 34T240 34V60H0z" fill="#58b0ba" opacity=".5"/><path d="M0 46Q30 26 60 46T120 46T180 46T240 46V60H0z" fill="#1d6c80" opacity=".55"/>')
def kapalak():
    r = random.Random(9)
    P = [('#a78bd0', '#c9b3e8'), ('#e6a6c7', '#f3cbdf'), ('#8fa9e0', '#bccbf0')]
    b = '<circle cx="195" cy="380" r="170" fill="#fff" opacity=".45"/>'
    for x, y, s, a in ((62, 110, .9, -24), (322, 84, .7, 22), (348, 250, .45, -14), (40, 270, .42, 30), (190, 60, .4, 8), (350, 560, .6, 16)): b += at(x, y, butterfly(*P[r.randrange(3)]), s, a)
    b += hill(760, 12, '#cddcc0', 1, 3)
    for i in range(34):
        x, h = r.uniform(0, W), r.uniform(34, 92)
        b += f'<path d="M{x:.0f} 850Q{x+r.uniform(-9,9):.0f} {850-h/2:.0f} {x:.0f} {840-h:.0f}" fill="none" stroke="#7fa06e" stroke-width="2"/>' + at(x, 840 - h, flower(r.choice(['#a78bd0', '#e6a6c7', '#fff', '#8fa9e0'])), r.uniform(.4, .8))
    scene('kapalak', [(0, '#e9e0f7'), (.55, '#fbf7ff'), (1, '#e6efdd')], b)
    save('seal-kapalak', 120, 120, at(60, 60, butterfly(*P[0]), 1.1))
def oltin():
    g = 'url(#g)'
    fan = lambda x, y, R: ''.join(f'<circle cx="{x}" cy="{y}" r="{R*k:.1f}" fill="#101010" stroke="{g}" stroke-width="1.6"/>' for k in (1, .8, .6, .4, .2))
    b = ''.join(f'<path d="M195 0L{195+math.sin(a/12*math.pi-math.pi/2)*900:.0f} {abs(math.cos(a/12*math.pi-math.pi/2))*900:.0f}" stroke="{g}" stroke-width="1" opacity=".3"/>' for a in range(13))
    b += '<rect x="46" y="190" width="298" height="440" fill="#101010" opacity=".72"/>'
    for row in range(4):
        for i in range(-1, 8): b += fan(i * 65 + (row % 2) * 32.5, 738 + row * 32, 32.5)
    for k in (150, 120, 90, 60, 30): b += f'<circle cx="195" cy="0" r="{k}" fill="#101010" stroke="{g}" stroke-width="2"/>'
    b += f'<path d="M14 14H376V690H14zM22 22H368V682H22z" fill="none" stroke="{g}" stroke-width="1.4"/>'
    scene('oltin', [(0, '#0c0c0c'), (1, '#171512')], b, '<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="390" y2="844">' + ''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in ((0, '#8a6425'), (.3, '#f3dc9c'), (.5, '#b98a3c'), (.75, '#f0d488'), (1, '#8a6425'))) + '</linearGradient>')
    save('seal-oltin', 120, 120, ''.join(f'<path d="M60 {6+i*9}L{114-i*9} 60L60 {114-i*9}L{6+i*9} 60z" fill="{"#101010" if i%2==0 else "none"}" stroke="#d9b362" stroke-width="{3 if i==0 else 1.5}"/>' for i in range(4)) + f'<polygon points="{star(60, 60, 20, 8, .4)}" fill="#f0d488"/>')
def kuz():
    r = random.Random(12)
    C = ['#c8502b', '#e08a2e', '#b23a2a', '#d9a63a', '#8f5a2c']
    b = '<circle cx="195" cy="360" r="170" fill="#fff" opacity=".4"/>'
    for cx, cy, n, sp in ((10, 20, 15, 110), (385, 10, 13, 100), (10, 820, 13, 100), (380, 826, 15, 120), (195, 850, 9, 130)):
        for _ in range(n): b += at(cx + r.uniform(-sp, sp), cy + r.uniform(-sp * .75, sp * .75), r.choice([maple, oval_leaf])(r.choice(C)), r.uniform(.5, 1.05), r.uniform(0, 360))
    scene('kuz', [(0, '#fbeed8'), (.5, '#fffaf0'), (1, '#f6dcb6')], b)
    save('seal-kuz', 120, 120, at(60, 60, maple('#c8502b'), 1.15))
def registon():
    r = random.Random(2)
    def madrasa(x, w, h, c):                        # peshtoq, ravoq, ikki gumbaz va minoralar
        y = 772
        a = f'<path d="M{x-w*.22:.0f} {y}V{y-h:.0f}H{x+w*.22:.0f}V{y}z" fill="{c}"/>'
        a += f'<path d="M{x-w*.5:.0f} {y}V{y-h*.52:.0f}H{x+w*.5:.0f}V{y}z" fill="{c}"/>'
        for s in (-1, 1):
            m = x + s * w * .5
            a += f'<path d="M{m-6:.0f} {y}L{m-4.5:.0f} {y-h*1.02:.0f}H{m+4.5:.0f}L{m+6:.0f} {y}zM{m-7:.0f} {y-h*1.02:.0f}h14v-7h-14z" fill="{c}"/>'
            d = x + s * w * .34
            a += f'<path d="M{d-14:.0f} {y-h*.5:.0f}v-12C{d-19:.0f} {y-h*.5-28:.0f} {d-7:.0f} {y-h*.5-40:.0f} {d:.0f} {y-h*.5-48:.0f}C{d+7:.0f} {y-h*.5-40:.0f} {d+19:.0f} {y-h*.5-28:.0f} {d+14:.0f} {y-h*.5-12:.0f}v12z" fill="{c}"/>'
        return a + f'<path d="M{x-w*.13:.0f} {y}V{y-h*.5:.0f}Q{x-w*.12:.0f} {y-h*.68:.0f} {x:.0f} {y-h*.82:.0f}Q{x+w*.12:.0f} {y-h*.68:.0f} {x+w*.13:.0f} {y-h*.5:.0f}V{y}z" fill="#ffc46b" opacity=".85"/>'
    b = dots(r, 40, 0, 300, '#ffe9c9', .4, 1.3) + '<circle cx="195" cy="680" r="150" fill="#ffd08a" opacity=".25"/><circle cx="195" cy="680" r="96" fill="#ffd08a" opacity=".6"/>'
    b += madrasa(58, 128, 112, '#5b2338') + madrasa(332, 128, 112, '#5b2338') + madrasa(195, 158, 142, '#421529')
    b += f'<rect y="771" width="{W}" height="73" fill="#2c0d1f"/>' + ''.join(f'<path d="M{195+(x-195)*.4:.0f} 771L{195+(x-195)*2.2:.0f} 844" stroke="#ffc46b" stroke-opacity=".16"/>' for x in range(-60, 460, 40))
    scene('registon', [(0, '#2b1540'), (.45, '#6b2348'), (.72, '#c4553f'), (.9, '#f2a35a')], b)
    save('seal-registon', 120, 120, f'<polygon points="{star(60, 60, 56)}" fill="#6b2348" stroke="#ffc46b" stroke-width="3"/><path d="M36 88V56Q38 40 60 26Q82 40 84 56V88z" fill="#ffc46b"/><path d="M47 88V60Q49 50 60 42Q71 50 73 60V88z" fill="#6b2348"/>')
def lola():
    r = random.Random(5)
    C = [('#e2483d', '#f0695b'), ('#f0a13a', '#f7bd62'), ('#e87a9b', '#f39cb6'), ('#c9305a', '#dd5577')]
    b = '<circle cx="312" cy="112" r="46" fill="#ffe08a"/><circle cx="312" cy="112" r="68" fill="#ffe08a" opacity=".3"/>'
    for x, y, s in ((88, 130, 1), (240, 210, .7)): b += at(x, y, '<g fill="#fff" opacity=".85"><ellipse rx="46" ry="15"/><circle cx="-14" cy="-10" r="17"/><circle cx="12" cy="-14" r="22"/></g>', s)
    b += hill(660, 24, '#cfe3b4', 0) + hill(706, 18, '#b3d195', 2)
    for i in range(30): b += at(6 + (i % 15) * 27 + r.uniform(-7, 7), 800 + (i // 15) * 40, tulip(*r.choice(C), h=r.uniform(56, 92)), .72 + (i // 15) * .22, r.uniform(-5, 5))
    scene('lola', [(0, '#cfe9f5'), (.55, '#f5fbf4'), (1, '#e3f0cf')], b)
    save('seal-lola', 120, 120, at(60, 118, tulip('#e2483d', '#f0695b', 62)))

if __name__ == '__main__':
    for f in (yulduz, sakura, qish, fonus, dengiz, kapalak, oltin, kuz, registon, lola): f()
