import json
import unittest
from datetime import datetime, timedelta
from reef.tank import JST, SITE, SPECIES, CATALOG, aquarium_date, grow, readme


class ReefTests(unittest.TestCase):
    def test_reset(self):
        start = datetime(2026, 12, 23, 5, tzinfo=JST)
        self.assertEqual(aquarium_date(start - timedelta(seconds=1)), "2026-12-22")
        self.assertEqual(aquarium_date(start), "2026-12-23")

    def test_extra_day_keeps_next_morning(self):
        state = grow(None, "2026-12-22")
        grow(state, "2026-12-22", fast_forward=True)
        self.assertEqual(state["day"], 2)
        self.assertEqual(grow(state, "2026-12-22")["day"], 2)
        self.assertEqual(grow(state, "2026-12-23")["day"], 3)

    def test_daily_state_and_preview(self):
        s = None
        start = datetime(2026, 12, 22, 5, tzinfo=JST)
        for i in range(1000):
            date = aquarium_date(start + timedelta(days=i))
            s = grow(s, date)
            self.assertEqual(s["day"], i + 1)
            self.assertTrue(5 <= len(s["fish"]) <= 12)
            self.assertEqual(s["history"][0][0], date)
            self.assertIn(f"{SITE}reef.gif?day={date}&v={s['day']}&edition=2)]({SITE})", readme(s))
            before = json.dumps(s)
            self.assertEqual(json.dumps(grow(s, date)), before)
            self.assertEqual(len(s["looks"]), len(s["fish"]))
            self.assertEqual(len(set(zip(s["fish"], s["looks"]))), len(s["fish"]))
            self.assertTrue(all(0 <= n < 24 for n in s["looks"]))
        self.assertEqual(len(s["seen"]), len(SPECIES))
        self.assertGreater(s["plants"], 5)


    def test_stable_colors(self):
        self.assertEqual(len(CATALOG), 20)
        for item in CATALOG:
            self.assertEqual(len(set(item["colors"])), 6)
            for palette in item["colors"]:
                self.assertRegex(palette, r'^(?:[A-F0-9]{6}:){2}[A-F0-9]{6}$')
        s = grow(None, "2026-12-22")
        del s["looks"]
        grow(s, "2026-12-22")
        for _ in range(90):
            before = list(zip(s["fish"], s["looks"]))
            grow(s, "2026-12-22", fast_forward=True)
            after = list(zip(s["fish"], s["looks"]))
            keep = before[1:] if "最古参" in s["history"][0][1] else before
            self.assertEqual(keep, after[:len(keep)])
