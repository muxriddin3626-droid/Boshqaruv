#!/usr/bin/env python3
"""Trader skill calculations. Standard library only. Never places orders.

Run `trader.py <command> -h` for options. Every command prints JSON.
"""
import argparse
import csv
import json
import math
import os
import random
import re
import statistics as st
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone

BINANCE = ["https://api.binance.com", "https://data-api.binance.vision"]
WARMUP = 60
REGION = "Binance does not serve the region this code runs in (HTTP 451). Use a CSV export instead."


def die(msg):
    print(json.dumps({"error": msg}, ensure_ascii=False))
    sys.exit(1)


def out(obj):
    print(json.dumps(obj, ensure_ascii=False, indent=2, allow_nan=False))


def sig(x, n=6):
    return None if x is None else float(f"{x:.{n}g}")


# ---------- data ----------

def iso(ms):
    return datetime.fromtimestamp(ms / 1000, timezone.utc).strftime("%Y-%m-%d %H:%M")


def fetch_binance(symbol, interval, limit):
    """Return closed candles only: a forming candle can still erase its signal."""
    rows, end = [], None
    while len(rows) < limit + 1:
        q = {"symbol": symbol, "interval": interval, "limit": min(1000, limit + 1 - len(rows))}
        if end is not None:
            q["endTime"] = end
        page, err = None, []
        for base in BINANCE:
            try:
                url = f"{base}/api/v3/klines?{urllib.parse.urlencode(q)}"
                with urllib.request.urlopen(url, timeout=20) as r:
                    page = json.load(r)
                break
            except urllib.error.HTTPError as e:
                if e.code == 451:
                    raise RuntimeError(REGION)
                err.append(f"HTTP {e.code} from {base}: {e.read()[:200].decode('utf8', 'replace')}")
            except (urllib.error.URLError, OSError) as e:
                err.append(f"{base}: {e}")
        if page is None:
            raise RuntimeError(f"cannot fetch {symbol}: {'; '.join(err)}")
        if not page:
            break
        rows = page + rows
        end = page[0][0] - 1
        if len(page) < q["limit"]:
            break
    now = time.time() * 1000
    return [dict(t=iso(k[0]), o=float(k[1]), h=float(k[2]), l=float(k[3]),
                 c=float(k[4]), v=float(k[5])) for k in rows if k[6] < now][-limit:]


ALIASES = {
    "t": ("time", "date", "datetime", "timestamp", "t"),
    "o": ("open", "o"), "h": ("high", "h"), "l": ("low", "l"),
    "c": ("close", "c", "last", "price"),
    "v": ("volume", "v", "vol", "tickvol", "tick_volume"),
}


def load_csv(path):
    """Read OHLC(V) CSV: this tool's own, TradingView or MetaTrader exports."""
    with open(path, encoding="utf-8-sig", newline="") as f:
        text = f.read()
    if not text.strip():
        raise ValueError(f"{path}: empty file")
    first = text.splitlines()[0]
    delim = max("\t;,", key=first.count)
    rows = list(csv.reader(text.splitlines(), delimiter=delim))
    head = [re.sub(r"[<>\s]", "", x).lower() for x in rows[0]]
    col = {k: next((head.index(n) for n in names if n in head), None) for k, names in ALIASES.items()}
    missing = [n for n in "ohlc" if col[n] is None]
    if missing:
        raise ValueError(f"{path}: missing columns {missing}; header is {head}")
    split_time = "date" in head and "time" in head
    bars = []
    for n, r in enumerate(rows[1:], 2):
        if not any(x.strip() for x in r):
            continue
        try:
            b = {k: float(r[col[k]]) for k in "ohlc"}
            b["v"] = float(r[col["v"]] or 0) if col["v"] is not None else 0.0
            if split_time:
                b["t"] = f"{r[head.index('date')]} {r[head.index('time')]}"
            else:
                b["t"] = r[col["t"]] if col["t"] is not None else str(n)
        except (ValueError, IndexError):
            raise ValueError(f"{path}: line {n} is not a valid candle: {r}")
        if not (0 < b["l"] <= min(b["o"], b["c"]) and b["h"] >= max(b["o"], b["c"])):
            raise ValueError(f"{path}: line {n} has impossible OHLC values: {r}")
        bars.append(b)
    if len(bars) > 1:
        if bars[0]["t"].isdigit() and bars[-1]["t"].isdigit():
            newest_first = int(bars[0]["t"]) > int(bars[-1]["t"])
        else:
            newest_first = bars[0]["t"] > bars[-1]["t"]
        if newest_first:
            bars.reverse()
    for x in bars:  # unix seconds or milliseconds
        if x["t"].isdigit() and len(x["t"]) in (10, 13):
            x["t"] = iso(int(x["t"]) * (1000 if len(x["t"]) == 10 else 1))
    return bars


