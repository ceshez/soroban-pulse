# Soroban Pulse · design preview

Standalone, dependency-free visual preview of TTL Guard and Debugger. It uses **illustrative data** and does not call Stellar RPC, sign transactions, or implement an M1 ticket.

From the repository root in PowerShell:

```powershell
py -m http.server 8000 -d preview
```

Open `http://localhost:8000` for TTL Guard and `http://localhost:8000/debugger.html` for Debugger. If Python is unavailable, open `preview/index.html` directly in a browser.
