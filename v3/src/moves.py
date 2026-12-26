"""Moves of the workout guide that TalktoFit 3D Exercises does not have, written as key poses for its generator (motions/, MIT).
To build them, copy this file into motions/, import it, set e['set'] on each entry of lib.ALL, and call build.build((index in lib.ALL, 'male' or 'female')).
Directions are (out, up, forward); L is the right hand of the body. See motions/flow.py."""
from lib import *
import numpy as np
import build
from flow import Flow
from body import around
from sets.a_squat import UP_, SIDES_
from sets.d_hinge import dumb, HM, bridge, GM, flat_db, LAPD, ID, up_
from sets.i_raise import SW, band_between
from sets.k_rows import STAG, RM
from sets.m_core import matf
from sets.q_mobility import SLOW, HIPS as _H, GL, OB, LYB, LYW, QB, QW, rail
from gear import FRAME, STEEL, PAD, DARK, RUBBER, WOOD, BAND, STRAP, BLUE
FIRST = len(ALL)
WALL = 0xDDE2E6
STRETCH = [(0, 0), (.06, 0), (.36, 1), (.66, 1), (.94, 0), (1, 0)]

# An open hand flat on a wall in front (fingers up) or on something else: modes palmQ = {side: turn of a hand that lies on the floor}
_pose = Flow.pose
def pose(self, i, hips):
    out = _pose(self, i, hips); q = self.g.get('palmQ')
    if q:
        for sd, k in ((-1, 'L'), (1, 'R')):
            if k in q: at, _, el = out['hands'][k]; Q = q[k] @ around(k, V(-sd, 0, 0), self.b)(V(0, 0, 1)); out['hands'][k] = (at, (lambda Q: lambda a: Q)(Q), el)
    return out
Flow.pose = pose
ONWALL = pitch(-90)

dumb('Dumbbell Romanian Deadlift', HM)

# --- band
ex('Band Pull-Apart', 'rd ub.9 tp.5 sd.4', [dict(u=(.02, -.02, 1), el=(.8, -.6, 0)), dict(u=(1, -.03, .36), el=(.1, -1, -.6))], 3.2, REP, {**SW, 'eb': 7, 'tw': 172}, rig='grip', gear=band_between, camera=(.55, .2, 1))

# --- doorway
def frame(z, x=.42, sides=(-1, 1), w=.10):
    def f(g):
        S = g.S; [g.box([s * (x * S + w / 2), 1.05, z * S + .05], [w, 2.1, .10], WALL, .008) for s in sides]
        g.box([0, 2.14, z * S + .05], [2 * (x * S + w), .10, .10], WALL, .008)
    return f
DOOR = dict(root='high', arm='ik', hand='w', rig='palm', palmQ={k: ONWALL for k in 'LR'})
ex('Doorway Chest Opener', 'ch fd.8 bi.3', [dict(hip=(0, 0, -.10), drop=.006, lean=2), dict(hip=(0, 0, .11), drop=.030, lean=2, fzR=.36, fpL=24)], 3.6, REP,
   {'fw': .06, 'fo': 6, 'fz': -.08, 'h': (.475, 1.70, .02), 'el': (.25, -1, -.05)}, gear=frame(.045), camera=(.75, .2, 1), **DOOR)
ex('Doorway Chest Stretch', 'ch fd.7 bi.3', [dict(hip=(0, 0, -.06), drop=.006), dict(hip=(0, 0, .13), drop=.034, turn=-14, fzL=.34, fpR=24)], 6.0, STRETCH,
   {'fw': .06, 'fo': 6, 'fz': -.08, 'hR': (.475, 1.70, .02), 'elR': (.25, -1, -.05), 'uL': (.16, -1, .04), 'elL': (.3, 0, -1), 'ebL': 12, 'twL': 86}, gear=frame(.045), camera=(.75, .2, 1), **{**DOOR, 'arm': 'fk', 'armR': 'ik', 'palmQ': {'R': ONWALL}})

# --- standing, arms
ex('Cross-Body Shoulder Stretch', 'rd sd.6 ub.6', [dict(uR=(-.50, -.06, .86), shR=(0, 0, .02), hL=(-.12, .02, .36)), dict(uR=(-.74, .0, .67), shR=(-.02, 0, .04), hL=(-.12, .02, .33))], 6.0, STRETCH,
   {**SW, 'lean': 0, 'elR': (.6, -.5, .6), 'ebR': 8, 'twR': 120, 'thL': (1, .1, 0), 'elL': (.35, -1, .1)}, root='bal', rig='palm', af='c', arm='fk', armL='ik', camera=(-.35, .16, 1))
