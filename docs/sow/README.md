# Soroban Pulse — Statement of Work (v2)

> Readable copy of the Instawards SOW submitted on December 8, 2026. Original Word file: [Soroban_Pulse_SOW_v2.docx](Soroban_Pulse_SOW_v2.docx).

## 1. Project & Team Information

| Field | Value |
|---|---|
| Project Name | Soroban Pulse |
| Builder / Team Name | Soroban Pulse (Costa Rica): Carlos Sánchez, Yerick Mondragón, Verónica Madriz |
| Primary Contact | Carlos Sánchez |
| Ambassador Chapter | Stellar Ambassadors Costa Rica |
| Ambassador Chapter Lead | Daniela Henao |
| Date Submitted | December 8, 2026 |
| Suggested Sprint Start Date | Upon approval (proposed: January 2027 start, 30 calendar days) |

- Public prototype: <https://soroban-pulse.vercel.app>
- Repository and current state: <https://github.com/ceshez/soroban-pulse>

## 2. Instawards Overview & Intent

Instawards support short, clearly scoped, execution-focused work that helps a project make tangible progress toward building on Stellar. They fund specific, achievable outcomes that can be completed and demonstrated within 30 days or less.

This SOW represents a shared commitment between the Builder and the Ambassador Chapter Lead on what will be delivered, why it matters, and how success will be verified.

## 3. Problem Statement & Objective

### Problem being addressed

Soroban contracts expire. Every contract instance, WASM code entry and persistent storage entry has a TTL, and when it runs out the contract stops working until someone restores it. Today a developer has to combine RPC queries, CLI commands and separate explorers to find out when a contract expires, why a transaction failed or what an XDR blob contains.

