"""Morning Reef — run from repository root with Python 3.10+."""
import json
import random
from datetime import datetime, timezone, timedelta
from pathlib import Path

ROOT = Path("reef")
SPECIES = ["クマノミ", "ブルータン", "キイロハギ", "ハナダイ", "ミントグッピー", "シロガネウオ", "チョウチンアンコウ"]
COLORS = ["ff813d", "409cff", "ffd74c", "ff6992", "42edd3", "ebfcff", "af86ff"]


def grow(old, date):
    if old and old["date"] >= date:
        return old
    rng = random.Random(date)
    if not old:
        s = dict(day=0, fish=[0, 1, 2, 0, 1], plants=5, seen=[], history=[])
        event = "朝のサンゴ礁に5匹の魚がやってきた"
    else:
        s = old
        fish = s["fish"]
        roll = rng.random()
        if roll < .01:
            fish.append(6)
            event = "深海からチョウチンアンコウが現れた！"
        elif roll < .07:
            fish.append(5)
            event = "突然変異で銀色に輝くシロガネウオが誕生！"
        elif roll < .40:
            s["plants"] += 1
            event = f"水草に新芽が出た（通算{s['plants']}株）"
        else:
            pairs = [i for i in range(5) if fish.count(i) >= 2]
            if pairs and roll < .70:
                baby = rng.choice(pairs)
                event = SPECIES[baby] + "の卵がかえった"
            else:
                baby = rng.randrange(5)
                event = SPECIES[baby] + "が仲間入り"
            fish.append(baby)
        if len(fish) > 12:
            event += "。最古参の" + SPECIES[fish.pop(0)] + "は沖へ"
    s["seen"] = sorted(set(s["seen"] + s["fish"]))
    s["day"] += 1
    s["date"] = date
    s["history"] = [[date, event]] + s["history"][:6]
    return s