ex('Overhead Triceps Stretch', 'tr la.5', [dict(uR=(.10, 1, .02), hL=(-.36, .33, -.06)), dict(uR=(-.10, 1, -.12), hL=(-.30, .33, -.10))], 6.0, STRETCH,
   {**SW, 'lean': 0, 'nod': 10, 'elR': (.15, .1, 1), 'ebR': 146, 'twR': 90, 'thL': (0, 0, 1), 'elL': (1, .6, -.2)}, root='bal', rig='overhead', af='c', arm='fk', armL='ik', camera=(.5, .2, -1))

# --- on the floor
KNEEL = {**QB, 'ha': 16, 'kb': 94}
FOLD = dict(hf=58, kb=154, lean=90, bend=6, nod=2)
ex("Child's Pose", 'la lb.7 g.4', [dict(hf=20, kb=116, lean=86, bend=4, nod=-6), FOLD], 6.0, STRETCH, {**KNEEL, 'h': (.17, 0, .70), 'el': (1, .1, -.3), 'ap': 66}, **QW)
ex("Child's Pose Side Reach", 'la ob.7 lb.5', [FOLD, dict(FOLD, side=-13, hR=(.35, 0, .62), hL=(-.10, 0, .68)), FOLD, dict(FOLD, side=13, hL=(.35, 0, .62), hR=(-.10, 0, .68))], 9.0, [(0, 0), (.02, 0), (.14, 1), (.40, 1), (.52, 2), (.64, 3), (.90, 3), (1, 0)], {**KNEEL, 'h': (.17, 0, .70), 'el': (1, .1, -.3), 'ap': 66}, **{**QW, 'camera': (.7, .5, .8)})
ALL4 = dict(flR=1, hR=(.05, -.30, .02), lean=90, nod=-6); MID = dict(flR=0, hwR=(.12, .28, .40), hR=(-.04, -.24, .12), elR=(1, -.05, -.35), thR=(-.2, .5, 1), twist=-12, look=-6, lean=97, nod=0); THRU = dict(flR=0, hwR=(0, .2, .4), hR=(-.36, -.13, .05), elR=(1, .2, -.6), thR=(-.2, .4, 1), twist=-27, look=-17, lean=104, nod=2); UNDER = dict(flR=0, hwR=(.0, .16, .40), hR=(-.58, -.17, .02), twist=-44, look=-30, lean=113, nod=4)
OFF = dict(ALL4, hwR=(.185, .20, .44), lean=92, twist=-3)
ex('Thread the Needle', 'ub rd.8 la.6 ob.5', [ALL4, OFF, MID, THRU, UNDER, UNDER, THRU, MID, OFF], 5.4, [0, .11, .23, .34, .46, .58, .70, .81, .91], {**QB, 'hwR': (.185, 0, .47), 'thR': (0, .5, 1), 'elR': (.4, .6, -.6), 'hL': (.20, 0, .52), 'elL': (1, .2, -.3)}, flow=True, **{**QW, 'armR': 'mix', 'palm': True, 'camera': (.8, .28, .9)})
SIT = dict(root='fix', legL='follow', legR='follow', arm='ik', hand='w', soft=True, rig='palm', gear=matf(-.45, 1.15), camera=(1, .25, .55))
ex('Seated Hamstring Stretch', 'h ca.5 lb.4', [dict(lean=4, bend=4, h=(.12, .20, .52)), dict(lean=42, bend=10, nod=-14, h=(.12, .20, .80))], 6.0, STRETCH,
   {'hip': (0, .110, 0), 'ftR': (.10, -.025, .868), 'knR': (.05, 1, .1), 'apR': -8, 'ftL': (-.02, -.008, .42), 'knL': (1, .22, .2), 'apL': 25, 'th': (-.3, .3, 1), 'el': (1, -.3, 0)}, **SIT)
ex('Figure Four Glute Stretch', 'g ab.7', [dict(hfR=172, kbR=92, ftL=(-.13, .41, .02)), dict(hfR=202, kbR=116, ftL=(-.13, .38, -.20))], 6.0, STRETCH,
   {**LYB, 'hip': (0, 0, 0), 'haR': 2, 'apR': 0, 'knL': (1, .35, .1), 'apL': 0, 'hR': (.16, .27, .10), 'hL': (-.05, .27, .10), 'th': (0, 1, 0), 'el': (1, .2, -.3)}, **{**LYW, 'legL': 'follow', 'arm': 'ik', 'af': 'w', 'hand': 'hip', 'soft': True})

