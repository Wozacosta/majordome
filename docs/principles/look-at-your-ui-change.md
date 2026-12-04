# Look at your UI change

**Open this when** you changed something on a screen. Delegated threads too.

Look at it in a throwaway copy before calling it done, from the repo root:

```sh
node scripts/first-run/start.ts <scratch home> 127.0.0.1 <port> [--replay]
```

- Not `vp run dev`: it keeps the real HOME and opens the owner's notes folder.
- One copy at a time, started with `nice`. This Mac also runs the live app and other threads.
