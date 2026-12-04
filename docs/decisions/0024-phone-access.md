# 0024: The phone reaches the server at a public address

- **Status:** accepted
- **Date:** 2026-11-22
- **Area:** Phone

**Phone access:** a home-screen web app over HTTPS, which iPhone web push needs. The main way
(2026-11-22) is a public `*.majord.link` address: installing Tailscale on the phone was the step
people would not do. Majordome runs one small hosted piece for it, the address broker in
`infra/broker`, which hands each computer a Cloudflare Tunnel; it keeps nothing about accounts and is not in
the path of the traffic, but Cloudflare is, and the server is then reachable from the internet
behind its own pairing and sessions. Tailscale (`*.ts.net`) stays as the private way, and
same-Wi-Fi pairing as a fallback without notifications. T3 Connect belongs to T3 and stays off.
