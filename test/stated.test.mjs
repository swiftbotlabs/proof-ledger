// A Bitcoin price stated in other words turns the answer into dollars; pasted dashboard figures keep their units.
import test from "node:test";
import assert from "node:assert/strict";
import { figures, givenHash } from "../src/given.js";
test("the price of a coin in several wordings", () => {
  for (const [q, v] of [["if a coin is worth 64,500 USD", 64500], ["With Bitcoin trading around $58,000", 58000], ["BTC = 47,250 dollars", 47250], ["at a bitcoin price of USD 51,000", 51000], ["BTC at $60k", 60000], ["earning 0.0042 BTC = 250 dollars", null]]) assert.equal(figures(q).btc, v, q);
});
test("dollars are asked for and given", () => assert.match(givenHash("In dollars, what is hashprice per PH/s per day: reward 3.15 BTC, difficulty 120 T, and a coin is worth 58,000 USD?").answer, /^\$30\.63 per PH\/s per day \(0\.00052806 BTC\)/));
test("dashboard figures", () => assert.match(givenHash("Check this dashboard: hash_price=0.031, hash_value=5.1e-07, fees_percent=0.74").answer, /\$0\.0310 per TH\/s per day \(\$31\.00 per PH\/s\), or 0\.00000051 BTC per TH\/s per day, and fees are 0\.74% of the block reward\. .*\$60,784/));