Soroban Pulse already solves the read side in one place: TTL Guard (Testnet and Mainnet), a simulation Debugger (auth, budget and storage errors), XDR tools, and a local and remote MCP server that works in Claude Desktop, Cursor and Codex. Live at [soroban-pulse.vercel.app](https://soroban-pulse.vercel.app).

What is missing:

1. TTL renewal on Mainnet, which was blocked because Cavos does not sponsor `ExtendFootprintTTL` operations, and Stellar Wallets Kit so developers can sign with their own wallet.
2. Contract event history.
3. Background monitoring and alerts.

Without these, a developer can see the risk but cannot act on it or be warned in time.

### Objective of this Instaward

In 30 days, a developer can renew a contract's TTL on Mainnet and Testnet with any Stellar wallet, explore a contract's decoded events from the web, an open API or their AI editor (MCP), and get a Discord or webhook alert before a contract expires, without keeping the dashboard open. This turns Soroban Pulse from a read-only prototype into a product that teams can rely on, and opens a paid Pro plan.

### 3.1 Customer, business model and why now

**Who it is for:** Soroban developers and teams shipping contracts on Stellar (dApps, DeFi and RWA protocols, wallets, agencies), plus ecosystem programs that need to keep demo and production contracts alive. A forgotten TTL means an outage; an unexplained failed transaction means hours of debugging.

**Business model:** the core tools (TTL check, Debugger, XDR, local MCP) stay free and open to grow adoption. A Pro plan (target ~$19–49/month per team) adds continuous monitoring, expiration and failure alerts, event history retention, one-click renewals across many contracts and team access to the hosted remote MCP. Later: an API tier for wallets, explorers and agent platforms.

**Why now:** AI agents (Claude, Cursor, Codex) already write and deploy Soroban contracts, but they cannot see on-chain state such as TTL, events or simulation errors. Soroban Pulse gives agents and humans the same tools through MCP, so a contract written by an agent can also be checked, debugged and kept alive by an agent. As more contracts reach Mainnet, state expiration becomes an operational risk that every team must manage.

**Traction so far:** public prototype live on Testnet and Mainnet, remote MCP accepted in Claude Desktop and Cursor, and a successful wallet-signed TTL extension on Testnet.

## 4. Scope of Work (30-Day Deliverables)

### 4.1 In-scope deliverables

| Deliverable | Description | Why this matters |
|---|---|---|
| **1 — Mainnet TTL renewal + Stellar Wallets Kit (priority)** | Integrate Stellar Wallets Kit (Freighter, xBull, Albedo, Lobstr, etc.) so the user signs with their own wallet. Ship wallet-paid TTL renewal on Mainnet and harden the existing Testnet flow: show fee and payer before signing, submit, confirm on-chain and show TTL before and after. Clear messages for rejected signatures, insufficient balance and failed transactions. Cavos sponsorship stays optional if the provider enables it. | Closes the only gap of the current prototype: today developers can see that a contract is at risk; after this they can fix it in one click on the network that matters (Mainnet). |
| **2 — Event Explorer + MCP event tool** | Index events for registered contracts on Testnet and Mainnet via RPC `getEvents`, decode ScVal topics and values (using the contract WASM spec when available), filter by contract, topic and ledger range, paginate, and store without duplicates. Show the covered ledger range and gaps. Expose the same data in the dashboard, an open read API and a new MCP tool (`query_contract_events`) tested in Claude Desktop, Cursor and Codex. | Developers can see what a contract did and AI agents can read the same history from the editor. It is the data base for alerts and for the Pro plan. |
| **3 — Watchlist, alerts and Pro plan beta** | Users save contracts per network, set an expiration threshold and get Discord or webhook alerts from a background worker, with retries and no duplicates. Launch a Pro plan beta (monitoring, alerts and team access to the remote MCP) with a pricing page and waitlist, publish the release with tests and docs, and onboard at least 5 external developers or teams for feedback. | Catches expiration before a contract breaks. Validates the business model with real users before applying to SCF Build. |

**Out of scope:** full-network historical indexing, a formal security audit, automatic (unattended) TTL renewal, Telegram alerts, general wallet activity monitoring, payment processing for the Pro plan (only beta access and waitlist), and Cavos gasless sponsorship as a requirement. The existing prototype is our starting point; this budget covers new work only.

### 4.2 Budget request

**$4,800 USD total** — below the $5,000 cap.

| Milestone | Amount | Rationale |
|---|---:|---|
| 1 | $1,400 | 48 dev hours × $25 = $1,200; $200 for Mainnet XLM fees for renewal tests, wallet and RPC testing. |
| 2 | $1,700 | 62 hours × $25 = $1,550; $150 for database, RPC provider and indexer hosting. |
| 3 | $1,700 | 62 hours × $25 = $1,550; $150 for worker, monitoring and deployment infrastructure. |

Total: 172 team hours ($4,300) + $500 infrastructure and on-chain costs. QA and documentation are included in the hours.

## 5. 30-Day Execution Plan

| Week | Planned work | Expected output |
|---|---|---|
| 1 (days 1–7) | Integrate Stellar Wallets Kit; ship wallet-paid TTL renewal on Mainnet; fee/payer preview, confirmation, TTL before/after and error states on both networks. | Milestone 1 done: Mainnet and Testnet renewals with tx hashes, fees and TTL before/after, signed with at least two different wallets. |
| 2 (days 8–14) | Event indexer (`getEvents`), ScVal decoder, storage without duplicates, filters, pagination and open read API. | Event Explorer live on Testnet and Mainnet with visible coverage range. |
| 3 (days 15–21) | MCP event tool; saved watchlist; scheduled TTL worker; Discord and webhook alerts with retries. | Same events in web, API and MCP; an alert delivered with the dashboard closed. |
| 4 (days 22–30) | Test MCP tool in Claude Desktop, Cursor and Codex; regression tests; Pro plan beta page and waitlist; release, docs and onboarding of external developers. | Public release, demo video, test report, Pro beta live and feedback from 5+ developers/teams. |

## 6. Evidence of Completion

| Deliverable | Evidence type | Description |
|---|---|---|
| 1 | Demo video, Mainnet and Testnet tx hashes (Stellar Expert links), screenshots, test report | One successful wallet-paid renewal per network with hash, ledger, fee, payer and TTL before/after; signing with at least two Wallets Kit wallets; one rejected signature handled with a clear message. |
| 2 | Public URL, API and MCP examples, repo, test report | The same contract events queried from dashboard, API and the MCP tool on each network; decoding, pagination, and restart of the indexer without duplicates; MCP tool working in Claude Desktop, Cursor and Codex. |
| 3 | Demo video, alert screenshots, repo release, Pro beta page, feedback summary | Watchlist persists; Discord and webhook alerts arrive with the dashboard closed; retry without duplicate alert; public release notes and docs; Pro beta page with waitlist sign-ups and written feedback from 5+ external developers. |

The Ambassador Chapter Lead assesses, for each deliverable, whether evidence is present, partial or missing (checklist in the original document).

## 7. Next-Step Alignment

After this Instaward, the most likely next steps are:

- [x] Apply to SCF Build Award
- [x] Continue development independently
- [ ] Apply for a follow-on Instaward (if eligible)
- [ ] Seek other ecosystem support

## 8. Instawards Constraints Acknowledgement

- [x] This scope will be completed within 30 days or less.
- [x] Instawards support execution, not open-ended exploration.
- [x] A project may receive no more than two follow-on Instawards.
- [x] Each Instaward is capped at $5,000.
- [x] Total Instawards funding may not exceed $15,000.

## 9. Submission

Once finalized, this Statement of Work is submitted by the Ambassador Chapter Lead via the Instawards Airtable submission form for review and approval.
