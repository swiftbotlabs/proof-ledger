// A question that asks for several parts of a validator's record gets every part.
import test from "node:test";
import assert from "node:assert/strict";
import { readValidator } from "../src/core.js";
const F = "18446744073709551615", data = [{ index: "1500", balance: "32009500000", status: "active_ongoing", validator: { effective_balance: "32000000000", slashed: false, activation_epoch: "0", exit_epoch: F, withdrawable_epoch: F, withdrawal_credentials: "0x01" + "0".repeat(62) } }];
const node = async (u) => Response.json(/headers/.test(u) ? { data: { header: { message: { slot: "15942080" } } } } : { data }), ask = async (q) => (await readValidator(node, {}, q, null)).answer;
test("status, balance, activation and slashing flag", async () => { const a = await ask("Give the status and balance of Ethereum validator 1500, with activation epoch and slashing flag."); for (const m of [/^Validator 1500 is active/, /epoch 0 \(1 December 2020\)/, /balance is 32\.0095 ETH/, /effective balance 32 ETH/, /never slashed/]) assert.match(a, m); });
test("is it active, and the rest", async () => assert.match(await ask("Is validator 1500 active, and what is its balance and slashing status?"), /^Yes, validator 1500 is active .*32\.0095 ETH.*never slashed/));
test("was it slashed, and the balance", async () => assert.match(await ask("Was validator 1500 slashed, and what is its balance?"), /^No, validator 1500 has never been slashed\..*balance is 32\.0095 ETH/));
test("a past epoch is named", async () => assert.match(await ask("Validator 1500 at epoch 400000: effective balance in gwei?"), /^32,000,000,000 gwei.*epoch 400,000 is no longer served/));
