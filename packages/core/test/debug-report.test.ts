import test from "node:test";
import assert from "node:assert/strict";
import {
  Account,
  Address,
  Networks,
  Operation,
  SorobanDataBuilder,
  StrKey,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  xdr,
} from "@stellar/stellar-sdk";
import {
  DebugInputError,
  DebugQueryError,
  getTransactionByHash,
  inspectEnvelope,
  simulateEnvelope,
} from "../src/index.ts";

const account = StrKey.encodeEd25519PublicKey(new Uint8Array(32).fill(1));
const otherAccount = StrKey.encodeEd25519PublicKey(new Uint8Array(32).fill(2));
const contract = StrKey.encodeContract(new Uint8Array(32).fill(3));
const childContract = StrKey.encodeContract(new Uint8Array(32).fill(4));
const hash = "a".repeat(64);
const invocation = new xdr.SorobanAuthorizedInvocation({
  function:
    xdr.SorobanAuthorizedFunction.sorobanAuthorizedFunctionTypeContractFn(
      new xdr.InvokeContractArgs({
        contractAddress: new Address(contract).toScAddress(),
        functionName: "run",
        args: [nativeToScVal(9n, { type: "i128" })],
      }),
    ),
  subInvocations: [
    new xdr.SorobanAuthorizedInvocation({
      function:
        xdr.SorobanAuthorizedFunction.sorobanAuthorizedFunctionTypeContractFn(
          new xdr.InvokeContractArgs({
            contractAddress: new Address(childContract).toScAddress(),
            functionName: "nested",
            args: [],
          }),
        ),
      subInvocations: [],
    }),
  ],
});
function auth(
  address = otherAccount,
  nonce = 42n,
  signature: xdr.ScVal = xdr.ScVal.scvVoid(),
) {
  return new xdr.SorobanAuthorizationEntry({
    credentials: xdr.SorobanCredentials.sorobanCredentialsAddress(
      new xdr.SorobanAddressCredentials({
        address: new Address(address).toScAddress(),
        nonce,
        signatureExpirationLedger: 110,
        signature,
      }),
    ),
    rootInvocation: invocation,
  });
}
const signature = xdr.ScVal.scvVec([
  xdr.ScVal.scvBytes(new Uint8Array(64).fill(7)),
]);
function envelope(
  entries: xdr.SorobanAuthorizationEntry[] = [],
  data?: SorobanDataBuilder,
) {
  const builder = new TransactionBuilder(new Account(account, "0"), {
    fee: "100",
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(
      Operation.invokeHostFunction({
        func: xdr.HostFunction.hostFunctionTypeInvokeContract(
          new xdr.InvokeContractArgs({
            contractAddress: new Address(contract).toScAddress(),
            functionName: "run",
            args: [],
          }),
        ),
        auth: entries,
      }),
    )
    .setTimeout(0);
  if (data) builder.setSorobanData(data.build());
  return builder.build().toXDR();
}
const readOnly = xdr.LedgerKey.contractCode(
  new xdr.LedgerKeyContractCode({ hash: new Uint8Array(32).fill(5) }),
);
const readWrite = xdr.LedgerKey.contractData(
  new xdr.LedgerKeyContractData({
    contract: new Address(contract).toScAddress(),
    key: xdr.ScVal.scvLedgerKeyContractInstance(),
    durability: xdr.ContractDataDurability.persistent,
  }),
);
function data() {
  return new SorobanDataBuilder()
    .setReadOnly([readOnly])
    .setReadWrite([readWrite])
    .setResources(200000, 80, 100)
    .setResourceFee(1000);
}
function nonceEntry(address = otherAccount, nonce = 42n) {
  return new xdr.LedgerEntry({
    lastModifiedLedgerSeq: 100,
    ext: xdr.LedgerEntryExt.v0(),
    data: xdr.LedgerEntryData.contractData(
      new xdr.ContractDataEntry({
        ext: xdr.ExtensionPoint.v0(),
        contract: new Address(address).toScAddress(),
        key: xdr.ScVal.scvLedgerKeyNonce(new xdr.ScNonceKey({ nonce })),
        durability: xdr.ContractDataDurability.temporary,
        val: xdr.ScVal.scvVoid(),
      }),
    ),
  });
}
function success(
  overrides: Partial<rpc.Api.SimulateTransactionSuccessResponse> = {},
): rpc.Api.SimulateTransactionSuccessResponse {
  return {
    id: "fixture",
    _parsed: true,
    latestLedger: 100,
    events: [],
    transactionData: data(),
    minResourceFee: "9007199254740993000",
    result: { auth: [], retval: xdr.ScVal.scvVoid() },
    ...overrides,
  };
}
function failure(
  error: string,
  events: xdr.DiagnosticEvent[] = [],
): rpc.Api.SimulateTransactionErrorResponse {
  return { id: "fixture", _parsed: true, latestLedger: 101, events, error };
}
function event(
  topics: xdr.ScVal[],
  value: xdr.ScVal = xdr.ScVal.scvVoid(),
  caller: string | null = null,
  successful = true,
) {
  return new xdr.DiagnosticEvent({
    inSuccessfulContractCall: successful,
    event: new xdr.ContractEvent({
      ext: xdr.ExtensionPoint.v0(),
      contractId: caller
        ? new xdr.ContractId(StrKey.decodeContract(caller))
        : null,
      type: xdr.ContractEventType.diagnostic,
      body: xdr.ContractEventBody.v0(
        new xdr.ContractEventV0({ topics, data: value }),
      ),
    }),
  });
}
function call(
  target: string,
  name: string,
  caller: string | null,
  args = xdr.ScVal.scvVec([]),
) {
  return event(
    [
      xdr.ScVal.scvSymbol("fn_call"),
      xdr.ScVal.scvBytes(StrKey.decodeContract(target)),
      xdr.ScVal.scvSymbol(name),
    ],
    args,
    caller,
  );
}
function returned(target: string, name: string) {
  return event(
    [xdr.ScVal.scvSymbol("fn_return"), xdr.ScVal.scvSymbol(name)],
    xdr.ScVal.scvVoid(),
    target,
  );
}
async function simulate(
  response: rpc.Api.SimulateTransactionResponse,
  value = envelope(),
  mode: "enforce" | "record" | "record_allow_nonroot" = "enforce",
) {
  return simulateEnvelope(
    "testnet",
    {
      simulateTransaction: async (_tx, _resources, authMode) => {
        assert.equal(authMode, mode);
        return response;
      },
    },
    value,
    { authMode: mode },
  );
}

test("successful report preserves RO/RW XDR bytes, exact fees and budget units without inventing consumption", async () => {
  const report = await simulate(success(), envelope([], data()));
  assert.equal(report.origin, "simulation");
  assert.equal(report.observedLedger, 100);
  assert.equal(report.outcome, "success");
  assert.equal(report.footprint.count, 2);
  assert.equal(
    report.footprint.serializedBytes,
    readOnly.toXdr().length + readWrite.toXdr().length,
  );
  assert.equal(report.footprint.readOnly[0]?.xdr, readOnly.toXdr("base64"));
  assert.equal(report.footprint.readWrite[0]?.xdr, readWrite.toXdr("base64"));
  assert.match(report.footprint.measurement, /not.*rent/);
  assert.deepEqual(
    [
      report.resources.cpu.value,
      report.resources.cpu.meaning,
      report.resources.cpu.unit,
    ],
    [200000, "budget", "instructions"],
  );
  assert.equal(report.resources.cpuConsumed.value, null);
  assert.equal(report.resources.ram.value, null);
  assert.ok(report.resources.ram.unavailableReason);
  assert.equal(report.resources.fees.inclusion.value, "100");
  assert.equal(report.resources.fees.total.value, "9007199254740993100");
  assert.equal(report.resources.fees.total.unit, "stroops");
  assert.doesNotThrow(() => JSON.stringify(report));
});

test("recorded G/C auth trees preserve required functions but never validate signatures", async () => {
  for (const mode of ["record", "record_allow_nonroot"] as const) {
    const report = await simulate(
      success({
        result: {
          auth: [auth(), auth(childContract, 43n)],
          retval: xdr.ScVal.scvVoid(),
        },
      }),
      envelope(),
      mode,
    );
    const [g, c] = report.authorizations.entries;
    assert.equal(g?.address, otherAccount);
    assert.equal(g?.status, "missing_signature");
    assert.equal(c?.address, childContract);
    assert.equal(c?.status, "unavailable");
    assert.equal(g?.invocation.function, "run");
    assert.equal(g?.invocation.children[0]?.function, "nested");
    assert.equal(g?.invocation.arguments[0], "9");
    assert.equal(report.calls.mode, "unavailable");
    assert.equal(c?.validationEvidence, null);
  }
});

test("enforce success cannot validate unused auth or arbitrary signature bytes", async () => {
  const entries = [
    auth(otherAccount, 42n, signature),
    auth(childContract, 43n, signature),
  ];
  const report = await simulate(success(), envelope(entries));
  assert.deepEqual(
    report.authorizations.entries.map((entry) => entry.status),
    ["unavailable", "unavailable"],
  );
  assert.equal(report.envelopeSignatures.validation, "unavailable");
});

test("enforced address-specific nonce creation validates G and C in this simulation only", async () => {
  for (const address of [otherAccount, childContract]) {
    const created = nonceEntry(address);
    const report = await simulate(
      success({
        stateChanges: [
          { type: 1, key: readWrite, before: null, after: created },
        ],
      }),
      envelope([
        auth(
          address,
          42n,
          address === childContract ? xdr.ScVal.scvVoid() : signature,
        ),
      ]),
    );
    const entry = report.authorizations.entries[0];
    assert.equal(entry?.status, "signed");
    assert.equal(entry?.validationScope, "simulation");
    assert.equal(
      entry?.validationEvidence?.nonceEntryXdr,
      created.toXdr("base64"),
    );
    assert.match(
      entry?.evidence ?? "",
      address === childContract
        ? /contract authorization/
        : /account authentication/,
    );
  }
});

test("recorded nonce writes, mismatched nonces and ambiguous duplicate credentials never validate", async () => {
  const created = nonceEntry();
  const stateChanges = [
    { type: 1, key: readWrite, before: null, after: created },
  ];
  const recorded = await simulate(
    success({
      stateChanges,
      result: {
        auth: [auth(otherAccount, 42n, signature)],
        retval: xdr.ScVal.scvVoid(),
      },
    }),
    envelope(),
    "record",
  );
  assert.equal(recorded.authorizations.entries[0]?.status, "unavailable");
  const mismatch = await simulate(
    success({ stateChanges }),
    envelope([auth(otherAccount, 43n, signature)]),
  );
  assert.equal(mismatch.authorizations.entries[0]?.status, "unavailable");
  const duplicate = await simulate(
    success({ stateChanges }),
    envelope([
      auth(otherAccount, 42n, signature),
      auth(otherAccount, 42n, signature),
    ]),
  );
  assert.ok(
    duplicate.authorizations.entries.every(
      (entry) => entry.status === "unavailable",
    ),
  );
});

test("source-account authorization is distinct from Soroban and envelope signatures", async () => {
  const source = new xdr.SorobanAuthorizationEntry({
    credentials: xdr.SorobanCredentials.sorobanCredentialsSourceAccount(),
    rootInvocation: invocation,
  });
  const report = await simulate(success(), envelope([source]));
  assert.equal(report.authorizations.entries[0]?.address, account);
  assert.equal(report.authorizations.entries[0]?.status, "unavailable");
  assert.match(
    report.authorizations.entries[0]?.evidence ?? "",
    /source account/,
  );
});

test("observed nested calls use host caller/return events and preserve complex arguments losslessly", async () => {
  const map = xdr.ScVal.scvMap([
    new xdr.ScMapEntry({
      key: xdr.ScVal.scvBytes(new Uint8Array([1, 2])),
      val: nativeToScVal(9007199254740993n, { type: "i128" }),
    }),
  ]);
  const events = [
    call(contract, "run", null),
    call(childContract, "nested", contract, xdr.ScVal.scvVec([map])),
    returned(childContract, "nested"),
    returned(contract, "run"),
  ];
  const report = await simulate(success({ events }));
  assert.equal(report.calls.mode, "tree");
  assert.equal(report.calls.nodes[1]?.parentId, report.calls.nodes[0]?.id);
  assert.equal(report.calls.nodes[0]?.children[0], report.calls.nodes[1]?.id);
  assert.ok(report.calls.nodes.every((node) => node.returned));
  assert.deepEqual(report.calls.nodes[1]?.arguments, [
    { entries: [[{ encoding: "base64", value: "AQI=" }, "9007199254740993"]] },
  ]);
  assert.equal(report.calls.nodes[1]?.xdr, events[1]?.toXdr("base64"));
});

test("partial diagnostic streams retain order without invented depth", async () => {
  const report = await simulate(
    failure("HostError: Error(Context, InvalidAction)", [
      call(childContract, "nested", contract),
      returned(contract, "wrong"),
    ]),
  );
  assert.equal(report.calls.mode, "sequence");
  assert.equal(report.calls.nodes[0]?.parentId, null);
  assert.ok(report.calls.unavailableReason);
  assert.equal(report.footprint.count, null);
  assert.ok(report.footprint.unavailableReason);
  assert.equal(report.resources.fees.resource.value, null);
});

test("auth, budget, storage and generic HostError keep codes and distinct actions", async () => {
  const cases = [
    ["HostError: Error(Auth, InvalidAction)", "auth"],
    ["HostError: Error(Budget, ExceededLimit)", "budget"],
    ["HostError: Error(Storage, ExceededLimit)", "storage"],
    ["HostError: Error(WasmVm, InvalidAction)", "host"],
    ["unclassified provider failure", "unknown"],
  ];
  for (const [error, category] of cases) {
    const report = await simulate(failure(error!));
    assert.equal(report.outcome, "failed");
    assert.equal(report.diagnostic.category, category);
    assert.equal(report.diagnostic.rawCode, error);
    assert.ok(report.diagnostic.action);
    assert.equal(report.observedLedger, 101);
  }
});

test("host error events refine generic failure and distinguish missing storage from footprint access", async () => {
  const errorEvent = event(
    [
      xdr.ScVal.scvSymbol("error"),
      xdr.ScVal.scvError(
        xdr.ScError.sceStorage(xdr.ScErrorCode.scecExceededLimit),
      ),
    ],
    xdr.ScVal.scvString(
      "trying to access nonce outside of footprint for address",
    ),
    contract,
    false,
  );
  const report = await simulate(
    failure("HostError: Error(Context, InvalidAction)", [errorEvent]),
  );
  assert.equal(report.diagnostic.category, "storage");
  assert.equal(report.diagnostic.storageCause, "outside_footprint");
  assert.equal(report.diagnostic.evidence.length, 2);
  const missing = await simulate(
    failure("HostError: Error(Storage, MissingValue)"),
  );
  assert.equal(missing.diagnostic.storageCause, "missing_entry");
  assert.match(missing.diagnostic.explanation, /does not establish.*archived/);
});

test("host errors explain contract codes, argument types, unknown functions and missing contracts from event messages", async () => {
  const errorEvent = (code: xdr.ScError, data: xdr.ScVal) =>
    event(
      [xdr.ScVal.scvSymbol("error"), xdr.ScVal.scvError(code)],
      data,
      contract,
      false,
    );
  const contractError = await simulate(
    failure("HostError: Error(Contract, #10)", [
      errorEvent(
        xdr.ScError.sceContract(10),
        xdr.ScVal.scvVec([
          xdr.ScVal.scvString("balance is not sufficient to spend"),
          xdr.ScVal.scvI32(5),
        ]),
      ),
    ]),
  );
  assert.equal(contractError.diagnostic.category, "host");
  assert.match(
    contractError.diagnostic.explanation,
    /own error #10: "balance is not sufficient to spend"/,
  );
  const wrongType = await simulate(
    failure("HostError: Error(Value, UnexpectedType)"),
  );
  assert.match(wrongType.diagnostic.explanation, /does not match the type/);
  const unknownFunction = await simulate(
    failure("HostError: Error(Value, InvalidInput)", [
      errorEvent(
        xdr.ScError.sceValue(xdr.ScErrorCode.scecInvalidInput),
        xdr.ScVal.scvVec([
          xdr.ScVal.scvString("symbol not found in slice of strs"),
          xdr.ScVal.scvSymbol("transfr"),
        ]),
      ),
    ]),
  );
  assert.match(
    unknownFunction.diagnostic.explanation,
    /"transfr" does not exist/,
  );
  const missingContract = await simulate(
    failure("HostError: Error(Storage, MissingValue)", [
      errorEvent(
        xdr.ScError.sceStorage(xdr.ScErrorCode.scecMissingValue),
        xdr.ScVal.scvString(
          "trying to get non-existing value for contract instance",
        ),
      ),
    ]),
  );
  assert.equal(missingContract.diagnostic.storageCause, "missing_entry");
  assert.match(
    missingContract.diagnostic.explanation,
    /no instance on this network/,
  );
});

test("restore preamble preserves simulation success and identifies the storage prerequisite without inventing a HostError", async () => {
  const report = await simulate({
    ...success(),
    restorePreamble: { transactionData: data(), minResourceFee: "800" },
  } as rpc.Api.SimulateTransactionRestoreResponse);
  assert.equal(report.outcome, "success");
  assert.equal(report.error, null);
  assert.equal(report.diagnostic.rawCode, null);
  assert.equal(report.diagnostic.category, "storage");
  assert.equal(report.diagnostic.storageCause, "archived");
  assert.equal(report.restoration?.required, true);
  assert.equal(report.resources.cpu.value, 200000);
});

test("invalid XDR, auth mode and unsupported operation never call RPC; network errors use stable code", async () => {
  let calls = 0;
  const server = {
    simulateTransaction: async () => {
      calls++;
      throw new Error("private endpoint details");
    },
  };
  await assert.rejects(
    simulateEnvelope("testnet", server, "broken"),
    (e: unknown) => e instanceof DebugInputError && e.code === "invalid_xdr",
  );
  assert.throws(() => inspectEnvelope(`${envelope()}!`), DebugInputError);
  await assert.rejects(
    simulateEnvelope("testnet", server, envelope(), {
      authMode: "invalid" as "enforce",
    }),
    (e: unknown) =>
      e instanceof DebugInputError && e.code === "invalid_auth_mode",
  );
  await assert.rejects(
    simulateEnvelope("testnet", server, envelope([auth()]), {
      authMode: "record",
    }),
    (e: unknown) =>
      e instanceof DebugInputError && e.code === "invalid_auth_mode",
  );
  assert.equal(calls, 0);
  await assert.rejects(
    simulateEnvelope("testnet", server, envelope()),
    (e: unknown) =>
      e instanceof DebugQueryError &&
      e.code === "rpc_unavailable" &&
      !e.message.includes("private"),
  );
  assert.equal(calls, 1);
});

function history(
  status = rpc.Api.GetTransactionStatus.SUCCESS,
  value = envelope([auth(otherAccount, 42n, signature)]),
  events: xdr.DiagnosticEvent[] = [],
) {
  return {
    status,
    txHash: hash,
    latestLedger: 200,
    latestLedgerCloseTime: 1000,
    oldestLedger: 50,
    oldestLedgerCloseTime: 500,
    ledger: 99,
    createdAt: 900,
    applicationOrder: 1,
    feeBump: false,
    envelopeXdr: xdr.TransactionEnvelope.fromXdr(value, "base64"),
    resultXdr: new xdr.TransactionResult({
      feeCharged: 100n,
      result:
        status === rpc.Api.GetTransactionStatus.SUCCESS
          ? xdr.TransactionResultResult.txSuccess([])
          : xdr.TransactionResultResult.txFailed([]),
      ext: xdr.TransactionResultExt.v0(),
    }),
    resultMetaXdr: xdr.TransactionMeta.v3(
      new xdr.TransactionMetaV3({
        ext: xdr.ExtensionPoint.v0(),
        txChangesBefore: [],
        txChangesAfter: [],
        operations: [
          new xdr.OperationMeta({
            changes: [xdr.LedgerEntryChange.ledgerEntryCreated(nonceEntry())],
          }),
        ],
        sorobanMeta: new xdr.SorobanTransactionMeta({
          ext: xdr.SorobanTransactionMetaExt.v0(),
          events: [],
          returnValue: xdr.ScVal.scvVoid(),
          diagnosticEvents: events,
        }),
      }),
    ),
    events: { contractEventsXdr: [], transactionEventsXdr: [] },
  } as
    | rpc.Api.GetSuccessfulTransactionResponse
    | rpc.Api.GetFailedTransactionResponse;
}

test("history is a ledger-bound recorded report with nonce evidence, never a resimulation", async () => {
  let calls = 0;
  const response = history();
  const report = await getTransactionByHash(
    "mainnet",
    {
      getTransaction: async (requestedHash) => {
        calls++;
        assert.equal(requestedHash, hash);
        return response;
      },
    },
    hash.toUpperCase(),
  );
  assert.equal(calls, 1);
  assert.equal(report.network, "mainnet");
  assert.equal(report.origin, "history");
  assert.equal(report.observedLedger, 99);
  assert.equal(report.latestLedger, 200);
  assert.equal(report.authMode, null);
  assert.equal(report.authorizations.entries[0]?.status, "signed");
  assert.equal(report.authorizations.entries[0]?.validationScope, "history");
  assert.equal(report.envelopeXdr, response.envelopeXdr.toXdr("base64"));
  assert.equal(report.recordedStatus, "SUCCESS");
  // A recorded transaction reports what the network actually charged and
  // (the resource fee comes from its Soroban data when present).
  assert.equal(report.resources.fees.total.value, "100");
  assert.equal(report.resources.fees.total.meaning, "consumed");
  assert.equal(report.resources.fees.total.source, "result_fee_charged");
  assert.doesNotThrow(() => JSON.stringify(report));
});

test("historical failure uses diagnostic events from metadata, never validates auth", async () => {
  const diagnostic = event([
    xdr.ScVal.scvSymbol("error"),
    xdr.ScVal.scvError(
      xdr.ScError.sceBudget(xdr.ScErrorCode.scecExceededLimit),
    ),
  ]);
  const response = history(rpc.Api.GetTransactionStatus.FAILED, envelope(), [
    diagnostic,
  ]);
  const report = await getTransactionByHash(
    "testnet",
    { getTransaction: async () => response },
    hash,
  );
  assert.equal(report.outcome, "failed");
  assert.equal(report.diagnostic.category, "budget");
  assert.equal(report.resultXdr, response.resultXdr.toXdr("base64"));
  assert.equal(report.diagnosticEvents.length, 1);
});

test("hash validation, retained-history misses and RPC errors are distinct query failures", async () => {
  let calls = 0;
  const server = {
    getTransaction: async () => {
      calls++;
      return {
        status: rpc.Api.GetTransactionStatus.NOT_FOUND,
        txHash: hash,
        latestLedger: 200,
        oldestLedger: 50,
        latestLedgerCloseTime: 1000,
        oldestLedgerCloseTime: 500,
      } as rpc.Api.GetMissingTransactionResponse;
    },
  };
  await assert.rejects(
    getTransactionByHash("testnet", server, "wrong"),
    (e: unknown) => e instanceof DebugInputError && e.code === "invalid_hash",
  );
  assert.equal(calls, 0);
  await assert.rejects(
    getTransactionByHash("testnet", server, hash),
    (e: unknown) =>
      e instanceof DebugQueryError &&
      e.code === "transaction_unavailable" &&
      e.details?.oldestLedger === 50,
  );
  await assert.rejects(
    getTransactionByHash(
      "mainnet",
      {
        getTransaction: async () => {
          throw new Error("secret");
        },
      },
      hash,
    ),
    (e: unknown) =>
      e instanceof DebugQueryError &&
      e.code === "rpc_unavailable" &&
      !e.message.includes("secret"),
  );
});
