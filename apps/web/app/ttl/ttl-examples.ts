// Live network references, not snapshots. Always query the current ledger.
// Testnet at-risk deployment evidence: docs/evidence/testnet-ttl-example.json.
// Recreate after expiry/reset with scripts/create-testnet-ttl-example.mjs --create.
export const ttlExamples = {
  healthyTestnet: "CAYPAQDKNWMHRATKU5DQ327VDHVRSIVK7UGVWT2A5SUZCUFTLUHXH2JA",
  atRiskTestnet: "CA73V4LFEBZ3S5D6S6FV7LNV7SIX4MTJH3RLRTRLC5255ZNC3FAOW4WY",
  nativeMainnet: "CAS3J7GYLGXMF6TDJBBYYSE3HQ6BBSMLNUQ34T6TZMYMW2EVH34XOWMA",
} as const;
