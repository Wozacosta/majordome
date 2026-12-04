# 0018: Hosted Majordome: one machine per person, with their own AI account

- **Status:** accepted
- **Date:** 2026-11-23
- **Area:** Servers and sync

**One package, one container image.** The same server runs on a Mac, a VPS or, later, a per-user
cloud machine. **Hosted Majordome** is the next piece of work (2026-11-23): one isolated machine per user, paid, offered as a
choice at install beside "this computer" and "your own server". To start (2026-11-23), the
customer signs their own Claude plan in on that server, with the sign-in from the app that
exists today, and pays Majordome for the server only: no AI in the price, no API key, no
metering.
Since 2026-11-28 the plan can also be ChatGPT or Gemini: set-up offers the three on the
computer and the phone, any one signed in is enough, and the image carries all three programs
(Gemini's is 280 MB and would not fit comfortably on the 3 GB volume). Majordome names an AI
by the plan its owner pays for, "ChatGPT" and "Gemini", not Codex and Antigravity
(`MAJORDOME_AIS` in `packages/shared/src/majordome.ts`). Since 2026-11-29 Mistral is the
fourth, run through Vibe, Mistral's own program from the ACP Registry. The image carries Vibe
too, and an account is Mistral by its registry agent id, since every registry agent shares one
driver.

**How a hosted server is made (2026-11-23).** The address broker makes it, since it is the one
service Majordome runs and already holds secrets: a person opens a page with an invite code
and lands on their server, paired as its owner with the same one-time setup secret "Set up a
server for me" uses. The page (`majord.me/start`) asks for a Majordome account first, and the
server starts with that account as its owner, so a customer who loses every paired device
signs in again. Making a server sits behind a small interface (create, delete, address) with Fly.io as the first host.

**Which host (2026-11-23).** Fly.io first, always on, with UpCloud as the fallback (2026-11-23). No single host: in 2026 Hetzner rationed new cloud servers
and every host raised prices as memory got dearer, so creating a server goes behind one small
interface (what is on offer and its price, create with a start-up script, status, delete)
with Hetzner, already built, as the first of several. The start-up script and everything
after it (pairing, copying notes, moving routines) do not depend on the host.
The AWS shape, if the price needs it: the same image, one container and
encrypted volume per user, an HTTPS address per user instead of Tailscale, and machines that sleep
and wake for routines and when the owner opens the app, to keep the price low.
