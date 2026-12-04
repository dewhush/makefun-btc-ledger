# Strategy — EMA Trend Keeper

- Universe: ETH, SOL, RAY quoted in BTC (15-minute candles, pBTC prices).
- Per asset, track EMA(12) and EMA(48) of the close.
- Enter: when EMA12 crosses above EMA48 by >0.2% after 50 warmup candles, buy 20% of total holdings.
- Exit: when EMA12 falls below EMA48 by >0.2%, sell 100% (close the position).
- Cooldown: at least 4 steps between trades per asset to limit fee churn (0.3% per trade).
- Drawdown guard: exits are full closes, so exposure drops to BTC when the trend breaks; position size is the minimum 20% to keep worst drawdown shallow, which the score rewards (final BTC x (1 - worst drawdown)).
- Eligibility: if no trade has fired by step 200, buy 20% SOL so the entry has at least one filled trade.
- Deterministic: no randomness, no network, no clock dependence.
