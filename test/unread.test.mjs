// A source that did not answer is never reported as "no record": the reply says that part could not be read.
import test from "node:test";
import assert from "node:assert/strict";
import { flaw } from "../src/kit.js";
import worker from "../src/index.js";
test("a model's wording that drops the unread part is not used", () => {
  const r = { status: "ok", record: { a: "yes" }, answer: "A is there. B could not be read just now." };
  assert.match(flaw("A is there.", r, "Are A and B there?") || "", /source was not read/);
  assert.equal(flaw("A is there; B could not be read.", r, "Are A and B there?"), null);
});
async function ask(route, query, routes) {
  console.log = () => {}; const real = globalThis.fetch, st = globalThis.setTimeout; globalThis.setTimeout = (f, ms, ...a) => st(f, ms > 0 && ms <= 2500 ? 1 : ms, ...a);
  globalThis.fetch = async (u) => { for (const [re, body, status = 200] of routes) if (re.test(String(u))) return new Response(typeof body === "string" ? body : JSON.stringify(typeof body === "function" ? body(String(u)) : body), { status }); return new Response("busy", { status: 500 }); };
  try { return await (await worker.fetch(new Request(`https://x${route}?${new URLSearchParams({ query })}`), {}, { waitUntil() {} })).json(); } finally { globalThis.fetch = real; globalThis.setTimeout = st; }
}
const TIP = [/tip\/height/, "981328"], STATS = [/reward-stats/, { startBlock: 981185, endBlock: 981328, totalReward: "45301035849", totalFee: "301035849" }], NET = [/hashrate\/3d/, { currentDifficulty: 1.4e14, currentHashrate: 1e21 }], USD = [/v1\/prices/, { USD: 50000 }];
const block = (height, o = {}) => ({ height, timestamp: 1767225600 + (height - 930000) * 600, difficulty: 1.4e14, tx_count: 100, extras: { totalFees: 2e6, pool: { name: "Somepool" } }, ...o }), page = (u) => { const h = +u.match(/blocks\/(\d+)/)[1]; return Array.from({ length: 15 }, (_, i) => block(h - i)); };
const HP = "/v1/hashprice", failed = (d, why) => { assert.equal(d.status, "error", why); assert.doesNotMatch(d.answer, /NaN|undefined|null|Infinity/, why); };
test("a reply without its figure is a failed read, not NaN in the answer", async () => {
  const Q = { now: "What is the Bitcoin hashprice now?", net: "What is Bitcoin mining difficulty now?", day: "How many BTC were mined in the last 24 hours?", halving: "When is the next halving?", aim: "How much hashrate do I need to earn 0.01 BTC a day?" };
  assert.equal((await ask(HP, Q.now, [TIP, STATS, NET, USD])).status, "ok");
  for (const [q, routes] of [[Q.now, [TIP, STATS, [/hashrate/, {}], USD]], [Q.now, [TIP, [/reward-stats/, {}], NET, USD]], [Q.net, [TIP, [/hashrate/, {}], [/difficulty-adj/, {}]]], [Q.net, [TIP, NET, [/difficulty-adj/, {}]]], [Q.net, [[/tip/, "{}"], NET, [/difficulty-adj/, { estimatedRetargetDate: 1.8e12, nextRetargetHeight: 981792, remainingBlocks: 464, difficultyChange: 1.2, previousRetarget: -2 }]]], [Q.day, [TIP, [/reward-stats/, {}]]], [Q.halving, [[/tip/, "{}"]]], [Q.aim, [TIP, STATS, NET, [/v1\/prices/, {}]]]]) failed(await ask(HP, q, routes), q);
});
test("an average is given only when every block it covers was read", async () => {
  const q = "What was the average hashprice from block 930000 to 930029?", P = [/historical-price/, { prices: [{ USD: 50000 }] }]; assert.match((await ask(HP, q, [TIP, [/v1\/blocks\//, page], P])).answer, /over blocks 930,000 to 930,029/);
  failed(await ask(HP, q, [TIP, [/blocks\/930014/, []], [/v1\/blocks\//, page], P]), "one page of blocks is missing");
  failed(await ask(HP, q, [TIP, [/v1\/blocks\//, (u) => page(u).map((b) => ({ ...b, extras: { totalFees: null } }))], P]), "fees are missing");
});
test("a price that was not read is said to be missing", async () => {
  for (const R of [[], [[/v1\/prices/, {}]]]) { const d = await ask(HP, "What is the Bitcoin hashprice in USD now?", [TIP, STATS, NET, ...R]); assert.match(d.answer, /BTC per PH\/s per day.*The Bitcoin price could not be read just now, so no dollar figure is given\.$/); assert.equal(d.details.record.btc_price_usd, "could not be read"); }
  const d = await ask(HP, "What do 5 PH/s at 20 J/TH earn with power at $0.05 per kWh?", [TIP, STATS, NET]); assert.equal(d.details.record.fleet.margin_usd_per_day, undefined); assert.match(d.answer, /price could not be read/);
  assert.doesNotMatch((await ask(HP, "What is the Bitcoin hashprice in USD now?", [TIP, STATS, NET, USD])).answer, /could not be read/);
});
const FAR = "18446744073709551615", val = (index, o = {}) => ({ index: String(index), status: "active_ongoing", balance: "32000000000", validator: { activation_epoch: "0", exit_epoch: FAR, withdrawable_epoch: FAR, slashed: false, effective_balance: "32000000000", withdrawal_credentials: `0x01${"0".repeat(22)}${"ab".repeat(20)}`, ...o } }), HEAD = [/headers\/finalized/, { data: { header: { message: { slot: "13000000" } } } }];
test("validators that were not in the reply are named, and a record with a hole in it is a failed read", async () => {
  const d = await ask("/v1/validator", "Are validators 71 and 99887766 active?", [HEAD, [/validators\?id/, { data: [val(71)] }]]); assert.match(d.answer, /^Validator 71 is active.*No validator 99887766 exists on Ethereum/);
  for (const o of [{ activation_epoch: undefined }, { effective_balance: null }, { slashed: undefined }]) failed(await ask("/v1/validator", "Is validator 71 slashed?", [HEAD, [/validators\?id/, { data: [val(71, o)] }]]), JSON.stringify(o));
  const two = await ask("/v1/validator", "Is validator 71 slashed?", [[/publicnode.*headers/, {}], HEAD, [/validators\?id/, { data: [val(71)] }]]); assert.match(two.answer, /^No, validator 71/, "the second node is asked when the first gives an incomplete reply");
});
test("a day of which only a part was read is called that", async () => {
  const q = "What was the Bitcoin hashprice on 1 January 2026?", R = [TIP, [/blocks\/timestamp/, { height: 930143 }], [/historical-price/, { prices: [{ USD: 50000 }] }]]; assert.doesNotMatch((await ask(HP, q, [...R, [/v1\/blocks\//, page]])).answer, /could not be read/);
  assert.match((await ask(HP, q, [...R, [/v1\/blocks\/930008/, {}, 500], [/v1\/blocks\//, page]])).answer, /over blocks 930,099 to 930,143 \([^)]*, only the last 45 blocks of that day: the rest could not be read just now; difficulty/);
});
