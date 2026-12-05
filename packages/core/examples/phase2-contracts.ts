import type {
  AlertDeliveryResult,
  AlertSink,
  ActivitySource,
  ContractSpecResolver,
  DecodedContractEvent,
  EventDecoder,
  EventIndex,
  EventPage,
  EventQuery,
  RawContractEvent,
  PulseNetwork,
  TtlWatchSource,
  WatchNotification,
  WatchObservation,
  WatchRule,
  WatchlistStore,
} from "../src/index.js";

/** M2 consumer: historical spec resolution and decoding are explicitly separate. */
export async function decodeIndexedEvent(
  event: RawContractEvent,
  resolver: ContractSpecResolver,
  decoder: EventDecoder,
): Promise<DecodedContractEvent> {
  const spec = await resolver.resolve(
    event.network,
    event.contractId,
    event.ledger,
  );
  return decoder.decode(event, spec);
}

/** The same serializable page can be returned by HTTP, web or MCP adapters. */
export function queryPublicEvents(
  index: EventIndex,
  query: EventQuery,
): Promise<EventPage> {
  return index.queryEvents(query);
}

/** The worker owns persistence/retries; channels only deliver one notification. */
export function deliverNotification(
  notification: WatchNotification,
  sinks: Record<WatchNotification["destination"]["kind"], AlertSink>,
): Promise<AlertDeliveryResult> {
  return sinks[notification.destination.kind].deliver(notification);
}

/** One explicit read, not a scheduled worker. Saving a wallet does not imply TTL. */
export async function inspectSavedTargets(
  ownerId: string,
  network: PulseNetwork,
  store: WatchlistStore,
  ttlSource: TtlWatchSource,
  activitySource: ActivitySource,
  rule: WatchRule,
) {
  const saved = await store.list(ownerId, network);
  const observations: WatchObservation[] = [];
  for (const entry of saved) {
    if (entry.target.kind === "contract") {
      observations.push({
        kind: "ttl",
        result: await ttlSource.read({
          network: entry.target.network,
          contractId: entry.target.address,
        }),
      });
    }
  }
  const page = await activitySource.readPage(network);
  observations.push(
    ...page.activities.map((activity) => ({
      kind: "activity" as const,
      activity,
    })),
  );
  return observations.flatMap((observation) => rule.match(observation));
}
