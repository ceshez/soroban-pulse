import {
  Account,
  Contract,
  Operation,
  SorobanDataBuilder,
  StrKey,
  TransactionBuilder,
  rpc,
  xdr,
  type Transaction,
} from "@stellar/stellar-sdk";
import type { PulseNetwork } from "./network.js";
import { InvalidContractIdError, readCadence } from "./ttl.js";

export type RenewRpc = Pick<
  rpc.Server,
  | "getLedgerEntries"
  | "getLedgers"
  | "getAccount"
  | "simulateTransaction"
  | "sendTransaction"
  | "getTransaction"
>;

export interface RenewContext {
  readonly network: PulseNetwork;
  readonly networkPassphrase: string;
  readonly rpc: RenewRpc;
}

export type ExtendDurationDays = 30 | 90;

export interface ExtendKey {
  kind: "instance" | "wasm";
  liveUntilBefore: number;
  targetLiveUntil: number;
}

export interface ExtendTtlPreparation {
  status: "prepared";
  network: PulseNetwork;
  contractId: string;
  sourceAccount: string;
  durationDays: ExtendDurationDays;
  observedLedger: number;
  cadenceSeconds: number;
  extendTo: number;
  cappedToNetworkMax: boolean;
  keys: ExtendKey[];
  fees: { inclusion: string; resource: string; total: string; unit: "stroops" };
  unsignedXdr: string;
  preparationHash: string;
  expiresAt: number;
}

export interface ExtendTtlAlreadyAtTarget {
  status: "already_at_target";
  network: PulseNetwork;
  contractId: string;
  durationDays: ExtendDurationDays;
  observedLedger: number;
  extendTo: number;
}

export type ExtendTtlResult = ExtendTtlPreparation | ExtendTtlAlreadyAtTarget;

export interface ExtendTtlSubmission {
  network: PulseNetwork;
  hash: string;
  status: "SUCCESS" | "FAILED" | "PENDING";
  ledger?: number;
}

export class RenewError extends Error {
  constructor(
    readonly code:
      | "invalid_account"
      | "invalid_duration"
      | "account_not_found"
      | "contract_missing"
      | "cadence_unavailable"
      | "network_limit_unavailable"
      | "simulation_failed"
      | "invalid_signed_xdr"
      | "preparation_mismatch"
      | "submission_rejected",
    message: string,
  ) {
    super(message);
  }
}

const INCLUSION_FEE = "100";
const PREPARATION_SECONDS = 300;

async function maxEntryTtl(context: RenewContext): Promise<number> {
  const key = xdr.LedgerKey.configSetting(
    new xdr.LedgerKeyConfigSetting({
      configSettingId: xdr.ConfigSettingId.configSettingStateArchival,
    }),
  );
  const response = await context.rpc.getLedgerEntries(key);
  const data = response.entries[0]?.val;
  if (
    data?.type !== "configSetting" ||
    data.value.type !== "configSettingStateArchival"
  )
    throw new RenewError(
      "network_limit_unavailable",
      "The network TTL limit could not be read, so no extension was quoted.",
    );
  return data.value.value.maxEntryTtl;
}

async function readRenewableKeys(context: RenewContext, contractId: string) {
  const instanceKey = new Contract(contractId).getFootprint();
  const instanceResponse = await context.rpc.getLedgerEntries(instanceKey);
  const instance = instanceResponse.entries.find(
    (entry) => entry.key.type === "contractData",
  );
  if (!instance || instance.liveUntilLedgerSeq === undefined)
    throw new RenewError(
      "contract_missing",
      "The contract instance is not live on this network, so it cannot be extended.",
    );
  const keys: {
    kind: "instance" | "wasm";
    key: xdr.LedgerKey;
    liveUntil: number;
  }[] = [
    {
      kind: "instance",
      key: instanceKey,
      liveUntil: instance.liveUntilLedgerSeq,
    },
  ];
  const value = instance.val;
  if (
    value.type === "contractData" &&
    value.value.val.type === "scvContractInstance"
  ) {
    const executable = value.value.val.value.executable;
    if (executable.type === "contractExecutableWasm") {
      const codeKey = xdr.LedgerKey.contractCode(
        new xdr.LedgerKeyContractCode({ hash: executable.wasmHash }),
      );
      const code = (await context.rpc.getLedgerEntries(codeKey)).entries.find(
        (entry) => entry.key.type === "contractCode",
      );
      if (code?.liveUntilLedgerSeq !== undefined)
        keys.push({
          kind: "wasm",
          key: codeKey,
          liveUntil: code.liveUntilLedgerSeq,
        });
    }
  }
  return { observedLedger: instanceResponse.latestLedger, keys };
}

/**
 * Re-reads TTL, network limit and account sequence, then returns an unsigned
 * ExtendFootprintTTL envelope for the keys below the requested target. The
 * caller's wallet signs it; core never sees keys.
 */
