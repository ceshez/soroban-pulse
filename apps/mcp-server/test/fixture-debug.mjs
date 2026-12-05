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
import { sensitiveSentinel } from "./fixture-rpc.mjs";

export const hash = "a".repeat(64);
const source = StrKey.encodeEd25519PublicKey(Buffer.alloc(32, 1));
const user = StrKey.encodeEd25519PublicKey(Buffer.alloc(32, 2));
const contract = StrKey.encodeContract(Buffer.alloc(32, 3));
const child = StrKey.encodeContract(Buffer.alloc(32, 4));
const invoke = (target, fn, args = [], children = []) =>
  new xdr.SorobanAuthorizedInvocation({
    function:
      xdr.SorobanAuthorizedFunction.sorobanAuthorizedFunctionTypeContractFn(
        new xdr.InvokeContractArgs({
          contractAddress: new Address(target).toScAddress(),
          functionName: fn,
          args,
        }),
      ),
    subInvocations: children,
  });
const invocation = invoke(
  contract,
  "run",
  [nativeToScVal(9n, { type: "i128" })],
  [invoke(child, "nested")],
);
function auth(address, nonce, signed = false) {
  return new xdr.SorobanAuthorizationEntry({
    credentials: xdr.SorobanCredentials.sorobanCredentialsAddress(
      new xdr.SorobanAddressCredentials({
        address: new Address(address).toScAddress(),
        nonce,
        signatureExpirationLedger: 110,
        signature: signed
          ? xdr.ScVal.scvVec([xdr.ScVal.scvBytes(Buffer.alloc(64, 7))])
          : xdr.ScVal.scvVoid(),
      }),
    ),
    rootInvocation: invocation,
  });
}
const codeKey = xdr.LedgerKey.contractCode(
  new xdr.LedgerKeyContractCode({ hash: Buffer.alloc(32, 5) }),
);
const dataKey = xdr.LedgerKey.contractData(
  new xdr.LedgerKeyContractData({
    contract: new Address(contract).toScAddress(),
    key: xdr.ScVal.scvLedgerKeyContractInstance(),
    durability: xdr.ContractDataDurability.persistent,
  }),
);
const data = () =>
  new SorobanDataBuilder()
    .setReadOnly([codeKey])
    .setReadWrite([dataKey])
    .setResources(200000, 80, 100)
    .setResourceFee(1000);
