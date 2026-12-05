// Live network references, not snapshots. Always query the current ledger.
// Testnet at-risk deployment evidence: docs/evidence/testnet-ttl-example.json.
// Recreate after expiry/reset with scripts/create-testnet-ttl-example.mjs --create.
export const ttlExamples = {
  healthyTestnet: "CAYPAQDKNWMHRATKU5DQ327VDHVRSIVK7UGVWT2A5SUZCUFTLUHXH2JA",
  atRiskTestnet: "CDVE7W5TOD323CMWTUR6RLUHONQDTZAECUDPPM6SZ2TCFKOPPRQR5ZMZ",
  nativeMainnet: "CAS3J7GYLGXMF6TDJBBYYSE3HQ6BBSMLNUQ34T6TZMYMW2EVH34XOWMA",
} as const;
