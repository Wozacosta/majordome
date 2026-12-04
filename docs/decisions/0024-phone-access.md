# 0024: The phone reaches the server at a public address

- **Status:** accepted
- **Date:** 2026-11-22
- **Area:** Phone

## Context

Phone access is a home-screen web app over HTTPS, which iPhone web push needs. The private way to
get that was Tailscale, and installing Tailscale on the phone was the step people would not do.

## Decision

The main way for the phone to reach the server (2026-11-22) is a public `*.majord.link` address.

- **One small hosted piece.** Majordome runs the address broker in `infra/broker` for it. The
  broker hands each computer a Cloudflare Tunnel.
- **What the broker is not.** It keeps nothing about accounts and is not in the path of the
  traffic.
- **The private way stays.** Tailscale (`*.ts.net`) stays as the private way.
- **A fallback.** Same-Wi-Fi pairing stays as a fallback, without notifications.
- **No T3 Connect.** T3 Connect belongs to T3 and stays off.

## Consequences

The phone needs nothing installed to reach the server. In exchange, Cloudflare is in the path of
the traffic, and the server is then reachable from the internet, behind its own pairing and
sessions. Majordome has a hosted piece to run where it had none.

**Changed since:** the broker is no longer only the address service. The same Worker now also
makes and sells hosted servers to signed-in accounts (it keeps a `hosted_accounts` table), keeps
email lists and passes on the phone apps' notifications (`infra/broker/README.md`). For addresses
it still has no accounts: a computer signs each request with its key. The phone is also no longer
only a home-screen web app: see [0034](./0034-phone-apps.md).

**Revisit if:** Cloudflare being in the path of the traffic, or the server being reachable from
the internet, stops being acceptable, or people become willing to install Tailscale on the phone.
