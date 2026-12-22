import json
import unittest
from datetime import datetime, timedelta
from reef.tank import JST, SITE, aquarium_date, grow, readme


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
            self.assertIn(f"{SITE}reef.gif?day={date}&v={s['day']})]({SITE})", readme(s))
            before = json.dumps(s)
            self.assertEqual(json.dumps(grow(s, date)), before)
        self.assertEqual(len(s["seen"]), 7)
        self.assertGreater(s["plants"], 5)
