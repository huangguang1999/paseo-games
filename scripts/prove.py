"""
Proves that what is laid out fits, for every number of agents and places and every width. `npm run prove` runs it.

Each formula of the code stands here once more. With numbers it must agree with the answers of the code itself
(`prove.ts`); with symbols Z3 looks for a case that breaks a claim, and that there is none is the proof.
Lengths on the page count as exact here, while the code rounds them as any program does.
"""
import json, sys
from z3 import *

CODE = json.load(sys.stdin)
PLOT, HALL, BED, CELL, STRIP = (CODE[name] for name in ("PLOT", "HALL", "BED", "CELL", "STRIP"))
WIDE, SHELVES, GAP = CELL * 2, 4, 8

def either(test, yes, no): return If(test, yes, no) if is_expr(test) else (yes if test else no)
def most(a, b): return either(a > b, a, b)
def least(a, b): return either(a < b, a, b)
def whole(a, b): return a / b if is_expr(a) or is_expr(b) else a // b
def parts(a, b): return whole(a + b - 1, b)

def plot_width(span): return span * (PLOT["width"] + PLOT["gap"]) - PLOT["gap"]
def plot_height(rows): return PLOT["head"] + rows * PLOT["row"] + PLOT["foot"]
def plot_span(agents, per): return least(per, either(agents > 16, 3, either(agents > 8, 2, 1)))
def plot_columns(span): return whole(plot_width(span) - 4, PLOT["cell"])
def plot_rows(agents, span): return most(1, parts(agents, plot_columns(span)))
def pitch_of(agents, room): return either(agents * WIDE <= room, WIDE, CELL)
def strip_count(agents):
    room = whole(BED["width"], pitch_of(agents, BED["width"]))
    return either(agents > room, room - 1, agents)
def cabinet_width(columns): return columns * HALL["cell"] + HALL["side"] * 2
def edge_of(width): return either(width < 240, 4, 10)
def cabinet_columns(width, places): return least(most(3, whole(width - edge_of(width) * 2 - HALL["side"] * 2, HALL["cell"])), most(3, places))

def strip(agents):
    pitch = pitch_of(agents, BED["width"])
    return [[BED["x"] + at * pitch, pitch] for at in range(strip_count(agents))]
def lines(per, crews):
    found = []
    for agents in crews:
        span = plot_span(agents, per)
        if not found or found[-1][2] < span: found.append([[], 1, per])
        line = found[-1]
        line[0].append(span)
        line[1], line[2] = max(line[1], plot_rows(agents, span)), line[2] - span
    return found
def floors(width, projects):
    found, x = [], width
    for places in projects:
        columns = cabinet_columns(width, places)
        for start in range(0, places, columns * SHELVES):
            here = min(places - start, columns * SHELVES)
            if x + cabinet_width(columns) > width - edge_of(width):
                found.append([0, []])
                x = edge_of(width)
            found[-1][1].append([x, columns, parts(here, columns), here])
            found[-1][0] = max(found[-1][0], parts(here, columns))
            x += cabinet_width(columns) + GAP
    return found

def agree(name, formula):
    for *given, answer in CODE[name]:
        assert formula(*given) == answer, f"{name}{given}: the code says {answer}, the formula {formula(*given)}"
for size, *answers in CODE["sizes"]: assert [plot_width(size), plot_height(size), cabinet_width(size)] == answers, size
for agents, per, *answers in CODE["plots"]: assert [plot_span(agents, per), plot_rows(agents, plot_span(agents, per))] == answers, (agents, per)
agree("pitches", pitch_of)
agree("strips", strip)
agree("lines", lines)
agree("floors", floors)

broken = 0
def prove(claim, given, holds):
    global broken
    solver = Solver()
    solver.set("timeout", 60_000)
    solver.add(*given)
    assert solver.check() == sat, f"nothing is like this: {claim}"
    solver.add(Not(holds))
    found = solver.check()
    broken += found != unsat
    print("proved " if found == unsat else "BROKEN " if found == sat else "unknown", claim, solver.model() if found == sat else "")