export async function buildExtendTtlTx(
  context: RenewContext,
  input: {
    contractId: string;
    sourceAccount: string;
    durationDays: number;
  },
): Promise<ExtendTtlResult> {
  const { contractId, sourceAccount, durationDays } = input;
  if (!StrKey.isValidContract(contractId)) throw new InvalidContractIdError();
  if (!StrKey.isValidEd25519PublicKey(sourceAccount))
    throw new RenewError("invalid_account", "Connect a valid G… account.");
  if (durationDays !== 30 && durationDays !== 90)
    throw new RenewError("invalid_duration", "Choose 30 or 90 days.");

  const { observedLedger, keys } = await readRenewableKeys(context, contractId);
  const cadenceSeconds = await readCadence(context, observedLedger);
  if (cadenceSeconds === undefined)
    throw new RenewError(
      "cadence_unavailable",
      "The recent ledger-close cadence is unavailable, so the day target cannot be converted to ledgers.",
    );
  const requested = Math.ceil((durationDays * 86400) / cadenceSeconds);
  // extendTo must stay below the network's maximum entry TTL.
  const limit = (await maxEntryTtl(context)) - 1;
  const extendTo = Math.min(requested, limit);
  const target = observedLedger + extendTo;
  const eligible = keys.filter((k) => k.liveUntil < target);
  if (eligible.length === 0)
    return {
      status: "already_at_target",
      network: context.network,
      contractId,
      durationDays,
      observedLedger,
      extendTo,
    };

  let account;
  try {
    account = await context.rpc.getAccount(sourceAccount);
  } catch {
    throw new RenewError(
      "account_not_found",
      `The account does not exist on ${context.network}. Fund it before extending.`,
    );
  }
  const unsigned = new TransactionBuilder(
    new Account(sourceAccount, account.sequenceNumber()),
    {
      fee: INCLUSION_FEE,
      networkPassphrase: context.networkPassphrase,
      sorobanData: new SorobanDataBuilder()
        .setReadOnly(eligible.map((k) => k.key))
        .build(),
    },
  )
    .addOperation(Operation.extendFootprintTtl({ extendTo }))
    .setTimeout(PREPARATION_SECONDS)
    .build();
  const simulation = await context.rpc.simulateTransaction(unsigned);
  if (rpc.Api.isSimulationError(simulation))
    throw new RenewError(
      "simulation_failed",
      `The extension simulation failed: ${simulation.error}`,
    );
  const prepared = rpc.assembleTransaction(unsigned, simulation).build();
  const resource = String(simulation.minResourceFee);
  return {
    status: "prepared",
    network: context.network,
    contractId,
    sourceAccount,
    durationDays,
    observedLedger,
    cadenceSeconds,
    extendTo,
    cappedToNetworkMax: requested > limit,
    keys: eligible.map((k) => ({
      kind: k.kind,
      liveUntilBefore: k.liveUntil,
      targetLiveUntil: target,
    })),
    fees: {
      inclusion: INCLUSION_FEE,
      resource,
      total: String(prepared.fee),
      unit: "stroops",
    },
    unsignedXdr: prepared.toXDR(),
    preparationHash: Buffer.from(prepared.hash()).toString("hex"),
    expiresAt: Number(prepared.timeBounds?.maxTime ?? 0),
  };
}

/**
 * Accepts a wallet-signed envelope only if it is exactly the prepared
 * transaction for this network, submits it and waits for the result.
 */
export async function submitExtendTtl(
  context: RenewContext,
  input: { signedXdr: string; preparationHash: string; sourceAccount: string },
  wait = { attempts: 20, intervalMs: 1500 },
): Promise<ExtendTtlSubmission> {
  let tx: Transaction;
  try {
    const parsed = TransactionBuilder.fromXDR(
      input.signedXdr,
      context.networkPassphrase,
    );
    if (!("operations" in parsed) || "innerTransaction" in parsed)
      throw new Error("fee bump");
    tx = parsed as Transaction;
  } catch {
    throw new RenewError(
      "invalid_signed_xdr",
      "The signed envelope could not be read as a transaction for this network.",
    );
  }
  // The hash covers network passphrase, source, sequence, operation, footprint
  // and fee, so equality proves the wallet signed the prepared transaction.
  const hash = Buffer.from(tx.hash()).toString("hex");
  if (
    hash !== input.preparationHash ||
    tx.source !== input.sourceAccount ||
    tx.operations.length !== 1 ||
    tx.operations[0]?.type !== "extendFootprintTtl"
  )
    throw new RenewError(
      "preparation_mismatch",
      "The signed transaction does not match the prepared extension. Prepare it again.",
    );
  if (tx.signatures.length === 0)
    throw new RenewError("invalid_signed_xdr", "The envelope is not signed.");
  if (Date.now() / 1000 > Number(tx.timeBounds?.maxTime ?? 0))
    throw new RenewError(
      "preparation_mismatch",
      "The preparation expired. Prepare the extension again.",
    );

  const sent = await context.rpc.sendTransaction(tx);
  if (sent.status === "ERROR" || sent.status === "TRY_AGAIN_LATER")
    throw new RenewError(
      "submission_rejected",
      sent.status === "TRY_AGAIN_LATER"
        ? "The network asked to try again later. Nothing was charged."
        : "The network rejected the transaction before inclusion.",
    );
  for (let i = 0; i < wait.attempts; i++) {
    const result = await context.rpc.getTransaction(hash);
    if (result.status === "SUCCESS" || result.status === "FAILED")
      return {
        network: context.network,
        hash,
        status: result.status,
        ledger: result.ledger,
      };
    await new Promise((r) => setTimeout(r, wait.intervalMs));
  }
  return { network: context.network, hash, status: "PENDING" };
}
