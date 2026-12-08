import {
  Address,
  Networks,
  StrKey,
  TransactionBuilder,
  rpc,
  scValToNative,
  xdr,
} from "@stellar/stellar-sdk";
import type { PulseNetwork } from "./network.js";

export type DebugOrigin = "simulation" | "history";
export type DebugAuthMode = "enforce" | "record" | "record_allow_nonroot";
export type DebugJson = xdr.JsonValue;
export interface DebugDiagnostic {
  category: "success" | "auth" | "budget" | "storage" | "host" | "unknown";
  rawCode: string | null;
  explanation: string;
  action: string;
  evidence: string[];
  storageCause?: "outside_footprint" | "missing_entry" | "archived" | "unknown";
}
export interface DebugInvocation {
  contract: string | null;
  function: string;
  arguments: DebugJson[];
  xdr: string;
  children: DebugInvocation[];
}
export interface DebugAuthorization {
  address: string | null;
  credential: string;
  status: "signed" | "missing_signature" | "unavailable";
  validationScope: "simulation" | "history" | "unverified";
  evidence: string;
  signatureExpirationLedger: number | null;
  validationEvidence: { source: string; nonceEntryXdr: string } | null;
  invocation: DebugInvocation;
  xdr: string;
}
export interface DebugCall {
  id: string;
  order: number;
  contract: string;
  function: string;
  parentId: string | null;
  children: string[];
  arguments: DebugJson;
  argumentsNote: string;
  xdr: string;
  successful: boolean;
  returned: boolean;
}
export interface DebugMetric {
  value: number | string | null;
  unit: "instructions" | "bytes" | "stroops";
  meaning: "budget" | "estimate" | "consumed";
  source: string;
  unavailableReason: string | null;
}
export interface DebugFootprintKey {
  xdr: string;
  decoded: DebugJson;
  serializedBytes: number;
}
export interface DebugReport {
  network: PulseNetwork;
  origin: DebugOrigin;
  observedLedger: number;
  outcome: "success" | "failed";
  error: string | null;
  explanation: string;
  diagnostic: DebugDiagnostic;
  authMode: DebugAuthMode | null;
  authorizations: {
    entries: DebugAuthorization[];
    unavailableReason: string | null;
  };
  envelopeSignatures: {
    count: number;
    validation: "network_accepted" | "unavailable";
    evidence: string;
  };
  calls: {
    mode: "tree" | "sequence" | "unavailable";
    nodes: DebugCall[];
    unavailableReason: string | null;
  };
  footprint: {
    readOnly: DebugFootprintKey[];
    readWrite: DebugFootprintKey[];
    count: number | null;
    serializedBytes: number | null;
    measurement: string;
    source: string;
    unavailableReason: string | null;
  };
  resources: {
    cpu: DebugMetric;
    cpuConsumed: DebugMetric;
    ram: DebugMetric;
    diskRead: DebugMetric;
    write: DebugMetric;
    fees: { inclusion: DebugMetric; resource: DebugMetric; total: DebugMetric };
  };
  // Compatibility fields used by the initial XDR dashboard.
  authorization: DebugJson[];
  diagnosticEvents: DebugJson[];
  transactionData: DebugJson | null;
  minResourceFee: string | null;
  envelope: DebugJson;
  envelopeXdr: string;
  hash?: string;
  recordedStatus?: "SUCCESS" | "FAILED";
  latestLedger?: number;
  resultXdr?: string;
  result?: DebugJson;
  restoration?: {
    required: boolean;
    evidence: string;
    preamble: DebugJson | null;
  };
}

