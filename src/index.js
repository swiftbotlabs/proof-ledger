// Proof Ledger: what Bitcoin mining pays, and the record of an Ethereum validator.
import { TERMS } from "./terms.js";
import { makeWorker } from "./kit.js";
import { readHashprice, readValidator } from "./core.js";
import { MINER_YAML } from "./yaml.js";
import { MINER_YAML as V2 } from "./yaml_v2.js"; // adds effective_balance; the first text stays at its own address
// hashprice per PH/s whatever unit was asked for, for callers that read fields
const PER = { "TH/s per day": 1000, "PH/s per day": 1, "EH/s per day": 0.001 };
// one validator asked for: its effective balance in gwei, the unit the network compares
const effective = (V) => (Array.isArray(V) && V.length === 1 && Number.isFinite(V[0].effective_balance_eth) ? { effective_balance: Math.round(V[0].effective_balance_eth * 1e9) } : {});
const shape = ({ fields: x, record }, route) => (route.read === readValidator ? effective(record?.validators) : typeof x.hashprice_btc === "number" && PER[x.per] ? { hashprice_sats_per_ph_day: Math.round(x.hashprice_btc * PER[x.per] * 1e8), hashprice_usd_per_ph_day: typeof x.hashprice_usd === "number" ? +(x.hashprice_usd * PER[x.per]).toFixed(4) : null } : {});
export { Budget } from "./budget.js"; // the daily limit on model calls
export default makeWorker({
  terms: TERMS,
  version: "1.3.0", title: "Proof Ledger", color: "#8a5a00", yaml: MINER_YAML, files: { "/miner-v2.yaml": V2, "/miner-v3.yaml": V2, "/miner-v4.yaml": V2 }, shape,
  lead: "What Bitcoin mining pays per unit of hashrate, and what an Ethereum validator has done.",
  routes: {
    "/v1/hashprice": { label: "Bitcoin mining pay", read: readHashprice, system: "You answer questions about Bitcoin mining revenue. Hashprice in BTC per PH/s per day = (subsidy + average fees per block) x 86,400 x 10^15 / (difficulty x 2^32). The subsidy is 3.125 BTC since April 2024. Hashprice scales with 1 over difficulty and in proportion to the reward; in dollars also with the bitcoin price. 1 EH/s = 1,000 PH/s = 1,000,000 TH/s. Power cost per PH/s per day = efficiency in J/TH x 1,000 TH x 24 h / 1,000 = kWh, times the power price. Pool fees come off the revenue. Show the decisive step of arithmetic with its result." },
    "/v1/validator": { label: "Ethereum validator", read: readValidator, system: "You answer questions about Ethereum validators. An epoch lasts 6.4 minutes, 225 epochs a day, and an active validator owes one attestation per epoch. Missing attestations costs about as much as they would have earned and is not slashing. Slashing is only for signing conflicting messages, and forces an exit. A zero balance after withdrawal done is a normal sweep, not a penalty. Credentials 0x01 cap the effective balance at 32 ETH, 0x02 allow up to 2,048 ETH and compound. Effectiveness above 99% is excellent, below about 95% points to downtime. If uptime over a period is asked for and only the state is in the record, give the state and say that uptime is not in it." },
  },
  examples: [["/v1/hashprice", "What is Bitcoin hashprice per PH/s per day at current difficulty and fees?"], ["/v1/hashprice", "What did the miner of Bitcoin block 840,000 get, split into subsidy and fees, and which pool was it?"], ["/v1/validator", "Was Ethereum validator 20075 slashed? Does it still earn?"]],
});