# --- standing, legs
ex('Hip Circles Standing', 'ab g.6 co.5 lb.4', [dict(hip=(.085 * np.cos(a), 0, .075 * np.sin(a)), lean=-8 * np.sin(a), pside=8 * np.cos(a)) for a in np.arange(8) * np.pi / 4], 3.0, None, {'fw': .105, 'fo': 10, 'drop': .012, **_H}, flow=True, root='high', rig='palm', af='c', camera=(.45, .2, 1))
ex('Standing Quad Stretch', 'q hf.6', [dict(hfL=6, kbL=128, hL=(.13, .85, -.22)), dict(hfL=-6, kbL=146, hL=(.12, .90, -.25))], 6.0, STRETCH,
   {**OB, 'haL': 0, 'apL': 40, 'hR': (.62, 1.06, .10), 'thR': (0, 0, 1), 'elR': (.6, 0, -1), 'thL': (0, 1, .4), 'elL': (.3, 0, -1), 'drop': .003}, root='high', arm='ik', hand='w', soft=True, rig='grip', gear=rail, camera=(-1, .18, -.35), **GL)
def wall(z): return lambda g: g.box([0, 1.05, z * g.S + .03], [1.3, 2.1, .06], WALL, .01)
ex('Calf Stretch', 'ca h.3', [dict(hip=(0, 0, .07), lean=8, drop=.050), dict(hip=(0, 0, .16), lean=13, drop=.075)], 6.0, STRETCH,
   {'fw': .06, 'fo': 2, 'fzR': .22, 'fzL': -.48, 'knR': (.1, 0, 1), 'knL': (.05, 0, 1), 'h': (.20, 1.36, .655), 'el': (.5, -1, -.2)}, root='high', arm='ik', hand='w', soft=True, rig='palm-flat', gear=wall(.70), palmQ={k: ONWALL for k in 'LR'}, camera=(1, .18, -.25))
ex('Lat Stretch', 'la ub.5 lb.3', [dict(hip=(0, 0, -.02), lean=16, drop=.015, hR=(-.0, 1.12, .52), hL=(.0, 1.02, .52)), dict(hip=(0, 0, -.42), lean=74, drop=.13, nod=8, hR=(-.0, 1.12, .52), hL=(.0, 1.02, .52))], 6.0, STRETCH,
   {'fw': .075, 'fo': 5, 'kn': (.1, 0, 1), 'th': (0, 1, 0), 'el': (.6, -.6, -.3)}, root='high', arm='ik', hand='w', soft=True, rig='grip', gear=lambda g: (g.beam([0, 0, .52 * g.S + .02], [0, 2.1, .52 * g.S + .02], .045, .05, WALL), 0), camera=(1, .2, .35))

# --- home page
MARCH = [dict(fw=.05, uL=(.14, -1, .1), uR=(.14, -1, .1)), dict(fwL=.05, fzL=.20, fyL=.36, fpL=16, knL=(.05, .8, 1), hip=(.03, 0, 0), uR=(.12, -.80, .60), ebR=70, uL=(.14, -.9, -.42), ebL=34)]
ex('March in Place', 'hf q.7 ca.4 co.4', [MARCH[0], MARCH[1], MARCH[0], mirror(MARCH[1])], 2.2, None, {'fo': 5, 'kn': (.08, 0, 1), 'drop': .004, 'el': (.3, 0, -1), 'eb': 24, 'tw': 90}, flow=True, root='high', lift=0, rig='palm', camera=(.9, .18, .9))
def chair(g):
    p = g.grip('R', 0); S = g.S; h = p[1] - .035; x, z = p[0], p[2] + .10
    g.box([x, h - .02, z], [.42, .04, .42], WOOD, .012); [g.beam([x + a * .18, 0, z + c * .18], [x + a * .18, h - .04, z + c * .18], .035, None, WOOD) for a in (-1, 1) for c in (-1, 1)]
    [g.beam([x + a * .18, h, z + .19], [x + a * .18, h + .42, z + .19], .035, None, WOOD) for a in (-1, 1)]; [g.box([x, h + y, z + .19], [.36, .07, .02], WOOD, .006) for y in (.22, .38)]
ex('One-Arm Dumbbell Row on a Chair', RM, [dict(hL=(.02, -.62, .02), twist=3), dict(hL=(.045, -.21, -.24), twist=-5)], 3.2, REP,
   {**STAG, 'fzR': .16, 'fzL': -.26, 'fpL': 14, 'drop': .10, 'lean': 68, 'hR': (-.02, -.53, .16), 'thR': (-1, 0, .1), 'elR': (.6, 0, -.6)}, prop='dumbbell', held='L', root='high', arm='ik', rig='grip', gear=chair, camera=(-1, .22, .7))
bridge('Dumbbell Glute Bridge', GM, LAPD, keys=[{**up_(0), 'h': (.200, .200, .065)}, {**up_(27), 'h': (.200, .170, .060)}], gear=lambda g: flat_db(g, .0), **ID)
MINE = [e['id'] for e in ALL[FIRST:]]