function nonceEntry(address, nonce) {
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
function event(topics, value = xdr.ScVal.scvVoid(), caller = null) {
  return new xdr.DiagnosticEvent({
    inSuccessfulContractCall: true,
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
const call = (target, fn, caller = null, args = xdr.ScVal.scvVec([])) =>
  event(
    [
      xdr.ScVal.scvSymbol("fn_call"),
      xdr.ScVal.scvBytes(StrKey.decodeContract(target)),
      xdr.ScVal.scvSymbol(fn),
    ],
    args,
    caller,
  );
const returned = (target, fn) =>
  event(
    [xdr.ScVal.scvSymbol("fn_return"), xdr.ScVal.scvSymbol(fn)],
    xdr.ScVal.scvVoid(),
    target,
  );
const events = () => [
  call(contract, "run"),
  call(
    child,
    "nested",
    contract,
    xdr.ScVal.scvVec([
      xdr.ScVal.scvMap([
        new xdr.ScMapEntry({
          key: xdr.ScVal.scvBytes(Buffer.from([1, 2])),
          val: nativeToScVal(9007199254740993n, { type: "i128" }),
        }),
      ]),
    ]),
  ),
  returned(child, "nested"),
  returned(contract, "run"),
];

export function debugEnvelope(network, scenario = "full") {
  const entries =
    scenario === "signed"
      ? [auth(user, 42n, true), auth(child, 43n)]
      : scenario === "auth"
        ? [auth(user, 42n)]
        : [];
  const operation =
    scenario === "unsupported"
      ? Operation.bumpSequence({ bumpTo: "1" })
      : Operation.invokeHostFunction({
          func: xdr.HostFunction.hostFunctionTypeInvokeContract(
            new xdr.InvokeContractArgs({
              contractAddress: new Address(contract).toScAddress(),
              functionName: "run",
              args: [],
            }),
          ),
          auth: entries,
        });
  return new TransactionBuilder(new Account(source, "0"), {
    fee: "100",
    networkPassphrase:
      network === "testnet" ? Networks.TESTNET : Networks.PUBLIC,
  })
    .addOperation(operation)
    .setSorobanData(data().build())
    .setTimeout(0)
    .build()
    .toXDR();
}

export function fixtureDebugRpc(scenario = "full", network = "testnet") {
  return {
    async simulateTransaction(_tx, _resources, mode) {
      if (scenario.startsWith("history"))
        throw new Error("History must never resimulate");
      if (scenario === "rpc_error")
        throw new Error(`https://user:${sensitiveSentinel}@private.invalid`);
      if (["auth", "budget", "storage", "partial"].includes(scenario))
        return {
          id: "fixture",
          _parsed: true,
          latestLedger: 101,
          error:
            scenario === "auth"
              ? "HostError: Error(Auth, InvalidAction)"
              : scenario === "budget"
                ? "HostError: Error(Budget, ExceededLimit)"
                : scenario === "storage"
                  ? "HostError: Error(Storage, MissingValue)"
                  : "HostError: Error(Context, InvalidAction)",
          events:
            scenario === "partial" ? [call(child, "nested", contract)] : [],
        };
      return {
        id: "fixture",
        _parsed: true,
        latestLedger: 100,
        events: events(),
        transactionData: data(),
        minResourceFee: "9007199254740993000",
        result: {
          auth: mode === "enforce" ? [] : [auth(user, 42n), auth(child, 43n)],
          retval: xdr.ScVal.scvVoid(),
        },
        ...(scenario === "signed"
          ? {
              stateChanges: [
                {
                  type: 1,
                  key: dataKey,
                  before: null,
                  after: nonceEntry(user, 42n),
                },
                {
                  type: 1,
                  key: dataKey,
                  before: null,
                  after: nonceEntry(child, 43n),
                },
              ],
            }
          : {}),
        ...(scenario === "restore"
          ? {
              restorePreamble: {
                transactionData: data(),
                minResourceFee: "2000",
              },
            }
          : {}),
      };
    },
    async getTransaction() {
      if (scenario === "rpc_error") throw new Error(sensitiveSentinel);
      if (scenario === "history_missing")
        return {
          status: rpc.Api.GetTransactionStatus.NOT_FOUND,
          txHash: hash,
          latestLedger: 200,
          oldestLedger: 50,
          latestLedgerCloseTime: 1000,
          oldestLedgerCloseTime: 500,
        };
      const failed = scenario === "history_failed";
      const value = debugEnvelope(network, "signed");
      return {
        status: failed
          ? rpc.Api.GetTransactionStatus.FAILED
          : rpc.Api.GetTransactionStatus.SUCCESS,
        txHash: hash,
        latestLedger: 200,
        oldestLedger: 50,
        latestLedgerCloseTime: 1000,
        oldestLedgerCloseTime: 500,
        ledger: 99,
        createdAt: 900,
        applicationOrder: 1,
        feeBump: false,
        envelopeXdr: xdr.TransactionEnvelope.fromXdr(value, "base64"),
        resultXdr: new xdr.TransactionResult({
          feeCharged: 100n,
          result: failed
            ? xdr.TransactionResultResult.txFailed([])
            : xdr.TransactionResultResult.txSuccess([]),
          ext: xdr.TransactionResultExt.v0(),
        }),
        resultMetaXdr: xdr.TransactionMeta.v3(
          new xdr.TransactionMetaV3({
            ext: xdr.ExtensionPoint.v0(),
            txChangesBefore: [],
            txChangesAfter: [],
            operations: [
              new xdr.OperationMeta({
                changes: [
                  xdr.LedgerEntryChange.ledgerEntryCreated(
                    nonceEntry(user, 42n),
                  ),
                  xdr.LedgerEntryChange.ledgerEntryCreated(
                    nonceEntry(child, 43n),
                  ),
                ],
              }),
            ],
            sorobanMeta: new xdr.SorobanTransactionMeta({
              ext: xdr.SorobanTransactionMetaExt.v0(),
              events: [],
              returnValue: xdr.ScVal.scvVoid(),
              diagnosticEvents: failed
                ? [
                    event([
                      xdr.ScVal.scvSymbol("error"),
                      xdr.ScVal.scvError(
                        xdr.ScError.sceBudget(
                          xdr.ScErrorCode.scecExceededLimit,
                        ),
                      ),
                    ]),
                  ]
                : events(),
            }),
          }),
        ),
        events: { contractEventsXdr: [], transactionEventsXdr: [] },
      };
    },
  };
}
