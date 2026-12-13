import math, sys
OUT = sys.argv[1]

SKIN = '''<radialGradient id="skin" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#e6b089"/><stop offset=".55" stop-color="#c98b5e"/><stop offset="1" stop-color="#8f5a37"/></radialGradient>
<radialGradient id="orb" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#f6cdb0"/><stop offset=".5" stop-color="#e3a582"/><stop offset="1" stop-color="#b0704f"/></radialGradient>
<linearGradient id="limb" x1="0" x2="1"><stop offset="0" stop-color="#a8693f"/><stop offset=".45" stop-color="#d79a6c"/><stop offset="1" stop-color="#9a5f3a"/></linearGradient>
<linearGradient id="hide" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8863f"/><stop offset="1" stop-color="#7d5424"/></linearGradient>'''

def limb(x1, y1, x2, y2, w):
    return (f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="#5c3720" stroke-width="{w+5}" stroke-linecap="round"/>'
            f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="url(#skin)" stroke-width="{w}" stroke-linecap="round"/>'
            f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="#f0c29d" stroke-opacity=".35" stroke-width="{w*0.28}" stroke-linecap="round" transform="translate(-{w*0.18},-{w*0.12})"/>')

def orb(cx, cy, closed=False):
    rx, ry = 22, 24
    sx, sy, srx, sry = cx, cy + 0.1 * ry, 0.56 * rx, 0.34 * ry
    eye = (f'<ellipse cx="{sx}" cy="{sy}" rx="{srx}" ry="{sry}" fill="#fbf7ef" stroke="#6b3b22" stroke-width="1.6"/>'
           if not closed else
           f'<path d="M{sx-srx},{sy} Q{sx},{sy+sry*1.3} {sx+srx},{sy}" fill="none" stroke="#5a2f1a" stroke-width="2.2" stroke-linecap="round"/>'
           + ''.join(f'<line x1="{sx+dx}" y1="{sy+sry*0.55}" x2="{sx+dx*1.15}" y2="{sy+sry*1.15}" stroke="#5a2f1a" stroke-width="1.4"/>' for dx in (-srx*0.6, 0, srx*0.6)))
    crease = f'<path d="M{sx-srx*1.1},{sy-sry*1.25} Q{sx},{sy-sry*2.1} {sx+srx*1.1},{sy-sry*1.25}" fill="none" stroke="#a5603e" stroke-width="1.3" stroke-opacity=".7"/>'
    return (f'<ellipse cx="{cx}" cy="{cy+2}" rx="{rx+2}" ry="{ry+2}" fill="#5c3720" opacity=".55"/>'
            f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="url(#orb)" stroke="#7b4428" stroke-width="2"/>'
            f'<ellipse cx="{cx-rx*0.35}" cy="{cy-ry*0.45}" rx="{rx*0.28}" ry="{ry*0.18}" fill="#fff" opacity=".35"/>'
            + crease + eye)

def head(cx, cy, droop=0, sad=False):
    hair = ''.join(f'<circle cx="{cx+dx}" cy="{cy-24+dy}" r="8" fill="#2b1a10"/>' for dx, dy in ((-18,6),(-9,-2),(0,-4),(9,-2),(18,6)))
    beard = f'<path d="M{cx-22},{cy+2} Q{cx-20},{cy+34} {cx},{cy+38} Q{cx+20},{cy+34} {cx+22},{cy+2} Q{cx+12},{cy+16} {cx},{cy+16} Q{cx-12},{cy+16} {cx-22},{cy+2} Z" fill="#2b1a10"/>'
    beard += ''.join(f'<circle cx="{cx+dx}" cy="{cy+dy}" r="5" fill="#2b1a10"/>' for dx, dy in ((-16,22),(-7,31),(7,31),(16,22)))
    brow_y = cy - 6
    eyes = (f'<path d="M{cx-13},{cy-1} q5,3 9,0" stroke="#1b0f08" stroke-width="2.4" fill="none"/><path d="M{cx+4},{cy-1} q5,3 9,0" stroke="#1b0f08" stroke-width="2.4" fill="none"/>' if sad else
            f'<ellipse cx="{cx-8}" cy="{cy-1}" rx="3" ry="2.4" fill="#1b0f08"/><ellipse cx="{cx+8}" cy="{cy-1}" rx="3" ry="2.4" fill="#1b0f08"/>')
    brows = f'<path d="M{cx-15},{brow_y-1} l11,{4 if not sad else -2}" stroke="#2b1a10" stroke-width="3.4" stroke-linecap="round"/><path d="M{cx+15},{brow_y-1} l-11,{4 if not sad else -2}" stroke="#2b1a10" stroke-width="3.4" stroke-linecap="round"/>'
    face = (f'<ellipse cx="{cx-24}" cy="{cy}" rx="5" ry="8" fill="#b7784d"/><ellipse cx="{cx+24}" cy="{cy}" rx="5" ry="8" fill="#b7784d"/>'
            f'<ellipse cx="{cx}" cy="{cy}" rx="24" ry="28" fill="url(#skin)" stroke="#6b3e22" stroke-width="2"/>'
            f'<path d="M{cx-3},{cy+1} q3,9 6,0" fill="none" stroke="#8a5233" stroke-width="2"/>')
    return f'<g transform="rotate({droop} {cx} {cy+30})">{face}{hair}{beard}{brows}{eyes}</g>'

def torso(cx, top, belt):
    t = top
    return (f'<path d="M{cx-70},{t+8} Q{cx},{t-12} {cx+70},{t+8} L{cx+82},{t+40} Q{cx+66},{t+100} {cx+42},{belt} L{cx-42},{belt} Q{cx-66},{t+100} {cx-82},{t+40} Z" fill="url(#skin)" stroke="#6b3e22" stroke-width="2.5"/>'
            f'<path d="M{cx-58},{t+30} Q{cx-30},{t+58} {cx-3},{t+40}" fill="none" stroke="#8a5233" stroke-width="2.4"/>'
            f'<path d="M{cx+58},{t+30} Q{cx+30},{t+58} {cx+3},{t+40}" fill="none" stroke="#8a5233" stroke-width="2.4"/>'
            f'<line x1="{cx}" y1="{t+48}" x2="{cx}" y2="{belt-6}" stroke="#8a5233" stroke-width="2"/>'
            + ''.join(f'<path d="M{cx-22},{t+70+i*20} q22,6 44,0" fill="none" stroke="#8a5233" stroke-width="1.8"/>' for i in range(3)))

def hips(cx, belt, legs_to, spread=0):
    s = (f'<g>{limb(cx-22, belt+50, cx-26-spread, legs_to, 34)}{limb(cx+22, belt+50, cx+26+spread, legs_to, 34)}'
         f'<ellipse cx="{cx-30-spread}" cy="{legs_to+8}" rx="20" ry="9" fill="#5c3720"/><ellipse cx="{cx+30+spread}" cy="{legs_to+8}" rx="20" ry="9" fill="#5c3720"/></g>')
    s += (f'<path d="M{cx-48},{belt-4} L{cx+48},{belt-4} L{cx+56},{belt+60} Q{cx+30},{belt+50} {cx+10},{belt+70} L{cx},{belt+56} L{cx-10},{belt+70} Q{cx-30},{belt+50} {cx-56},{belt+60} Z" fill="url(#hide)" stroke="#4e3315" stroke-width="2"/>'
          f'<rect x="{cx-50}" y="{belt-8}" width="100" height="13" rx="4" fill="#3d2614"/><rect x="{cx-9}" y="{belt-10}" width="18" height="17" rx="3" fill="#d6a842" stroke="#7a5a14"/>')
    return s

def svg(w, h, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w*2}" height="{h*2}"><defs>{SKIN}</defs>{body}</svg>'

def strongman_walk():
    cx = 150
    b = hips(cx, 232, 372, 4)
    b += torso(cx, 118, 236)
    b += f'<rect x="{cx-17}" y="92" width="34" height="30" fill="url(#skin)"/>'
    b += limb(82, 130, 40, 194, 34) + limb(40, 194, 112, 236, 28) + f'<circle cx="114" cy="236" r="13" fill="url(#skin)" stroke="#6b3e22" stroke-width="2"/>'
    b += limb(218, 130, 260, 194, 34) + limb(260, 194, 188, 236, 28) + f'<circle cx="186" cy="236" r="13" fill="url(#skin)" stroke="#6b3e22" stroke-width="2"/>'
    b += f'<ellipse cx="80" cy="128" rx="24" ry="20" fill="url(#skin)"/><ellipse cx="220" cy="128" rx="24" ry="20" fill="url(#skin)"/>'
    b += orb(32, 196) + orb(268, 196)
    b += head(cx, 72)
    return svg(300, 400, b)

def strongman_lift():
    cx, dy = 150, 40
    b = hips(cx, 232 + dy, 380, 10)
    b += torso(cx, 118 + dy, 236 + dy)
    b += f'<rect x="{cx-17}" y="{92+dy}" width="34" height="30" fill="url(#skin)"/>'
    b += limb(84, 168, 38, 132, 34) + limb(38, 132, 138, 46, 28)
    b += limb(216, 168, 262, 132, 34) + limb(262, 132, 162, 46, 28)
    b += f'<circle cx="140" cy="44" r="14" fill="url(#skin)" stroke="#6b3e22" stroke-width="2"/><circle cx="160" cy="44" r="14" fill="url(#skin)" stroke="#6b3e22" stroke-width="2"/>'
    b += f'<ellipse cx="80" cy="168" rx="24" ry="20" fill="url(#skin)"/><ellipse cx="220" cy="168" rx="24" ry="20" fill="url(#skin)"/>'
    b += orb(34, 132) + orb(266, 132)
    b += head(cx, 112)
    return svg(300, 420, b)

def strongman_beaten():
    cx = 170
    b = ''
    b += limb(140, 228, 96, 196, 34) + limb(96, 196, 80, 282, 30) + limb(200, 228, 244, 196, 34) + limb(244, 196, 260, 282, 30)
    b += '<ellipse cx="76" cy="288" rx="22" ry="9" fill="#5c3720"/><ellipse cx="264" cy="288" rx="22" ry="9" fill="#5c3720"/>'
    b += f'<path d="M{cx-62},96 Q{cx},84 {cx+62},96 L{cx+70},128 Q{cx+58},190 {cx+40},222 L{cx-40},222 Q{cx-58},190 {cx-70},128 Z" fill="url(#skin)" stroke="#6b3e22" stroke-width="2.5"/>'
    b += f'<path d="M{cx-52},228 L{cx+52},228 L{cx+58},252 L{cx-58},252 Z" fill="url(#hide)" stroke="#4e3315" stroke-width="2"/><rect x="{cx-52}" y="218" width="104" height="13" rx="4" fill="#3d2614"/>'
    b += limb(112, 104, 92, 168, 32) + limb(92, 168, 150, 196, 26) + limb(228, 104, 248, 168, 32) + limb(248, 168, 190, 196, 26)
    b += orb(86, 172, closed=True) + orb(254, 172, closed=True)
    b += head(cx, 70, droop=18, sad=True)
    return svg(340, 300, b)

MARBLE = '''<linearGradient id="marble" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eeebe4"/><stop offset=".5" stop-color="#c9c4b9"/><stop offset="1" stop-color="#8e887c"/></linearGradient>
<linearGradient id="horn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9b9384"/><stop offset="1" stop-color="#5e574c"/></linearGradient>
<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'''

def ssvg(w, h, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w*2}" height="{h*2}"><defs>{MARBLE}</defs>{body}</svg>'

def slimb(x1, y1, x2, y2, w):
    return (f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="#6f695e" stroke-width="{w+4}" stroke-linecap="round"/>'
            f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="url(#marble)" stroke-width="{w}" stroke-linecap="round"/>')

def horns(cx, cy, broken=False):
    if broken:
        return (f'<path d="M{cx-16},{cy-18} q-10,-12 -20,-8" stroke="url(#horn)" stroke-width="13" stroke-linecap="square" fill="none"/>'
                f'<path d="M{cx+16},{cy-18} q10,-12 20,-8" stroke="url(#horn)" stroke-width="13" stroke-linecap="square" fill="none"/>')
    out = ''
    for sgn in (-1, 1):
        x0 = cx + sgn * 16
        d = f'M{x0},{cy-18} C{cx+sgn*40},{cy-52} {cx+sgn*78},{cy-40} {cx+sgn*72},{cy-6} C{cx+sgn*68},{cy+18} {cx+sgn*38},{cy+12} {cx+sgn*42},{cy-6}'
        out += f'<path d="{d}" stroke="#4d473e" stroke-width="18" stroke-linecap="round" fill="none"/><path d="{d}" stroke="url(#horn)" stroke-width="14" stroke-linecap="round" fill="none"/>'
        for i in range(5):
            t = 0.15 + i * 0.15
            out += f'<circle cx="{cx+sgn*(30+i*9)}" cy="{cy-36+i*5}" r="1.6" fill="#4d473e" opacity=".6"/>'
    return out

def shead(cx, cy, glow=True):
    eye = '#ffb347' if glow else '#6f695e'
    f = 'filter="url(#glow)"' if glow else ''
    return (horns(cx, cy) +
            f'<ellipse cx="{cx}" cy="{cy}" rx="24" ry="28" fill="url(#marble)" stroke="#6f695e" stroke-width="2"/>'
            f'<path d="M{cx-14},{cy-3} q6,-5 11,0 q-6,4 -11,0 Z" fill="{eye}" {f}/><path d="M{cx+3},{cy-3} q6,-5 11,0 q-6,4 -11,0 Z" fill="{eye}" {f}/>'
            f'<path d="M{cx-2},{cy+2} l-3,10 h7" fill="none" stroke="#8e887c" stroke-width="1.8"/><path d="M{cx-8},{cy+18} q8,4 16,0" fill="none" stroke="#6f695e" stroke-width="2"/>'
            + (f'<path d="M{cx+10},{cy-22} l-6,10 l5,6 l-7,9" fill="none" stroke="#ff9a3c" stroke-width="1.6" {f}/>' if glow else ''))

def cracks(points_list):
    return ''.join(f'<polyline points="{p}" fill="none" stroke="#ff9a3c" stroke-width="2" stroke-linejoin="round" filter="url(#glow)"/>' for p in points_list)

def statue_body(cx, step, arms):
    b = slimb(cx - 18, 280, cx - 22 - step, 382, 30) + slimb(cx + 18, 280, cx + 22 + step, 382, 30)
    b += f'<rect x="{cx-44-step}" y="374" width="44" height="16" rx="5" fill="url(#marble)" stroke="#6f695e"/><rect x="{cx+step}" y="374" width="44" height="16" rx="5" fill="url(#marble)" stroke="#6f695e"/>'
    b += f'<path d="M{cx-50},138 Q{cx},126 {cx+50},138 L{cx+58},200 L{cx+62},300 Q{cx},314 {cx-62},300 L{cx-58},200 Z" fill="url(#marble)" stroke="#6f695e" stroke-width="2.2"/>'
    b += ''.join(f'<path d="M{cx-50+i*22},{160+i*6} Q{cx-30+i*22},{230} {cx-44+i*24},{300}" fill="none" stroke="#8e887c" stroke-width="1.6" opacity=".8"/>' for i in range(5))
    b += f'<path d="M{cx-50},140 L{cx+56},250 L{cx+60},276 L{cx-40},150 Z" fill="#dcd8cf" stroke="#8e887c" stroke-width="1.4" opacity=".9"/>'
    b += f'<path d="M{cx-36},180 q18,20 -6,48 M{cx+20},160 q14,30 30,36" fill="none" stroke="#9e988c" stroke-width="1" opacity=".7"/>'
    b += arms
    b += f'<rect x="{cx-13}" y="110" width="26" height="26" fill="url(#marble)"/>'
    b += shead(cx, 88)
    b += cracks([f'{cx-30},150 {cx-20},172 {cx-28},190 {cx-14},214', f'{cx+26},196 {cx+16},222 {cx+28},240', f'{cx-8},262 {cx+4},278 {cx-4},296'])
    return b

def statue_walk():
    cx = 120
    arms = slimb(cx - 50, 146, cx - 70, 214, 24) + slimb(cx - 70, 214, cx - 58, 272, 20) + slimb(cx + 50, 146, cx + 72, 206, 24) + slimb(cx + 72, 206, cx + 86, 262, 20)
    arms += f'<circle cx="{cx-58}" cy="276" r="11" fill="url(#marble)" stroke="#6f695e"/><circle cx="{cx+86}" cy="266" r="11" fill="url(#marble)" stroke="#6f695e"/>'
    return ssvg(260, 400, statue_body(cx, 10, arms))

def statue_grab():
    cx = 110
    arms = slimb(cx - 50, 146, cx + 20, 168, 24) + slimb(cx + 20, 168, cx + 128, 176, 20) + slimb(cx + 50, 146, cx + 92, 186, 24) + slimb(cx + 92, 186, cx + 128, 204, 20)
    arms += f'<path d="M{cx+130},166 q14,-4 18,10 q-4,10 -18,8 Z" fill="url(#marble)" stroke="#6f695e"/><path d="M{cx+130},196 q14,2 16,14 q-8,8 -18,0 Z" fill="url(#marble)" stroke="#6f695e"/>'
    return ssvg(260, 400, statue_body(cx, 4, arms))

def statue_rubble():
    import random
    rnd = random.Random(7)
    b = '<ellipse cx="150" cy="226" rx="140" ry="14" fill="#5a554b" opacity=".35"/>'
    for i in range(26):
        x = 30 + rnd.random() * 240
        y = 150 + rnd.random() * 70 - abs(x - 150) * 0.25 + 30
        w = 22 + rnd.random() * 36
        h = 14 + rnd.random() * 22
        a = rnd.random() * 50 - 25
        pts = ' '.join(f'{x+math.cos(math.radians(a+k*72+rnd.random()*20))*w/2:.1f},{y+math.sin(math.radians(a+k*72+rnd.random()*20))*h/2:.1f}' for k in range(5))
        b += f'<polygon points="{pts}" fill="url(#marble)" stroke="#6f695e" stroke-width="1.6"/>'
    b += f'<g transform="rotate(-24 150 130)">{horns(150,130,broken=True)}<ellipse cx="150" cy="130" rx="24" ry="28" fill="url(#marble)" stroke="#6f695e" stroke-width="2"/>'
    b += '<path d="M136,127 q6,-4 11,0" stroke="#6f695e" stroke-width="2" fill="none"/><path d="M153,127 q6,-4 11,0" stroke="#6f695e" stroke-width="2" fill="none"/><path d="M142,148 q8,-3 16,0" fill="none" stroke="#6f695e" stroke-width="2"/></g>'
    b += '<path d="M64,120 q-12,-14 -24,-10" stroke="url(#horn)" stroke-width="12" fill="none"/><path d="M236,150 q14,-10 22,-2" stroke="url(#horn)" stroke-width="12" fill="none"/>'
    return ssvg(300, 240, b)

files = {
  'strongman-walk.svg': strongman_walk(), 'strongman-lift.svg': strongman_lift(), 'strongman-beaten.svg': strongman_beaten(),
  'statue-walk.svg': statue_walk(), 'statue-grab.svg': statue_grab(), 'statue-rubble.svg': statue_rubble(),
}
for n, s in files.items():
    open(f'{OUT}/{n}', 'w').write(s)
print('ok', list(files))