def render(s):
    rng = random.Random(s["date"])
    out = ['''<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="440" viewBox="0 0 250 110">
<title>Morning Reef</title>
<defs>
<linearGradient id="sea" x2="0" y2="1"><stop stop-color="#35dad4"/><stop offset=".24" stop-color="#098fab"/><stop offset=".67" stop-color="#095280"/><stop offset="1" stop-color="#081a48"/></linearGradient>
<linearGradient id="light" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".24"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
</defs><rect width="250" height="110" fill="url(#sea)"/>
<g shape-rendering="crispEdges">''']
    add = out.append

    def box(x, y, w, h, c):
        add(f'<path fill="#{c}" d="M{x} {y}h{w}v{h}h-{w}Z"/>')

    for x, w in [(35, 8), (53, 28), (87, 4), (157, 17), (180, 6), (236, 36)]:
        add(f'<path fill="url(#light)" d="M{x} 0h{w}l-39 93h-{w*2}Z"/>')
    for _ in range(52):
        box(rng.randrange(250), rng.randrange(6), rng.randint(2, 14), 1, rng.choice(["77f7e6","46e5dc"]))
    for _ in range(60):
        box(rng.randrange(250), rng.randrange(8, 90), 0.5, 0.5, "81d8e5")
    for x in range(0, 250, 5):
        y = rng.randint(78, 93) - max(0, abs(x-125)-80)//3
        box(x, y, 5, 110-y, "103961")
    box(0, 95, 250, 15, "15305a")
    for x in range(0, 250, 5):
        y = rng.randrange(96, 99)
        box(x, y, 5, 110-y, "c49993")
        box(x, y, 5, 4, "ffdaab")
    for _ in range(85):
        box(rng.randrange(250), rng.randrange(99,110), rng.randrange(1,5), 1, rng.choice(["8d758a","ffcf9e"]))
    for x, y, w in [(0,72,24),(20,85,22),(205,88,28),(224,68,30),(66,94,19),(154,92,17)]:
        for dx, dy, width, c in [(0,6,w,"111e46"),(3,3,w-7,"253667"),(6,0,w-12,"395789"),(6,0,w-14,"5684a3")]:
            box(x+dx,y+dy,width,102-y-dy if dy else 3,c)
    for i in range(min(s["plants"], 30)):
        x = [9,42,195,236,83][i] if i<5 else 5+(i*47)%240
        for j in range(3):
            h = (i*7+j*5)%15 + 8
            for k in range(0,h,3):
                box(x+j*3+(k//6)%2,99-k,2,4,["168e91","22c49f","78e5ac"][j])
    for x, y in [(23,102),(177,104),(217,99),(55,106)]:
        for dx, h in [(-6,9),(-3,6),(0,15),(3,7),(6,11)]:
            box(x+dx,y-h,3,h-3 if dx else h,"db517b")
            box(x+dx,y-h,2,3,"ff9b81")
    for x in [35,95,165,209]:
        for j in range(3):
            y = rng.randint(15,90)
            add(f'<circle cx="{x+j*2}" cy="{y}" r="{1+j*.35}" fill="none" stroke="#abfaff" stroke-width=".4" opacity=".7"><animate attributeName="cy" values="95;0" dur="{8+j*2}s" begin="-{y}s" repeatCount="indefinite"/></circle>')
    slots = [(55,26),(172,42),(113,64),(206,19),(76,52),(114,15),(21,44),(141,32),(42,71),(192,66),(93,36),(144,77)]
    for i, kind in enumerate(s["fish"]):
        x, y = slots[i]
        direction = 1 if (i+s["day"])%2 else -1
        d = direction * rng.randint(5,11)
        speed = rng.randint(7,14)
        add(f'<g transform="translate({x} {y})"><g><animateTransform attributeName="transform" type="translate" values="0 0;{d} -2;0 0;{-d} 2;0 0" dur="{speed}s" repeatCount="indefinite"/><g transform="scale({direction} 1)">')
        color = COLORS[kind]
        stripe = ["fff6de","122457","fff49a","ffb893","097783","88e4ff","563d8c"][kind]
        box(-10,-3,2,7,color)
        box(-8,-2,2,5,color)
        box(-6,-1,2,3,color)
        box(-3,-4,6,9,stripe)
        box(-5,-2,11,5,color)
        box(-3,-3,8,7,color)
        if kind == 1:
            box(-10,-3,2,7,"ffdb45")
            box(-5,-2,7,2,stripe)
        else:
            box(-4,-2,2,5,stripe)
            box(1,-3,1,7,stripe)
        box(-1,1,2,2,stripe)
        box(3,-2,3,3,"fffdea")
        box(4,-1,2,2,"10183c")
        if kind == 6:
            box(1,-7,1,4,color)
            box(1,-7,5,1,color)
            box(5,-7,2,2,"faff82")
        add('</g></g></g>')
    return "".join(out) + "</g></svg>\n"


def main():
    today = datetime.now(timezone(timedelta(hours=9))).date().isoformat()
    path = ROOT / "state.json"
    old = json.loads(path.read_text(encoding="utf8")) if path.exists() else None
    if old and old["date"] >= today:
        return
    s = grow(old, today)
    svg = render(s)
    book = "　·　".join(name if i in s["seen"] else "？？？" for i,name in enumerate(SPECIES))
    log = "\n".join(f"- {date}　{event}" for date,event in s["history"])
    md = f"""# Morning Reef　🐠

![朝のサンゴ礁](reef/tank.svg)

**DAY {s['day']:03}**　｜　魚 {len(s['fish'])} 匹　｜　水草 累計 {s['plants']} 株　｜　発見 {len(s['seen'])} / {len(SPECIES)} 種

### 観察日記

{log}

### 魚の図鑑

{book}

毎朝5時（日本時間）に更新予定。同じ種類が2匹そろうと、卵がかえることがあります。
魚が12匹を超えると、いちばん長く暮らした魚が沖へ旅立ちます。図鑑の記録は残ります。

[水槽を開く](reef/tank.svg) · [更新履歴](https://github.com/mantoku333/morning-reef/commits/main/reef/state.json)
"""
    for target, data in [(ROOT/"tank.svg",svg), (Path("README.md"),md), (path,json.dumps(s,ensure_ascii=False,indent=2)+"\n")]:
        target.write_text(data, encoding="utf8", newline="\n")
    print(f"🐠 Day {s['day']:03} | {s['history'][0][1]}")


if __name__ == "__main__":
    main()