def get_bars(source, interval, limit, need=WARMUP + 2):
    if os.path.exists(source):
        bars = load_csv(source)[-limit:]
    elif source.lower().endswith(".csv"):
        raise ValueError(f"{source}: file not found")
    else:
        bars = fetch_binance(source.upper().replace("/", ""), interval, limit)
    if len(bars) < need:
        raise ValueError(f"{source}: {len(bars)} candles, at least {need} needed")
    return bars


# ---------- indicators ----------

def ema(x, n):
    a, e, r = 2 / (n + 1), x[0], []
    for v in x:
        e += a * (v - e)
        r.append(e)
    return r


def wilder(x, n):
    """Wilder average; None until n values exist."""
    r = [None] * len(x)
    if len(x) < n:
        return r
    e = sum(x[:n]) / n
    r[n - 1] = e
    for i in range(n, len(x)):
        e = (e * (n - 1) + x[i]) / n
        r[i] = e
    return r


def atr(b, n=14):
    tr = [b[0]["h"] - b[0]["l"]] + [
        max(q["h"], p["c"]) - min(q["l"], p["c"]) for p, q in zip(b, b[1:])]
    return wilder(tr, n)


def rsi(c, n=14):
    d = [q - p for p, q in zip(c, c[1:])]
    up, dn = wilder([max(x, 0) for x in d], n), wilder([max(-x, 0) for x in d], n)
    r = [None]
    for u, w in zip(up, dn):
        r.append(None if u is None else 50.0 if u + w == 0 else 100 * u / (u + w))
    return r


def indicators(b):
    c = [x["c"] for x in b]
    return dict(c=c, e20=ema(c, 20), e50=ema(c, 50), rsi=rsi(c), atr=atr(b))


def signal(name, b, k, i):
    """1 long, -1 short, 0 none; uses only candles up to and including i."""
    c, e20, e50, r = k["c"], k["e20"], k["e50"], k["rsi"]
    if i < WARMUP:
        return 0
    if name == "ema-cross":
        now, before = e20[i] - e50[i], e20[i - 1] - e50[i - 1]
        return 1 if now > 0 >= before else -1 if now < 0 <= before else 0
    if name == "breakout":
        w = b[i - 20:i]
        return 1 if c[i] > max(x["h"] for x in w) else -1 if c[i] < min(x["l"] for x in w) else 0
    if name == "pullback":
        if e20[i] > e50[i] and b[i]["l"] <= e20[i] < c[i] and c[i] > b[i]["o"]:
            return 1
        if e20[i] < e50[i] and b[i]["h"] >= e20[i] > c[i] and c[i] < b[i]["o"]:
            return -1
        return 0
    if name == "rsi-reversion":
        return 1 if r[i - 1] < 30 <= r[i] else -1 if r[i - 1] > 70 >= r[i] else 0
    raise ValueError(name)


SETUPS = ["ema-cross", "breakout", "pullback", "rsi-reversion"]


