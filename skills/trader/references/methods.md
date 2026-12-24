# Methods and how to read them

All signals use closed candles. ATR and RSI are 14-period Wilder; trend uses EMA20 and EMA50.

- **Trend:** `up` when price and EMA20 are above EMA50, `down` when both are below, else `mixed`.
- **Higher timeframe:** candles merged six at a time by default (4h becomes daily). Use `--htf 4` for 1h to 4h or 15m to 1h, `--htf 5` for daily to weekly. Merging counts back from the last candle, so it is close to, not equal to, the exchange's candle. It needs 60 merged candles; raise `--limit` if it reports too little data.

## Setups (screener, entry timer, backtester)

| Setup | Long signal (short is the mirror) |
|---|---|
| ema-cross | EMA20 crosses above EMA50 |
| breakout | close above the highest high of the previous 20 candles |
| pullback | uptrend, the candle touches EMA20 and closes green above it |
| rsi-reversion | RSI comes back above 30 |

A setup is a reason to look, not a reason to buy. Scanning many markets always turns up some by chance.

## Entry timer

- `READY`: every check that could be computed passed.
- `WAIT`: something is missing. Name the failed check and what would fix it. When `not_overextended` fails, `pullback_zone` is where price would no longer be stretched.
- `AVOID`: the trend is against the trade.

The checks are common rules of thumb, not a proven edge. Use `backtest` on the trigger to see whether it paid on this market.

## Time machine

It replays random 5-candle pieces of this market's history from the entry price, thousands of times, and counts whether stop or target came first. If one candle touches both, it counts the stop.

- Default drift is neutral, so **average_R comes out near minus costs for every trade**. That is by design: placing a stop and target creates no edge. Use the result for odds, time in trade and drawdown.
- Compare `target_first_pct` with `breakeven_win_rate_pct`. They are close by design; do not present a small gap as an advantage.
- It knows nothing of news and assumes stops fill at their price. "All possible outcomes" is not what it covers: only moves like those in the loaded history.

## Backtester

Signal on the close, entry at the next open, ATR stop, fixed RR, fees per side, one position at a time. Gaps through a stop fill at the worse open.

- Under 30 trades: no conclusion.
- `average_R_95ci` including zero: not distinguishable from luck.
- The last 30% matters more than the first 70%. If they disagree, trust neither.
- Trying many settings and keeping the best one finds luck. Say how many were tried.

## Trade manager

Below 1R profit it keeps the stop. From 1R it moves the stop to entry or to 3 ATR behind the best price, whichever is tighter. It never loosens a stop. Pass `--bars-held`, otherwise it looks back 22 candles, which may include prices from before the entry.

## Risk calculator

Loss at stop includes fees on both sides. `approx_liquidation` ignores maintenance margin, so real liquidation comes earlier. Correlated positions (0.7 or more) share one risk budget: two 1% longs on BTC and ETH are close to one 2% trade.