agents, per, at, free, taken, rows = Ints("agents per at free taken rows")
crew = [agents >= 0, per >= 1]
span = plot_span(agents, per)
own = plot_rows(agents, span)
prove("a plot has a square for every agent, and no row too many", crew, And(own * plot_columns(span) >= agents, Implies(agents > 0, (own - 1) * plot_columns(span) < agents)))
prove("a plot fits in a row of the map", crew, And(1 <= span, span <= per))
prove("what is taken of a row and what is free stay the whole row", crew + [free >= span, taken >= 0, taken + free == per], And(free - span >= 0, (taken + span) + (free - span) == per))
pitch = pitch_of(agents, plot_width(span) - 4)
columns = whole(plot_width(span) - 4, pitch)
used = most(1, parts(agents, columns))
left = whole(plot_width(span) - either(used > 1, columns, either(agents == 1, 1, least(agents, columns))) * either(agents == 1, CELL, pitch), 2)
prove("a plant stands within its plot from side to side", crew + [at >= 0, at < columns, at < agents], And(left + at * pitch >= 0, left + at * pitch + CELL <= plot_width(span)))
top = PLOT["head"] + whole((rows - used) * PLOT["row"], 2)
prove("and from head to foot, also beside higher plots", crew + [rows >= own, at >= 0, at < used], And(top + at * PLOT["row"] >= PLOT["head"], top + (at + 1) * PLOT["row"] + 1 <= plot_height(rows)))

pitch = pitch_of(agents, BED["width"])
shown = strip_count(agents)
prove("a plant of the strip stands in the bed, before the number of those left out", crew + [at >= 0, at < shown],
      BED["x"] + (at + 1) * pitch <= BED["x"] + BED["width"] - either(shown < agents, pitch, 0))

width, places, x, start = Ints("width places x start")
hall = [width >= 82, places >= 1, x >= edge_of(width)]
columns = cabinet_columns(width, places)
stands = either(x + cabinet_width(columns) > width - edge_of(width), edge_of(width), x)
here = least(places - start, columns * SHELVES)
prove("a cabinet stands between the walls", hall, And(stands >= edge_of(width), stands + cabinet_width(columns) <= width - edge_of(width)))
prove("a cabinet has a cell for each of its places", hall + [start >= 0, start < places], And(here >= 1, parts(here, columns) <= SHELVES, parts(here, columns) * columns >= here))

room, ratio, scale, asked, covered = Reals("room ratio scale asked covered")
dots, row = Ints("dots row")
fits = room / plot_width(2) * ratio
scaled = [ratio > 0, room * ratio >= plot_width(2),
          If(room >= plot_width(2) * 3, scale == 3, And(dots <= fits, fits < dots + 1, scale * ratio == If(dots > 1, ToReal(dots), 1)))]
prove("the map is no wider than its page", scaled + [per == most(2, ToInt((room / scale + PLOT["gap"]) / (PLOT["width"] + PLOT["gap"])))], ToReal(plot_width(per)) * scale <= room)
prove("a strip that makes way for the buttons stays in its row", [IsInt(asked), asked >= 0, covered > 0, row >= STRIP + asked + covered], ToInt(covered + 0.5) + STRIP + asked <= row)

wide, high, y, tall, down, dot = Ints("wide high y tall down dot")
prove("a rectangle writes in its own rows and columns alone", [wide >= 0, high >= 0, down >= most(0, y), down < least(high, y + tall), dot >= most(0, x), dot < least(wide, x + width)],
      And(down * wide + dot >= 0, down * wide + dot < (down + 1) * wide, down < high, x <= dot, dot < x + width))

state, product = BitVecs("state product", 32)
prove("a roll never gets stuck: neither shift makes 0 of anything else", [state != 0], And(state ^ LShR(state, 15) != 0, state ^ LShR(state, 7) != 0))
prove("nor does laying the state over its sum", [], (state ^ (state + product) == 0) == (product == 0))
sys.exit(broken > 0)