def trend(k, i=-1):
    c, a, b_ = k["c"][i], k["e20"][i], k["e50"][i]
    return "up" if c > b_ and a > b_ else "down" if c < b_ and a < b_ else "mixed"


def aggregate(b, n):
    b = b[len(b) % n:]
    return [dict(t=g[0]["t"], o=g[0]["o"], h=max(x["h"] for x in g), l=min(x["l"] for x in g),
                 c=g[-1]["c"], v=sum(x["v"] for x in g))
            for g in (b[i:i + n] for i in range(0, len(b), n))]


def find_levels(b, a, wing=3):
    """Swing highs/lows, merged when closer than half an ATR."""
    piv = []
    for i in range(wing, len(b) - wing):
        w = b[i - wing:i + wing + 1]
        if b[i]["h"] == max(x["h"] for x in w):
            piv.append(b[i]["h"])
        if b[i]["l"] == min(x["l"] for x in w):
            piv.append(b[i]["l"])
    groups = []
    for p in sorted(piv):
        if groups and p - groups[-1][0] <= a / 2:
            groups[-1].append(p)
        else:
            groups.append([p])
    return [dict(price=sum(g) / len(g), touches=len(g)) for g in groups]


# ---------- commands ----------

def cmd_fetch(a):
    b = get_bars(a.symbol, a.interval, a.limit, 1)
    with open(a.out, "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["time", "open", "high", "low", "close", "volume"])
        w.writerows([x["t"], x["o"], x["h"], x["l"], x["c"], x["v"]] for x in b)
    out(dict(file=a.out, candles=len(b), first=b[0]["t"], last=b[-1]["t"], close=b[-1]["c"]))


def cmd_screen(a):
    sources = list(a.sources)
    if a.top:
        try:
            with urllib.request.urlopen(BINANCE[0] + "/api/v3/ticker/24hr", timeout=30) as r:
                t = [x for x in json.load(r) if x["symbol"].endswith("USDT") and float(x["quoteVolume"]) > 0]
        except (urllib.error.URLError, OSError) as e:
            die(REGION if getattr(e, "code", 0) == 451 else f"cannot list markets: {e}")
        t.sort(key=lambda x: -float(x["quoteVolume"]))
        sources += [x["symbol"] for x in t[:a.top]]
    if not sources:
        die("give symbols or CSV files, or --top N")
    hits, quiet, failed = [], [], []
    for s in dict.fromkeys(sources):
        try:
            b = get_bars(s, a.interval, 300)
        except (ValueError, RuntimeError, OSError) as e:
            failed.append(dict(source=s, reason=str(e)))
            continue
        k, n = indicators(b), len(b) - 1
        found = []
        for name in SETUPS:
            for age in range(a.lookback):
                d = signal(name, b, k, n - age)
                if d:
                    found.append(dict(setup=name, side="long" if d > 0 else "short", candles_ago=age))
                    break
        base = st.mean(x["v"] for x in b[-21:-1])
        row = dict(source=s, last_candle=b[-1]["t"], close=b[-1]["c"], trend=trend(k),
                   rsi=round(k["rsi"][-1], 1), atr_pct=round(100 * k["atr"][-1] / b[-1]["c"], 2),
                   volume_ratio=round(b[-1]["v"] / base, 2) if base else None)
        (hits if found else quiet).append({**row, "setups": found} if found else row)
    hits.sort(key=lambda r: (min(x["candles_ago"] for x in r["setups"]), -len(r["setups"])))
    out(dict(scanned=len(hits) + len(quiet), hits=hits, no_setup=quiet, failed=failed))


def cmd_levels(a):
    b = get_bars(a.source, a.interval, a.limit)
    k = indicators(b)
    c, at = k["c"][-1], k["atr"][-1]
    lv = [dict(price=sig(x["price"]), touches=x["touches"], distance_atr=round((x["price"] - c) / at, 2))
          for x in find_levels(b, at)]
    big = aggregate(b, a.htf)
    out(dict(source=a.source, last_candle=b[-1]["t"], close=c, atr=sig(at), trend=trend(k),
             higher_timeframe_trend=trend(indicators(big)) if len(big) >= WARMUP else "not enough data",
             support=[x for x in lv if x["price"] < c][-4:][::-1],
             resistance=[x for x in lv if x["price"] >= c][:4]))


def cmd_entry(a):
    b = get_bars(a.source, a.interval, a.limit)
    k, d = indicators(b), 1 if a.side == "long" else -1
    n, c, at = len(b) - 1, k["c"][-1], k["atr"][-1]
    if at == 0:
        die("price does not move in this data")
    want = "up" if d > 0 else "down"
    big = aggregate(b, a.htf)
    htf = trend(indicators(big)) if len(big) >= WARMUP else None
    trig = [dict(setup=s, candles_ago=g) for s in SETUPS for g in range(3) if signal(s, b, k, n - g) == d]
    stretch = d * (c - k["e20"][-1]) / at
    ahead = [x["price"] for x in find_levels(b, at) if d * (x["price"] - c) > 0]
    room = min((abs(p - c) for p in ahead), default=None)
    risk = a.stop_atr * at
    checks = {
        "trend_agrees": trend(k) == want,
        "higher_timeframe_agrees": None if htf is None else htf == want,
        "fresh_trigger": bool(trig),
        "not_overextended": stretch <= 2,
        "room_to_next_level_1.5R": True if room is None else room >= 1.5 * risk,
    }
    against = trend(k) == ("down" if d > 0 else "up")
    known = [v for v in checks.values() if v is not None]
    if against:
        verdict = "AVOID"
    elif all(known):
        verdict = "READY"
    else:
        verdict = "WAIT"
    out(dict(source=a.source, side=a.side, last_candle=b[-1]["t"], close=c, verdict=verdict, checks=checks,
             triggers=trig, distance_from_ema20_atr=round(stretch, 2), rsi=round(k["rsi"][-1], 1),
             next_level=sig(min(ahead, key=lambda p: abs(p - c))) if ahead else None,
             plan=dict(entry=sig(c), stop=sig(c - d * risk), target=sig(c + d * a.rr * risk), rr=a.rr),
             pullback_zone=sorted([sig(k["e20"][-1]), sig(k["e20"][-1] + d * 0.5 * at)])))


def side_of(entry, stop, target=None):
    if min(entry, stop) <= 0 or entry == stop:
        die("entry and stop must be positive and different")
    d = 1 if stop < entry else -1
    if target is not None and (target <= 0 or d * (target - entry) <= 0):
        die("target must be on the opposite side of entry from the stop")
    return d


def cmd_simulate(a):
    b = get_bars(a.source, a.interval, a.limit, 100)
    entry = a.entry or b[-1]["c"]
    d = side_of(entry, a.stop, a.target)
    if a.paths < 100 or a.horizon < 1:
        die("use at least 100 paths and a horizon of 1")
    moves = [(math.log(q["h"] / p["c"]), math.log(q["l"] / p["c"]), math.log(q["c"] / p["c"]))
             for p, q in zip(b, b[1:])]
    cl = [m[2] for m in moves]
    # Neutral drift: do not assume that the past trend simply continues.
    shift = 0 if a.drift == "historical" else math.log(st.mean(math.exp(x) for x in cl))
    moves = [tuple(x - shift for x in m) for m in moves]
    rnd, block = random.Random(a.seed), 5
    risk, cost = abs(entry - a.stop), entry * 2 * a.fee / 100
    R, dd, bars_to, n_t, n_s = [], [], [], 0, 0
    for _ in range(a.paths):
        p, worst, res, step = entry, 0.0, None, 0
        while step < a.horizon and res is None:
            j = rnd.randrange(len(moves) - block + 1)
            for mh, ml, mc in moves[j:j + block]:
                if step >= a.horizon:
                    break
                step += 1
                hi, lo = p * math.exp(mh), p * math.exp(ml)
                bad, good = (lo, hi) if d > 0 else (hi, lo)
                worst = max(worst, d * (entry - bad))
                p *= math.exp(mc)
                # Both hit in one candle: count the stop, the order is unknown.
                if d * (bad - a.stop) <= 0:
                    res, n_s = a.stop, n_s + 1
                    break
                if d * (good - a.target) >= 0:
                    res, n_t = a.target, n_t + 1
                    break
        bars_to.append(step)
        R.append((d * ((p if res is None else res) - entry) - cost) / risk)
        dd.append(min(worst, risk) / risk)
    R.sort()
    m, se = st.mean(R), st.stdev(R) / math.sqrt(len(R))
    rr = abs(a.target - entry) / risk
    out(dict(source=a.source, side="long" if d > 0 else "short", entry=entry, stop=a.stop, target=a.target,
             rr=round(rr, 2), paths=a.paths, horizon_candles=a.horizon, history_candles=len(b), drift=a.drift,
             target_first_pct=round(100 * n_t / a.paths, 1), stop_first_pct=round(100 * n_s / a.paths, 1),
             neither_pct=round(100 * (a.paths - n_t - n_s) / a.paths, 1),
             breakeven_win_rate_pct=round(100 * (1 + cost / risk) / (1 + rr), 1),
             average_R=round(m, 3), average_R_95ci=[round(m - 1.96 * se, 3), round(m + 1.96 * se, 3)],
             R_percentiles={q: round(R[int(q / 100 * (len(R) - 1))], 2) for q in (5, 25, 50, 75, 95)},
             average_worst_drawdown_R=round(st.mean(dd), 2), median_candles=st.median(bars_to),
             note="Neutral drift makes average_R about minus costs for any trade; the edge must come from a "
                  "tested setup, not from this number." if a.drift == "neutral" else
                  "Historical drift assumes the past trend continues; treat as optimistic or pessimistic."))


def cmd_size(a):
    d = side_of(a.entry, a.stop, a.target)
    if a.balance <= 0 or not 0 < a.risk <= 100 or a.leverage < 1:
        die("balance and risk must be positive, leverage at least 1")
    unit = abs(a.entry - a.stop) + (a.entry + a.stop) * a.fee / 100
    wanted = a.balance * a.risk / 100 / unit
    cap = a.balance * a.leverage / a.entry
    qty = min(wanted, cap)
    if a.step:
        qty = math.floor(qty / a.step + 1e-9) * a.step
    warn = []
    if wanted > cap:
        warn.append("position is limited by balance x leverage, so real risk is below the chosen risk")
    if a.risk > 2:
        warn.append("risk per trade is above 2%")
    if qty == 0:
        warn.append("the smallest step is already too big for this risk")
    liq = a.entry * (1 - d / a.leverage) if a.leverage > 1 else None
    if liq and d * (a.stop - liq) <= 0:
        warn.append("liquidation comes before the stop: lower the leverage")
    f = a.risk / 100
    r = dict(side="long" if d > 0 else "short", quantity=sig(qty, 8), notional=round(qty * a.entry, 2),
             margin=round(qty * a.entry / a.leverage, 2), loss_at_stop=round(qty * unit, 2),
             loss_pct=round(100 * qty * unit / a.balance, 2), stop_distance_pct=round(100 * abs(a.entry - a.stop) / a.entry, 2),
             approx_liquidation=sig(liq),
             balance_after_losses={n: round(a.balance * (1 - f) ** n, 2) for n in (5, 10, 20)}, warnings=warn)
    if a.target:
        win = abs(a.target - a.entry) - (a.entry + a.target) * a.fee / 100
        r.update(profit_at_target=round(qty * win, 2), net_rr=round(win / unit, 2),
                 breakeven_win_rate_pct=round(100 * unit / (unit + win), 1) if win > 0 else None)
        if win <= 0:
            warn.append("fees eat the whole target")
    out(r)


def stats(rs):
    if not rs:
        return dict(trades=0)
    win, loss = [x for x in rs if x > 0], [x for x in rs if x <= 0]
    eq = peak = mdd = 0.0
    for x in rs:
        eq += x
        peak = max(peak, eq)
        mdd = max(mdd, peak - eq)
    r = dict(trades=len(rs), win_rate_pct=round(100 * len(win) / len(rs), 1), average_R=round(st.mean(rs), 3),
             total_R=round(sum(rs), 2), max_drawdown_R=round(mdd, 2),
             profit_factor=round(sum(win) / -sum(loss), 2) if sum(loss) < 0 else None)
    if len(rs) > 1:
        e = 1.96 * st.stdev(rs) / math.sqrt(len(rs))
        r["average_R_95ci"] = [round(st.mean(rs) - e, 3), round(st.mean(rs) + e, 3)]
    return r


def run_backtest(b, name, stop_atr, rr, fee, max_hold):
    """Signal on a close, entry at the next open, one position at a time."""
    k, i, trades = indicators(b), WARMUP, []
    while i < len(b) - 1:
        d = signal(name, b, k, i)
        if not d or not k["atr"][i]:
            i += 1
            continue
        entry, risk = b[i + 1]["o"], stop_atr * k["atr"][i]
        stop, tgt = entry - d * risk, entry + d * rr * risk
        j, px = i + 1, None
        while px is None:
            x = b[j]
            bad, good = (x["l"], x["h"]) if d > 0 else (x["h"], x["l"])
            if d * (bad - stop) <= 0:
                px = stop if d * (x["o"] - stop) > 0 else x["o"]  # gap: worse fill
            elif d * (good - tgt) >= 0:
                px = tgt
            elif j - i >= max_hold or j == len(b) - 1:
                px = x["c"]
            else:
                j += 1
        trades.append((i, (d * (px - entry) - (entry + px) * fee / 100) / risk))
        i = j
    return trades


def cmd_backtest(a):
    b = get_bars(a.source, a.interval, a.limit, 200)
    cut, res = int(len(b) * 0.7), {}
    for name in SETUPS if a.strategy == "all" else [a.strategy]:
        t = run_backtest(b, name, a.stop_atr, a.rr, a.fee, a.max_hold)
        res[name] = dict(all=stats([r for _, r in t]), first_70pct=stats([r for i, r in t if i < cut]),
                         last_30pct=stats([r for i, r in t if i >= cut]))
        s = res[name]["all"]
        if s["trades"] < 30:
            res[name]["verdict"] = "too few trades to judge"
        elif s["average_R_95ci"][0] > 0 and res[name]["last_30pct"].get("average_R", -1) > 0:
            res[name]["verdict"] = "promising, still needs forward testing"
        else:
            res[name]["verdict"] = "no proven edge"
    out(dict(source=a.source, first=b[0]["t"], last=b[-1]["t"], candles=len(b), stop_atr=a.stop_atr, rr=a.rr,
             fee_pct_per_side=a.fee, buy_and_hold_pct=round(100 * (b[-1]["c"] / b[0]["c"] - 1), 1), results=res))


def cmd_correlate(a):
    data = {}
    for s in a.sources:
        data[s] = {x["t"]: x["c"] for x in get_bars(s, a.interval, a.limit, 30)}
    if len(data) < 2:
        die("give at least two different markets")
    times = sorted(set.intersection(*(set(x) for x in data.values())))
    if len(times) < 30:
        die(f"only {len(times)} shared candle times; export the same timeframe and period")
    ret = {s: [math.log(x[q] / x[p]) for p, q in zip(times, times[1:])] for s, x in data.items()}
    if any(st.pstdev(r) == 0 for r in ret.values()):
        die("one market does not move in this data")
    names, pairs = list(data), []
    for i, p in enumerate(names):
        for q in names[i + 1:]:
            pairs.append(dict(pair=[p, q], correlation=round(st.correlation(ret[p], ret[q]), 2)))
    pairs.sort(key=lambda x: -abs(x["correlation"]))
    out(dict(shared_candles=len(times), pairs=pairs,
             same_bet=[x["pair"] for x in pairs if x["correlation"] >= 0.7],
             opposite=[x["pair"] for x in pairs if x["correlation"] <= -0.7]))


def cmd_manage(a):
    b = get_bars(a.source, a.interval, 300)
    d = side_of(a.entry, a.stop, a.target)
    k = indicators(b)
    c, at, risk = k["c"][-1], k["atr"][-1], abs(a.entry - a.stop)
    now = d * (c - a.entry) / risk
    if a.bars_held is not None and a.bars_held < 1:
        die("--bars-held must be at least 1")
    w = b[-(a.bars_held or 22):]
    best = max(x["h"] for x in w) if d > 0 else min(x["l"] for x in w)
    trail = best - d * 3 * at
    cur = a.current_stop if a.current_stop is not None else a.stop
    new = cur
    if d * (c - cur) <= 0:
        action = "last close is beyond the stop: the trade idea is finished, check that the position is closed"
    elif a.target and d * (c - a.target) >= 0:
        action = "last close reached the target: take profit as planned"
    else:
        cand = [cur] + ([a.entry] if now >= 1 else []) + ([trail] if now >= 1 and d * (c - trail) > 0 else [])
        new = max(cand) if d > 0 else min(cand)
        action = "tighten the stop" if new != cur else "hold with the current stop"
    out(dict(side="long" if d > 0 else "short", last_candle=b[-1]["t"], close=c, current_R=round(now, 2),
             trend=trend(k), current_stop=cur, suggested_stop=sig(new), action=action,
             locked_R=round(d * (new - a.entry) / risk, 2)))


FIELDS = ["date", "symbol", "side", "entry", "stop", "exit", "qty", "fees", "setup", "note"]


def cmd_journal(a):
    if a.action == "add":
        if None in (a.symbol, a.entry, a.stop, a.exit, a.qty):
            die("add needs --symbol --entry --stop --exit --qty")
        d = side_of(a.entry, a.stop)
        if a.exit <= 0 or a.qty <= 0 or a.fees < 0:
            die("exit and qty must be positive, fees not negative")
        new = not os.path.exists(a.file) or os.path.getsize(a.file) == 0
        with open(a.file, "a", newline="", encoding="utf-8") as f:
            w = csv.writer(f)
            if new:
                w.writerow(FIELDS)
            w.writerow([a.date or datetime.now().strftime("%Y-%m-%d"), a.symbol.upper(),
                        "long" if d > 0 else "short", a.entry, a.stop, a.exit, a.qty, a.fees, a.setup, a.note])
    if not os.path.exists(a.file):
        die(f"{a.file} not found")
    groups, rs, pnl = {}, [], 0.0
    with open(a.file, encoding="utf-8", newline="") as f:
        for n, r in enumerate(csv.DictReader(f), 2):
            try:
                e, s, x, q, fee = (float(r[z] or 0) for z in ("entry", "stop", "exit", "qty", "fees"))
                p = (1 if s < e else -1) * (x - e) * q - fee
                v = p / (abs(e - s) * q)
            except (KeyError, TypeError, ValueError, ZeroDivisionError):
                die(f"{a.file}: line {n} is not a valid trade")
            rs.append(v)
            pnl += p
            for key in ("setup", "symbol", "side"):
                groups.setdefault(key, {}).setdefault(r[key] or "-", []).append(v)
    out(dict(file=a.file, total_pnl=round(pnl, 2), overall=stats(rs),
             by={k: {n: stats(v) for n, v in g.items()} for k, g in groups.items()},
             warning="fewer than 30 trades: do not draw conclusions yet" if len(rs) < 30 else None))


def main():
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest="cmd", required=True)

    def add(name, fn, source=None, limit=500):
        q = sub.add_parser(name)
        q.set_defaults(fn=fn)
        if source:
            q.add_argument(source, nargs="*" if source == "sources" else None,
                           help="Binance symbol (BTCUSDT) or OHLC CSV file")
            q.add_argument("--interval", default="4h", help="Binance interval; ignored for CSV")
            q.add_argument("--limit", type=int, default=limit)
        return q

    q = add("fetch", cmd_fetch, "symbol", 1000); q.add_argument("--out", required=True)
    q = add("screen", cmd_screen, "sources")
    q.add_argument("--top", type=int, default=0, help="also scan the N most traded USDT pairs")
    q.add_argument("--lookback", type=int, default=3)
    q = add("levels", cmd_levels, "source"); q.add_argument("--htf", type=int, default=6)
    q = add("entry", cmd_entry, "source")
    q.add_argument("--side", choices=["long", "short"], required=True)
    q.add_argument("--stop-atr", type=float, default=1.5); q.add_argument("--rr", type=float, default=2)
    q.add_argument("--htf", type=int, default=6, help="candles merged into one higher-timeframe candle")
    q = add("simulate", cmd_simulate, "source", 1000)
    q.add_argument("--entry", type=float); q.add_argument("--stop", type=float, required=True)
    q.add_argument("--target", type=float, required=True); q.add_argument("--horizon", type=int, default=60)
    q.add_argument("--paths", type=int, default=5000); q.add_argument("--seed", type=int, default=1)
    q.add_argument("--fee", type=float, default=0.1, help="percent per side")
    q.add_argument("--drift", choices=["neutral", "historical"], default="neutral")
    q = add("size", cmd_size)
    for n in ("balance", "entry", "stop"):
        q.add_argument("--" + n, type=float, required=True)
    q.add_argument("--risk", type=float, default=1, help="percent of balance"); q.add_argument("--target", type=float)
    q.add_argument("--fee", type=float, default=0.1); q.add_argument("--leverage", type=float, default=1)
    q.add_argument("--step", type=float, help="smallest quantity step")
    q = add("backtest", cmd_backtest, "source", 3000)
    q.add_argument("--strategy", choices=SETUPS + ["all"], default="all")
    q.add_argument("--stop-atr", type=float, default=1.5); q.add_argument("--rr", type=float, default=2)
    q.add_argument("--fee", type=float, default=0.1); q.add_argument("--max-hold", type=int, default=60)
    add("correlate", cmd_correlate, "sources")
    q = add("manage", cmd_manage, "source")
    q.add_argument("--entry", type=float, required=True)
    q.add_argument("--stop", type=float, required=True, help="original stop"); q.add_argument("--current-stop", type=float)
    q.add_argument("--target", type=float); q.add_argument("--bars-held", type=int, help="candles since entry")
    q = add("journal", cmd_journal)
    q.add_argument("action", choices=["add", "stats"]); q.add_argument("--file", default="trades.csv")
    for n in ("entry", "stop", "exit", "qty"):
        q.add_argument("--" + n, type=float)
    q.add_argument("--fees", type=float, default=0); q.add_argument("--symbol"); q.add_argument("--date")
    q.add_argument("--setup", default=""); q.add_argument("--note", default="")
    a = p.parse_args()
    for n in ("limit", "stop_atr", "rr", "htf", "max_hold", "lookback"):
        if getattr(a, n, 1) <= 0:
            die(f"--{n.replace('_', '-')} must be positive")
    if getattr(a, "fee", 0) < 0:
        die("--fee cannot be negative")
    try:
        a.fn(a)
    except (ValueError, RuntimeError, OSError) as e:
        die(str(e))


if __name__ == "__main__":
    main()
