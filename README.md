# Reserve Lens

[Open Reserve Lens](https://zakazaka95.github.io/primus-reserve-lens/) · [Read the one-page brief](./Reserve-Lens-Builder.pdf) · [Tests](./test.mjs)

A missing custody feed can look like a withdrawal if a spreadsheet fills empty cells with zeros. Reserve Lens compares two Primus public-values objects by exact source and asset key.

## Try it

The two synthetic publications show six source/asset pairs. Vault North reports 45,000 USDC and later explicitly reports zero. Custody B stops reporting BTC. The BTC delta remains blank. Choose **Coverage changes** to see only arrivals and disappearances, or download both example files and compare them locally.

## Use from a reporting job

```sh
node cli.mjs before.json after.json
node cli.mjs before.json after.json --fail-on-gap
```

The second example intentionally exits with code 2 because the fixture has a missing balance. Exit 1 means input or schema errors. Exit 0 means the comparison completed without triggering the selected gate. Both the CLI and the browser export an aggregate summary that omits balances, names, IDs and URLs. Times and counts remain visible.

## What is compared

- [Pinned Rust structs](https://github.com/primus-labs/por-demo/blob/a83d5893634fee7379439011cb19098996d22a1e/zkvm-program/common/src/structs.rs) and [adapter](https://github.com/primus-labs/por-demo/blob/a83d5893634fee7379439011cb19098996d22a1e/zkvm-program/common/src/adapter.rs) define the shape and version. Run `node sync.mjs --check` online to compare the checked-in schema with that revision. Run without the flag to regenerate.
- Use decoded public JSON with kind `asset-balance`, version `0.1.0`, status 0, matching project IDs and nonempty attestation metadata. Order files by most recent observation. Modern Unix milliseconds and nonempty identifiers are required. The browser allows 2 MB per file. Each publication can have up to 5,000 balances.
- Observation spread is the time between the earliest and latest attestation in a single publication. Repeated task IDs and overlapping observation windows are called out. These signals alone do not establish a reporting error.
- Amounts are JSON numbers, reflecting the upstream f64 type. Decimal arithmetic is applied after parsing. Precision already lost in the source cannot be restored. The tool never sums unrelated units or combines potential subtotals with components.
- No verification of the proof, ownership, liabilities, valuations or solvency is performed. The examples use fictional assets held by imaginary sources. No private inputs are needed.

## Local setup

Use Node.js 22.12 or newer. The committed `index.html` opens directly in a modern browser. To rebuild from the saved inputs, run the following commands.

```sh
npm ci --ignore-scripts
npm test
npm run build
```

Independent community project by [zakazaka95](https://github.com/zakazaka95).
