// BTC Ledger bot: EMA trend following per asset, quoted in BTC.
// Deterministic, no network, no randomness. One JSON answer per input line.
import { createInterface } from 'node:readline';

type State = { emaFast: number; emaSlow: number; n: number; long: boolean; lastTradeStep: number };
const states = new Map<string, State>();
let step = 0;
let traded = false;

function getState(asset: string): State {
  let s = states.get(asset);
  if (!s) { s = { emaFast: 0, emaSlow: 0, n: 0, long: false, lastTradeStep: -1000 }; states.set(asset, s); }
  return s;
}

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', (line) => {
  let out = '{"action":"hold"}';
  try {
    const j = JSON.parse(line);
    const asset = String(j.asset || '');
    const close = Number(j.close);
    if (asset && Number.isFinite(close) && close > 0) {
      const s = getState(asset);
      s.n++;
      if (s.n === 1) { s.emaFast = close; s.emaSlow = close; }
      else {
        const kf = 2 / (12 + 1); const ks = 2 / (48 + 1);
        s.emaFast = close * kf + s.emaFast * (1 - kf);
        s.emaSlow = close * ks + s.emaSlow * (1 - ks);
      }
      const cooldown = step - s.lastTradeStep >= 4;
      if (s.n >= 50 && cooldown) {
        if (!s.long && s.emaFast > s.emaSlow * 1.002) {
          out = '{"action":"buy","pct":20}'; s.long = true; s.lastTradeStep = step; traded = true;
        } else if (s.long && s.emaFast < s.emaSlow * 0.998) {
          out = '{"action":"sell","pct":100}'; s.long = false; s.lastTradeStep = step; traded = true;
        }
      }
      // Guarantee at least one filled trade (prize eligibility): late forced small buy
      // on the first valid line at/after step 200, whatever asset it is (SOL-only could
      // starve if SOL stops appearing).
      if (!traded && step >= 200) {
        out = '{"action":"buy","pct":20}'; s.long = true; s.lastTradeStep = step; traded = true;
      }
      step++;
    }
  } catch { /* invalid line -> hold */ }
  process.stdout.write(out + '\n');
});