export class DebugInputError extends Error {
  constructor(
    message: string,
    readonly code = "invalid_xdr",
  ) {
    super(message);
  }
}
export class DebugQueryError extends Error {
  constructor(
    message: string,
    readonly code: "rpc_unavailable" | "transaction_unavailable",
    readonly details?: {
      network: PulseNetwork;
      hash: string;
      latestLedger: number;
      oldestLedger: number;
    },
  ) {
    super(message);
  }
}
export function inspectEnvelope(value: string) {
  try {
    const input = value.trim();
    if (
      !input ||
      value.length > 1_000_000 ||
      input.length % 4 !== 0 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(input)
    )
      throw new Error();
    const envelope = xdr.TransactionEnvelope.fromXdr(input, "base64");
    if (envelope.toXdr("base64") !== input) throw new Error();
    return envelope.toJson();
  } catch {
    throw new DebugInputError(
      "Enter a valid transaction envelope XDR (up to 1 MB).",
    );
  }
}
export function encodeEnvelope(value: string) {
  try {
    if (value.length > 1_000_000) throw new Error();
    return xdr.TransactionEnvelope.fromJson(JSON.parse(value)).toXdr("base64");
  } catch {
    throw new DebugInputError(
      "Enter valid transaction envelope JSON using the Stellar XDR schema.",
    );
  }
}
function diagnose(
  error: string | null,
  events: xdr.DiagnosticEvent[] = [],
): DebugDiagnostic {
  if (error === null)
    return {
      category: "success",
      rawCode: null,
      explanation:
        "The invocation completed successfully in the reported execution context.",
      action:
        "Check the report origin and ledger before using this result to prepare a transaction.",
      evidence: [],
    };
  // Only host diagnostic error topics are evidence of failure; contract logs
  // and arbitrary fn_call arguments must not determine the diagnosis.
  const eventEvidence = events.flatMap(({ event }) => {
    if (event.type.name !== "diagnostic" || event.body.type !== "v0") return [];
    const { topics, data } = event.body.v0;
    return topics[0]?.type === "scvSymbol" &&
      topics[0].sym.toString() === "error" &&
      topics[1]?.type === "scvError"
      ? [
          JSON.stringify({
            code: topics[1].error.toJson(),
            data: decodeArgument(data),
          }),
        ]
      : [];
  });
  const classify = (value: string): DebugDiagnostic["category"] =>
    /auth|signature|require_auth/i.test(value)
      ? "auth"
      : /storage|footprint|archiv|missingvalue/i.test(value)
        ? "storage"
        : /budget|resource.?limit|exceeded.*(?:instruction|memory)|budget limit/i.test(
              value,
            )
          ? "budget"
          : /HostError|Error\(/i.test(value)
            ? "host"
            : "unknown";
  const primary = classify(error);
  const specific = eventEvidence
    .map(classify)
    .find((category) => ["auth", "storage", "budget"].includes(category));
  const category = ["host", "unknown"].includes(primary)
    ? (specific ?? primary)
    : primary;
  const messages: Record<
    Exclude<DebugDiagnostic["category"], "success">,
    readonly [string, string]
  > = {
    auth: [
      "Authorization failed. The required authorization was not satisfied.",
      "Check the required address, function arguments, signature expiration and network before signing again.",
    ],
    budget: [
      "A resource limit was reached.",
      "Inspect the execution path and reduce work or adjust the transaction budget before retrying.",
    ],
    storage: [
      "The invocation could not access the required contract storage.",
      "Inspect the footprint and TTL. Include the required ledger keys; check for missing or archived entries before considering restoration.",
    ],
    host: [
      "The host could not complete this invocation.",
      "Inspect the original error and diagnostic events for the failing contract or argument.",
    ],
    unknown: [
      "The available response does not establish the exact failure cause.",
      "Inspect the original result and diagnostic events; try a current simulation explicitly if you have a compatible envelope.",
    ],
  };
  let [explanation, action] =
    messages[category as Exclude<DebugDiagnostic["category"], "success">];
  const evidence = [error, ...eventEvidence];
  if (category === "storage") {
    const text = evidence.join(" ");
    const storageCause = /outside.*footprint|out.?of.?footprint/i.test(text)
      ? "outside_footprint"
      : /archiv|restore.?preamble/i.test(text)
        ? "archived"
        : /missingvalue|missing.*(?:key|entry|value)/i.test(text)
          ? "missing_entry"
          : "unknown";
    if (storageCause === "outside_footprint") {
      explanation =
        "The host attempted to access a ledger key outside the declared footprint.";
      action =
        "Include the required key with the correct read/write access and simulate again.";
    } else if (
      storageCause === "missing_entry" &&
      /non-existing value for contract instance/i.test(text)
    ) {
      explanation =
        "The called contract has no instance on this network: it was never deployed here, or its instance entry is no longer available.";
      action =
        "Check the contract ID and the selected network. If the contract existed, check its instance TTL before considering restoration.";
    } else if (storageCause === "missing_entry") {
      explanation =
        "The host reported a missing storage value. This does not establish that the entry was archived.";
      action =
        "Check the key and its TTL; distinguish an absent value from an archived persistent entry before considering restoration.";
    } else if (storageCause === "archived") {
      explanation =
        "The provider reported archived entries that need restoration.";
      action =
        "Review the restoration evidence before submission. Restoration is outside this debugger's M1 operations.";
    }
    return {
      category,
      storageCause,
      rawCode: error,
      explanation,
      action,
      evidence,
    };
  }
  if (category === "host") {
    const text = evidence.join(" ");
    const hostMessage = eventMessage(eventEvidence);
    const contractCode = /Error\(Contract, #(\d+)\)/.exec(text)?.[1];
    const missingSymbol = /symbol not found[^"]*",\s*"([^"]+)"/i.exec(
      text,
    )?.[1];
    if (contractCode) {
      explanation = hostMessage
        ? `The contract rejected the call with its own error #${contractCode}: "${hostMessage}".`
        : `The contract rejected the call with its own error #${contractCode}.`;
      action =
        "Find the failing call in the call tree and compare its arguments and the accounts involved with that contract's documented error codes.";
    } else if (/UnexpectedType/i.test(text)) {
      explanation =
        "An argument does not match the type the called function expects.";
      action =
        "Compare each argument's type with the contract interface (for example i128 versus u32) and rebuild the envelope.";
    } else if (missingSymbol) {
      explanation = `The function "${missingSymbol}" does not exist on the called contract.`;
      action = "Check the function name and the contract interface.";
    } else if (hostMessage) {
      explanation = `The host could not complete this invocation: "${hostMessage}".`;
    }
  }
  return { category, rawCode: error, explanation, action, evidence };
}
function eventMessage(eventEvidence: readonly string[]): string | undefined {
  for (const item of eventEvidence) {
    try {
      const { data } = JSON.parse(item) as { data?: unknown };
      const first = Array.isArray(data) ? data[0] : data;
      if (typeof first === "string" && first) return first;
    } catch {
      // Evidence entries that are not JSON carry no message.
    }
  }
  return undefined;
}
export function explainSimulationError(error: string) {
  const diagnostic = diagnose(error);
  return `${diagnostic.explanation} ${diagnostic.action}`;
}
function jsonSafe(value: unknown): DebugJson {
  if (value === null || value === undefined) return null;
  if (typeof value === "bigint") return value.toString();
  if (
    typeof value === "string" ||
    typeof value === "boolean" ||
    typeof value === "number"
  )
    return value;
  if (value instanceof Uint8Array)
    return { encoding: "base64", value: Buffer.from(value).toString("base64") };
  if (Array.isArray(value)) return value.map(jsonSafe);
  if (value instanceof Map)
    return {
      entries: [...value].map(([key, item]) => [jsonSafe(key), jsonSafe(item)]),
    };
  if (typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, jsonSafe(item)]),
    );
  return String(value);
}
function decodeArgument(value: xdr.ScVal): DebugJson {
  try {
    if (value.type === "scvMap")
      return {
        entries: (value.map ?? []).map(({ key, val }) => [
          decodeArgument(key),
          decodeArgument(val),
        ]),
      };
    if (value.type === "scvVec") return value.vec?.map(decodeArgument) ?? null;
    return jsonSafe(scValToNative(value));
  } catch {
    return {
      unavailableReason: "This ScVal could not be decoded.",
      xdr: value.toXdr("base64"),
    };
  }
}
function invocation(value: xdr.SorobanAuthorizedInvocation): DebugInvocation {
  const fn = value.function;
  return {
    contract:
      fn.type === "sorobanAuthorizedFunctionTypeContractFn"
        ? Address.fromScAddress(fn.contractFn.contractAddress).toString()
        : null,
    function:
      fn.type === "sorobanAuthorizedFunctionTypeContractFn"
        ? fn.contractFn.functionName.toString()
        : fn.type,
    arguments:
      fn.type === "sorobanAuthorizedFunctionTypeContractFn"
        ? fn.contractFn.args.map(decodeArgument)
        : [],
    xdr: value.toXdr("base64"),
    children: value.subInvocations.map(invocation),
  };
}
function authorization(
  entry: xdr.SorobanAuthorizationEntry,
  sourceAccount: string,
  origin: DebugOrigin,
  mode: DebugAuthMode | null,
  successful: boolean,
  nonceCreations: xdr.LedgerEntry[],
): DebugAuthorization {
  const credential = entry.credentials;
  const addressCredential =
    credential.type === "sorobanCredentialsAddress"
      ? credential.address
      : credential.type === "sorobanCredentialsAddressV2"
        ? credential.addressV2
        : credential.type === "sorobanCredentialsAddressWithDelegates"
          ? credential.addressWithDelegates.addressCredentials
          : null;
  const address = addressCredential
    ? Address.fromScAddress(addressCredential.address).toString()
    : credential.type === "sorobanCredentialsSourceAccount"
      ? sourceAccount
      : null;
  const emptySignature =
    addressCredential?.signature.type === "scvVoid" ||
    (addressCredential?.signature.type === "scvVec" &&
      !addressCredential.signature.vec?.length);
  const enforced = mode === "enforce" || origin === "history";
  let status: DebugAuthorization["status"] = "unavailable";
  let evidence =
    "No individual credential validation is established by this report.";
  // Authentication is lazy: a successful invocation may carry unused auth.
  // A newly created address+nonce entry is the host side effect after it has
  // authenticated this credential. Merely listing a nonce in a footprint is
  // insufficient. Recording mode also creates nonces, so it is excluded.
  const consumedNonce =
    addressCredential &&
    nonceCreations.find(
      ({ data }) =>
        data.type === "contractData" &&
        data.contractData.durability.name === "temporary" &&
        data.contractData.key.type === "scvLedgerKeyNonce" &&
        data.contractData.key.nonceKey.nonce === addressCredential.nonce &&
        data.contractData.contract.toXdr("base64") ===
          addressCredential.address.toXdr("base64"),
    );
  if (
    addressCredential &&
    successful &&
    enforced &&
    consumedNonce &&
    credential.type !== "sorobanCredentialsAddressWithDelegates" &&
    (!emptySignature || address?.startsWith("C"))
  ) {
    status = "signed";
    evidence = address?.startsWith("C")
      ? "The successful enforced execution created this contract address's nonce after contract authorization validation. This is not an Ed25519 envelope-signature claim."
      : "The successful enforced execution created this address credential's nonce after account authentication. This does not establish a separate envelope signature.";
  } else if (
    address?.startsWith("G") &&
    addressCredential &&
    emptySignature &&
    credential.type !== "sorobanCredentialsAddressWithDelegates"
  ) {
    status = "missing_signature";
    evidence =
      "This address credential has an empty signature payload; recording authorizations does not validate a signature.";
  } else if (credential.type === "sorobanCredentialsSourceAccount") {
    evidence =
      origin === "history" && successful
        ? "Authorization uses the transaction source account. The network accepted the envelope, but no separate Soroban address signature is required."
        : "Authorization uses the transaction source account. Simulation does not establish its envelope-signature threshold.";
  } else if (mode !== "enforce" && origin === "simulation") {
    evidence =
      "Authorization was recorded without enforcement; signature validity is unavailable.";
  }
  return {
    address,
    credential: credential.type,
    status,
    validationScope: status === "signed" ? origin : "unverified",
    evidence,
    signatureExpirationLedger:
      addressCredential?.signatureExpirationLedger ?? null,
    validationEvidence:
      status === "signed" && consumedNonce
        ? {
            source:
              origin === "history"
                ? "result_meta_created_nonce"
                : "simulation_state_changes_created_nonce",
            nonceEntryXdr: consumedNonce.toXdr("base64"),
          }
        : null,
    invocation: invocation(entry.rootInvocation),
    xdr: entry.toXdr("base64"),
  };
}
function callsFromEvents(events: xdr.DiagnosticEvent[]): DebugReport["calls"] {
  const nodes: DebugCall[] = [];
  const stack: DebugCall[] = [];
  let sequenceOnly = false;
  // Host wire format: https://github.com/stellar/rs-soroban-env/blob/v25.0.1/soroban-env-host/src/events/diagnostic.rs
  for (const [order, diagnostic] of events.entries()) {
    const event = diagnostic.event;
    if (event.type.name !== "diagnostic" || event.body.type !== "v0") continue;
    const { topics, data } = event.body.v0;
    const tag = topics[0]?.type === "scvSymbol" ? topics[0].sym.toString() : "";
    if (
      tag === "fn_call" &&
      topics[1]?.type === "scvBytes" &&
      topics[1].bytes.value.length === 32 &&
      topics[2]?.type === "scvSymbol"
    ) {
      const contract = StrKey.encodeContract(topics[1].bytes.value);
      const caller = event.contractId
        ? StrKey.encodeContract(event.contractId.value)
        : null;
      const previous = stack.at(-1);
      const parent = previous && caller === previous.contract ? previous : null;
      if (caller && !parent) {
        sequenceOnly = true;
        stack.length = 0;
      }
      if (!caller) stack.length = 0;
      const node: DebugCall = {
        id: `call-${order}`,
        order,
        contract,
        function: topics[2].sym.toString(),
        parentId: parent?.id ?? null,
        children: [],
        arguments: decodeArgument(data),
        argumentsNote:
          "Diagnostic data preserves the host argument packing; a single vector argument and multiple packed arguments may be ambiguous.",
        xdr: diagnostic.toXdr("base64"),
        successful: diagnostic.inSuccessfulContractCall,
        returned: false,
      };
      parent?.children.push(node.id);
      nodes.push(node);
      stack.push(node);
    } else if (tag === "fn_return") {
      const top = stack.at(-1);
      const fn =
        topics[1]?.type === "scvSymbol" ? topics[1].sym.toString() : null;
      const contract = event.contractId
        ? StrKey.encodeContract(event.contractId.value)
        : null;
      if (top && top.contract === contract && top.function === fn) {
        top.returned = true;
        stack.pop();
      } else {
        sequenceOnly = true;
        stack.length = 0;
      }
    }
  }
  return {
    mode: nodes.length ? (sequenceOnly ? "sequence" : "tree") : "unavailable",
    nodes,
    unavailableReason: !nodes.length
      ? "The provider returned no decodable fn_call diagnostics. Authorization trees are not execution traces."
      : sequenceOnly
        ? "The diagnostic stream is partial; only caller relationships backed by observed events are retained."
        : null,
  };
}
function missingMetric(
  unit: DebugMetric["unit"],
  meaning: DebugMetric["meaning"],
  reason: string,
): DebugMetric {
  return {
    value: null,
    unit,
    meaning,
    source: "unavailable",
    unavailableReason: reason,
  };
}
function metric(
  value: number | string,
  unit: DebugMetric["unit"],
  meaning: DebugMetric["meaning"],
  source: string,
): DebugMetric {
  return { value, unit, meaning, source, unavailableReason: null };
}
// The host emits `core_metrics` diagnostic events with measured usage
// (e.g. cpu_insn, mem_byte) when diagnostics are enabled for the transaction.
function coreMetric(events: xdr.DiagnosticEvent[], name: string) {
  for (const { event } of events) {
    if (event.type.name !== "diagnostic" || event.body.type !== "v0") continue;
    const { topics, data } = event.body.v0;
    if (
      topics.length === 2 &&
      topics[0]?.type === "scvSymbol" &&
      topics[0].sym.toString() === "core_metrics" &&
      topics[1]?.type === "scvSymbol" &&
      topics[1].sym.toString() === name &&
      data.type === "scvU64"
    )
      return String(data.u64);
  }
  return null;
}
function resources(
  data: xdr.SorobanTransactionData | null,
  resourceFee: string | null,
  envelopeFee: string,
  inputData: xdr.SorobanTransactionData | null,
  events: xdr.DiagnosticEvent[] = [],
  feeCharged: string | null = null,
): DebugReport["resources"] {
  // XDR defines inclusionFee = tx.fee - resourceFee. Neither is actual resource consumption.
  const inclusion = BigInt(envelopeFee) - (inputData?.resourceFee ?? 0n);
  const validInclusion = inclusion >= 0n;
  const cpuMeasured = coreMetric(events, "cpu_insn");
  const ramMeasured = coreMetric(events, "mem_byte");
  // A recorded transaction carries its declared resource fee in its Soroban
  // data even when the RPC returns no simulation estimate.
  const declaredResource =
    resourceFee === null && feeCharged !== null && inputData
      ? inputData.resourceFee.toString()
      : null;
  return {
    cpu: data
      ? metric(
          data.resources.instructions,
          "instructions",
          "budget",
          "soroban_transaction_data",
        )
      : missingMetric(
          "instructions",
          "budget",
          "No Soroban instruction budget was returned.",
        ),
    cpuConsumed:
      cpuMeasured !== null
        ? metric(
            Number(cpuMeasured),
            "instructions",
            "consumed",
            "core_metrics_event",
          )
        : missingMetric(
            "instructions",
            "consumed",
            "This provider response does not expose measured CPU consumption.",
          ),
    ram:
      ramMeasured !== null
        ? metric(Number(ramMeasured), "bytes", "consumed", "core_metrics_event")
        : missingMetric(
            "bytes",
            "consumed",
            "This provider response does not expose measured RAM consumption or a comparable limit.",
          ),
    diskRead: data
      ? metric(
          data.resources.diskReadBytes,
          "bytes",
          "budget",
          "soroban_transaction_data",
        )
      : missingMetric("bytes", "budget", "No disk-read budget was returned."),
    write: data
      ? metric(
          data.resources.writeBytes,
          "bytes",
          "budget",
          "soroban_transaction_data",
        )
      : missingMetric("bytes", "budget", "No write budget was returned."),
    fees: {
      inclusion: validInclusion
        ? metric(
            inclusion.toString(),
            "stroops",
            "budget",
            "envelope_declared_fee",
          )
        : missingMetric(
            "stroops",
            "budget",
            "The envelope fee is smaller than its resource allocation.",
          ),
      resource:
        declaredResource !== null
          ? metric(
              declaredResource,
              "stroops",
              "budget",
              "soroban_transaction_data",
            )
          : resourceFee === null
            ? missingMetric(
                "stroops",
                "estimate",
                "No resource-fee estimate was returned.",
              )
            : metric(
                resourceFee,
                "stroops",
                "estimate",
                "rpc_min_resource_fee",
              ),
      total:
        feeCharged !== null
          ? metric(feeCharged, "stroops", "consumed", "result_fee_charged")
          : resourceFee === null || !validInclusion
            ? missingMetric(
                "stroops",
                "estimate",
                "A complete fee estimate needs resource and inclusion amounts.",
              )
            : metric(
                (BigInt(resourceFee) + inclusion).toString(),
                "stroops",
                "estimate",
                "inclusion_budget_plus_resource_estimate",
              ),
    },
  };
}
function footprint(
  data: xdr.SorobanTransactionData | null,
): DebugReport["footprint"] {
  const key = (value: xdr.LedgerKey): DebugFootprintKey => ({
    xdr: value.toXdr("base64"),
    decoded: value.toJson(),
    serializedBytes: value.toXdr().length,
  });
  const readOnly = data?.resources.footprint.readOnly.map(key) ?? [];
  const readWrite = data?.resources.footprint.readWrite.map(key) ?? [];
  const keys = [...readOnly, ...readWrite];
  return {
    readOnly,
    readWrite,
    count: data ? keys.length : null,
    serializedBytes: data
      ? keys.reduce((sum, entry) => sum + entry.serializedBytes, 0)
      : null,
    measurement:
      "Sum of serialized ledger-key XDR bytes, excluding vector framing. This is not ledger-entry size or rent weight.",
    source: "soroban_transaction_data",
    unavailableReason: data
      ? null
      : "No Soroban footprint was returned; empty lists do not imply zero accessed keys.",
  };
}
function parseTransaction(network: PulseNetwork, value: string) {
  inspectEnvelope(value);
  try {
    return TransactionBuilder.fromXDR(
      value.trim(),
      network === "testnet" ? Networks.TESTNET : Networks.PUBLIC,
    );
  } catch {
    throw new DebugInputError(
      "The envelope could not be interpreted as a supported Stellar transaction.",
    );
  }
}
function innerTransaction(network: PulseNetwork, value: string) {
  const parsed = parseTransaction(network, value);
  return "innerTransaction" in parsed ? parsed.innerTransaction : parsed;
}
function transactionData(
  tx: ReturnType<typeof innerTransaction>,
): xdr.SorobanTransactionData | null {
  const envelope = tx.toEnvelope();
  return envelope.type === "envelopeTypeTx" &&
    envelope.v1.tx.ext.type === "sorobanData"
    ? envelope.v1.tx.ext.sorobanData
    : null;
}
function buildReport(
  network: PulseNetwork,
  origin: DebugOrigin,
  value: string,
  observedLedger: number,
  error: string | null,
  authMode: DebugAuthMode | null,
  auth: xdr.SorobanAuthorizationEntry[],
  events: xdr.DiagnosticEvent[],
  data: xdr.SorobanTransactionData | null,
  resourceFee: string | null,
  nonceCreations: xdr.LedgerEntry[] = [],
  feeCharged: string | null = null,
): DebugReport {
  const tx = innerTransaction(network, value);
  const diagnostic = diagnose(error, events);
  const credentialKey = (entry: xdr.SorobanAuthorizationEntry) => {
    const credential = entry.credentials;
    const data =
      credential.type === "sorobanCredentialsAddress"
        ? credential.address
        : credential.type === "sorobanCredentialsAddressV2"
          ? credential.addressV2
          : null;
    return data ? `${data.address.toXdr("base64")}:${data.nonce}` : null;
  };
  const entries = auth.map((entry) => {
    const key = credentialKey(entry);
    return authorization(
      entry,
      tx.operations[0]?.source ?? tx.source,
      origin,
      authMode,
      error === null,
      key !== null &&
        auth.filter((candidate) => credentialKey(candidate) === key).length ===
          1
        ? nonceCreations
        : [],
    );
  });
  return {
    network,
    origin,
    observedLedger,
    outcome: error === null ? "success" : "failed",
    error,
    explanation:
      origin === "simulation" && error === null
        ? "The invocation simulated successfully against the current ledger. This does not submit a transaction."
        : `${diagnostic.explanation} ${diagnostic.action}`,
    diagnostic,
    authMode,
    authorizations: {
      entries,
      unavailableReason: entries.length
        ? null
        : "No authorization entries are available; absence does not establish that no authorization is required.",
    },
    envelopeSignatures: {
      count: tx.signatures.length,
      validation:
        origin === "history" && error === null
          ? "network_accepted"
          : "unavailable",
      evidence:
        origin === "history" && error === null
          ? "The network accepted the inner transaction envelope's authorization thresholds. This is distinct from Soroban address credentials."
          : "Signature bytes in the inner transaction envelope are not validated by this simulation report.",
    },
    calls: callsFromEvents(events),
    footprint: footprint(data),
    resources: resources(
      data,
      resourceFee,
      tx.fee,
      transactionData(tx),
      events,
      feeCharged,
    ),
    authorization: auth.map((entry) => entry.toJson()),
    diagnosticEvents: events.map((event) => event.toJson()),
    transactionData: data?.toJson() ?? null,
    minResourceFee: resourceFee,
    envelope: inspectEnvelope(value),
    envelopeXdr: value.trim(),
  };
}
export async function simulateEnvelope(
  network: PulseNetwork,
  server: Pick<rpc.Server, "simulateTransaction">,
  value: string,
  options: { authMode?: DebugAuthMode } = {},
): Promise<DebugReport> {
  const tx = parseTransaction(network, value);
  if (
    !("operations" in tx) ||
    tx.operations.length !== 1 ||
    tx.operations[0]?.type !== "invokeHostFunction"
  )
    throw new DebugInputError(
      "Simulation supports one InvokeHostFunction operation.",
      "operation_not_supported",
    );
  const authMode = options.authMode ?? "enforce";
  if (!["enforce", "record", "record_allow_nonroot"].includes(authMode))
    throw new DebugInputError(
      "Choose enforce, record or record_allow_nonroot.",
      "invalid_auth_mode",
    );
  const inputAuth = tx.operations[0].auth ?? [];
  if (authMode !== "enforce" && inputAuth.length)
    throw new DebugInputError(
      "Recording mode requires an invocation without authorization entries.",
      "invalid_auth_mode",
    );
  let result: rpc.Api.SimulateTransactionResponse;
  // https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/simulateTransaction
  try {
    result = await server.simulateTransaction(tx, undefined, authMode);
  } catch {
    throw new DebugQueryError(
      "The Stellar RPC is unavailable. Check the network endpoint and try again.",
      "rpc_unavailable",
    );
  }
  const success = rpc.Api.isSimulationSuccess(result) ? result : null;
  const failure = rpc.Api.isSimulationError(result) ? result : null;
  const restore = rpc.Api.isSimulationRestore(result)
    ? result.restorePreamble
    : null;
  const report = buildReport(
    network,
    "simulation",
    value,
    result.latestLedger,
    failure?.error ?? null,
    authMode,
    authMode === "enforce" ? inputAuth : (success?.result?.auth ?? []),
    result.events ?? [],
    success?.transactionData.build() ?? null,
    success?.minResourceFee ?? null,
    success?.stateChanges?.flatMap((change) =>
      !change.before && change.after ? [change.after] : [],
    ) ?? [],
  );
  if (restore) {
    report.restoration = {
      required: true,
      evidence:
        "The RPC returned restorePreamble: execution was simulated as if archived entries were restored. No restoration or transaction was submitted.",
      preamble: {
        minResourceFee: restore.minResourceFee,
        transactionData: restore.transactionData.build().toJson(),
      },
    };
    report.diagnostic = {
      category: "storage",
      storageCause: "archived",
      rawCode: null,
      explanation:
        "The invocation simulated successfully as if archived entries were restored. The RPC requires a separate restoration before submission.",
      action:
        "Review the restoration preamble before submission. Restoration is outside this debugger's M1 operations.",
      evidence: [
        "The provider returned restorePreamble; this is a submission prerequisite, not a HostError.",
      ],
    };
    report.explanation = `${report.diagnostic.explanation} ${report.diagnostic.action}`;
  }
  return report;
}
export async function getTransactionByHash(
  network: PulseNetwork,
  server: Pick<rpc.Server, "getTransaction">,
  hash: string,
): Promise<DebugReport> {
  if (!/^[a-fA-F0-9]{64}$/.test(hash))
    throw new DebugInputError(
      "Enter a transaction hash with 64 hexadecimal characters.",
      "invalid_hash",
    );
  let response: rpc.Api.GetTransactionResponse;
  // Historical lookup is intentionally separate from simulateEnvelope; no automatic resimulation.
  try {
    response = await server.getTransaction(hash.toLowerCase());
  } catch {
    throw new DebugQueryError(
      "The Stellar RPC is unavailable. Check the network endpoint and try again.",
      "rpc_unavailable",
    );
  }
  if (response.status === rpc.Api.GetTransactionStatus.NOT_FOUND)
    throw new DebugQueryError(
      "The RPC did not find this transaction in its retained history. Check the network or paste its XDR.",
      "transaction_unavailable",
      {
        network,
        hash: hash.toLowerCase(),
        latestLedger: response.latestLedger,
        oldestLedger: response.oldestLedger,
      },
    );
  const value = response.envelopeXdr.toXdr("base64");
  const tx = innerTransaction(network, value);
  const auth = tx.operations.flatMap((operation) =>
    operation.type === "invokeHostFunction" ? (operation.auth ?? []) : [],
  );
  const data = transactionData(tx);
  const error =
    response.status === rpc.Api.GetTransactionStatus.FAILED
      ? JSON.stringify(response.resultXdr.toJson())
      : null;
  const report = buildReport(
    network,
    "history",
    value,
    response.ledger,
    error,
    null,
    auth,
    response.diagnosticEventsXdr ??
      (response.resultMetaXdr.type === "v4"
        ? response.resultMetaXdr.v4.diagnosticEvents
        : response.resultMetaXdr.type === "v3"
          ? (response.resultMetaXdr.v3.sorobanMeta?.diagnosticEvents ?? [])
          : []),
    data,
    null,
    response.resultMetaXdr.type === "v3" || response.resultMetaXdr.type === "v4"
      ? response.resultMetaXdr.value.operations.flatMap((operation) =>
          operation.changes.flatMap((change) =>
            change.type === "ledgerEntryCreated" ? [change.created] : [],
          ),
        )
      : [],
    String(response.resultXdr.feeCharged),
  );
  return {
    ...report,
    hash: hash.toLowerCase(),
    recordedStatus: response.status,
    latestLedger: response.latestLedger,
    resultXdr: response.resultXdr.toXdr("base64"),
    result: response.resultXdr.toJson(),
  };
}
