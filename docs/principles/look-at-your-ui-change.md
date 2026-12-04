# Look at your UI change

**Open this when** you changed something on a screen. Delegated threads too.

Look at it in a throwaway copy before calling it done, from the repo root:

```sh
vp run control up      # prints the address and a sign-in link; --new-owner or --real-ai for others
vp run control down    # when you are done
```

- Not `vp run dev`: it keeps the real HOME and opens the owner's notes folder.
- One copy at a time, started with `nice`: `up` refuses while another runs. This Mac also runs
  the live app and other threads. [Control](../contributing/control.md) has the rest.
