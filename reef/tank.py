"""Morning Reef — run from repository root with Python 3.10+."""
import json
import random
from datetime import datetime, timezone, timedelta
from pathlib import Path

ROOT = Path("reef")
SPECIES = ["クマノミ", "ブルータン", "キイロハギ", "ハナダイ", "ミントグッピー", "シロガネウオ", "チョウチンアンコウ"]


def grow(old, date, *, fast_forward=False):
    # Use the real JST date for the daily lock and a separate clock for events.
    if old and (old["date"] > date or (old["date"] == date and not fast_forward)):
        return old
    extra = (old or {}).get("extra_days", 0) + int(fast_forward)
    event_date = datetime.fromisoformat(date) + timedelta(days=extra)
    rng = random.Random(event_date.date().isoformat())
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
    if fast_forward:
        s["extra_days"] = extra
        event = "【早送り】" + event
    s["seen"] = sorted(set(s["seen"] + s["fish"]))
    s["day"] += 1
    s["date"] = date
    s["history"] = [[date, event]] + s["history"][:6]
    return s


SITE = 'https://mantoku333.github.io/morning-reef/'
REPO = 'https://github.com/mantoku333/morning-reef'
JST = timezone(timedelta(hours=9))


def aquarium_date(now):
    # An early manual redeploy should not advance the tank before its 05:00 reset.
    return (now.astimezone(JST) - timedelta(hours=5)).date().isoformat()


def readme(s):
    book = "　·　".join(name if i in s["seen"] else "？？？" for i, name in enumerate(SPECIES))
    log = "\n".join(f"- {date}　{event}" for date, event in s["history"])
    return f"""# Morning Reef　🐠

[![朝のサンゴ礁を泳ぐ魚たち。クリックで3D水槽を開く]({SITE}reef.gif?day={s['date']}&v={s['day']})]({SITE})

**[3D水槽を開く ↗]({SITE})**　ドラッグで視点を変え、好きな場所をクリックして餌をまいてみてください。

**DAY {s['day']:03}**　｜　魚 {len(s['fish'])} 匹　｜　水草 累計 {s['plants']} 株　｜　発見 {len(s['seen'])} / {len(SPECIES)} 種

### 観察日記

{log}

### 魚の図鑑

{book}

毎朝5時（日本時間）に水槽の成長とGIFの更新を開始します。同じ種類が2匹そろうと、卵がかえることがあります。
魚が12匹を超えると、いちばん長く暮らした魚が沖へ旅立ちます。図鑑の記録は残ります。

[成長の記録]({REPO}/commits/main/reef/state.json) · [更新状況]({REPO}/actions/workflows/reef.yml)
"""


def main():
    path = ROOT / "state.json"
    old = json.loads(path.read_text(encoding="utf8")) if path.exists() else None
    today = aquarium_date(datetime.now(JST))
    advance = not old or old["date"] < today
    s = grow(old, today)
    Path("README.md").write_text(readme(s), encoding="utf8", newline="\n")
    if advance:
        path.write_text(json.dumps(s, ensure_ascii=False, indent=2) + "\n", encoding="utf8", newline="\n")
        print(f"🐠 Day {s['day']:03} | {s['history'][0][1]}")
    else:
        print(f"Refresh the 3D aquarium for Day {s['day']:03}")


if __name__ == "__main__":
    main()
