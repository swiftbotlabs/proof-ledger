import test from "node:test"; import assert from "node:assert/strict";
import { figures, givenHash, givenValidator, payPerPH } from "../src/given.js";
const a = (q) => givenHash(q)?.answer, v = (q) => givenValidator(q)?.answer;
test("the figures of a mining question are read", () => {
  const x = figures("A site runs 40 PH/s at 19 J/TH and pays $0.05 per kWh; difficulty 125 T, block reward 3.125 BTC plus 0.03 BTC fees, BTC at $90,000, 1.5% pool fee.");
  assert.deepEqual([x.fleet, x.jth, x.kwh, x.diff, +x.reward.toFixed(3), x.btc, x.pool], [40, 19, 0.05, 125e12, 3.155, 90000, 0.015]); });
test("revenue and hashprice from a stated difficulty and reward", () => {
  const p = payPerPH(3.15, 125e12); assert.equal(p.toFixed(8), "0.00050694");
  assert.match(a("Difficulty 125 T, reward 3.15 BTC. Daily revenue of 20 PH/s?"), new RegExp(`^${(p * 20).toFixed(6)} BTC a day for 20 PH/s`));
  assert.match(a("Difficulty is 125 T, subsidy 3.125 BTC, average fees 0.025 BTC, BTC at $80,000. Hashprice in USD per TH/s per day?"), /^\$0\.0406 per TH\/s per day/);
  assert.match(a("Hashprice in sats per PH per day at difficulty 125 T and reward 3.15 BTC?"), /^50,694 sats per PH\/s per day/); });
test("power cost against a stated hashprice", () => {
  assert.match(a("Our machines draw 20 J/TH and power is 7 cents per kWh. At a hashprice of $40 per PH/s per day, are we profitable? Do we make money?"), /^Yes\. Profit \$6\.40 a day per PH\/s: revenue \$40\.00 less power \$33\.60 \(20\.0 kW × 24 h × \$0\.07\)\. Break-even power price: \$0\.0833/);
  assert.match(a("Our machines draw 30 J/TH and power is 7 cents per kWh. At a hashprice of $40 per PH/s per day, do we make money?"), /^No\. Loss \$10\.40/); });
test("a change in difficulty moves hashprice the other way", () => {
  assert.match(a("If difficulty rises by 25%, what happens to hashprice?"), /^Hashprice falls by 20\.00%/); assert.equal(a("What is hashprice at block 700,000?"), undefined); });
test("a balance drop is not taken for a slashing", () => {
  assert.match(v("The balance went from 32.02 to 31.99 ETH. Was it slashed? The balance fell overnight."), /^No, not by itself\. The balance fell 0\.03 ETH/);
  assert.match(v("Balance dropped from 32.4 to 0 ETH, slashing?"), /normal sweep after an exit/); });
test("uptime and operator reports are judged by their figures", () => {
  assert.match(v("A validator attested in 1,125 of 1,125 epochs. Uptime?"), /^100\.00% uptime: it missed 0 of 1,125 attestations\. That is excellent\./);
  assert.match(v("It missed 45 of 2,250 attestations this period. What is its uptime?"), /^98\.00% uptime: it missed 45 of 2,250/);
  assert.match(v("Operator report from another chain: 88.0% uptime, jailed twice, 12% commission. Assess."), /^Poor performance\./);
  assert.match(v("Validator A: 95.0% uptime. Validator B: 99.9% uptime. Which one?"), /^Validator B: 99\.9% uptime is excellent/);
  assert.equal(v("Is validator 123456 slashed?"), undefined); });
