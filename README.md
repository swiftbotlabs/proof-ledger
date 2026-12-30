# Proof Ledger

Bitcoin hashprice in BTC and dollars per PH/s per day from the difficulty, subsidy and fees of real blocks, now or at
a past block or date, the split between subsidy and fees, one block's reward and pool, and the effect of a difficulty
change. For Ethereum validators: status, activation and exit, days served, slashing, balance, withdrawal credentials
and compounding, from the finalized state of the beacon chain.

A Telegraph miner for `MINING_HASHPRICE_VERIFY_GENERAL`, `VALIDATOR_PERFORMANCE_VERIFY_GENERAL`, running as a Cloudflare Worker.

Live: https://telegraph-m14-proof.swiftbotlab.workers.dev (try-it page) · YAML: [/miner-v2.yaml](https://telegraph-m14-proof.swiftbotlab.workers.dev/miner-v2.yaml) (the first version stays at /miner.yaml)

## Endpoints

| Route | Answers |
| --- | --- |
| `GET /v1/hashprice?query=...` | What a unit of Bitcoin hashrate earns per day, from block reward, fees and difficulty, at the tip or around a stated block or date. Also difficulty, network hashrate, the next adjustment, and whether a machine or farm covers its power cost. |
| `GET /v1/validator?query=...` | Status, service time, slashing record, balance and credentials of an Ethereum validator, by index or public key. |

`query` is the full question in plain words. For example:

```
curl -G https://telegraph-m14-proof.swiftbotlab.workers.dev/v1/hashprice --data-urlencode 'query=BTC per PH/s per day over Bitcoin blocks 901,006 to 901,020, with their own fees?'
```

Every reply has `answer`, `confidence` and `status` (`ok`, `not_found`, `bad_input` or `error`), and `details.record` holds everything that was read.
A reply about one validator also has `effective_balance`, in gwei. The proposer of a block is read from the header of its slot. When a past slot or day is named, the reply says whether the validator was active then, and that balances are today's: old states are no longer served.
When a source does not answer, the reply names the part that could not be read just now. An unread source is never reported as "no record".

Days can be said in words ("last Friday", "on the day of the 2024 halving"), and a month or a year is answered with its first, middle and last day. Pool shares, the last block, coins left to mine, what all miners earn together, and the power price at which common machines break even are read or worked out from the same blocks. For Ethereum as a whole: the staking rate, the total staked and the wait to enter.

A question about a word of the subject, such as "What is hashprice?", is answered from a handwritten table (`src/terms.js`) without a lookup.

## Sources

- mempool.space API: blocks, fees, difficulty and bitcoin prices. When it is slow, the same call goes to a public mirror (mempool.emzy.de).
- Public Ethereum beacon nodes: finalized validator states, and whether a validator was seen voting in the last epochs.
- ultrasound.money for the staking rate and the total staked; Lido's published rate when the first does not answer.

## Limits

- Figures stated in the question (difficulty, subsidy, fees, price, balances) are used as given, and the reply says so.
- Hashprice uses the average of a stated number of blocks, 144 by default, so it moves a little with the window. A past day uses the last 144 blocks up to its end, or 45 when the source is slow; the reply names the blocks.
- Dollar values for past days use the daily price from mempool.space.
- The beacon API gives the state of a validator, not its history of missed attestations; only the current and the previous epoch can be checked for a vote. The reply says so when uptime is asked for.
- The length of the exit queue and the total number of slashed validators are not read, and the reply says so.
- Bitcoin and Ethereum only.

## When a language model is used

The records are always read by code. The model never supplies a record.

- **When:** after a successful read, a model compares the plain sentence with the question. If the sentence already answers it, the sentence is
  returned as it is. If something asked for is missing, the model writes a fuller `answer` from the record. It also answers questions that bring their
  own data and name nothing to look up.
- **Which one:** a small one, `gemma-4-26b-a4b-it`, compares (`glm-4.7-flash` when it does not reply). `gpt-oss-120b` answers questions that
  describe a situation or bring their own data. Each kind stands in for the other when it does not reply. All run on Cloudflare Workers AI. If none
  replies, you get the plain sentence.
- **Daily limit:** each miner spends a fixed amount on models per UTC day, and one caller at most half of it. After that every reply is the plain
  sentence, until midnight UTC. A question a model would have to answer from its own data then gets no answer.
- **What it sees:** the first 2,000 characters of the question and the first part of a long record.
- **The guard:** a model's wording is thrown away, and the plain sentence returned with a note in `details.note`,
  if it holds a figure that is in neither the record nor the question, if it calls a complete record incomplete, or if it does not open with the same
  yes or no as a plain sentence that gives one. The guard checks figures and the opening verdict, not every word. It lets through whole numbers up to 12, and it does not run on
  questions answered from their own data. When such an answer opens with "Confirmed", the words "On the facts given, nothing looked up:" stand before it.
- **How to tell:** `details.method` is `record` when no model worded the answer, `record, worded by a model` when one did, and
  `reasoning over the question's own data` when nothing was read. `details.model` names the model and `details.record_answer` keeps the plain sentence.

Questions and answers are written to the Worker's log, without the caller's address. Do not send secrets.

## Run and test

```
node tools/record.mjs         # records the live source replies the offline tests replay, into test/fixtures.json
npm test                      # offline: recorded source replies, plus tests that change a record and expect a changed answer
npx wrangler@4 dev            # local Worker on :8909
```

`test/fixtures.json`, the source replies the offline tests replay, is not included: it holds mempool.space and beacon node replies, and we have not asked those sources about republishing them. Record your own from the open APIs with `node tools/record.mjs`. Without it the tests that replay those replies are skipped, and each says why; the other tests run.

## License

MIT
