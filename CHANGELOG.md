# What's new in Majordome

Newest first. Each version says what changed and what is worth trying, in the app's own words.
The section for a version is also the text of its release on GitHub.

## Next

**New**

- **Try topics on [majord.me](https://majord.me).** The new landing page lets you
  switch topics in a sample chat and open Mac screenshots of Topics, Routines and the Library.

**Fixed**

- **The phone's list no longer rearranges itself when you open the app.** It was drawn before the
  app knew your topics and routines, so a routine's chat started under "Needs you" and a closed
  topic's chat showed for a moment, then everything slid into place. The app now remembers both
  and opens with every chat where you left it. With two computers, the one that answers first no
  longer lends the list its topics.

**Try this**

- Close the phone app fully and open it again: the list stays still while it connects.
- Log the lunch receipt in Money, then open Trips to see what’s left for the hotel.

## 0.10.128

**Fixed**

- **A topic you just made opens, even when your notes aren't kept in step with your Majordome
  server.** Conversations start on your server, which had never heard of the new topic, so
  opening it said "That topic is no longer in your notes". Its conversation now starts on the
  computer that has the topic.

**Try this**

- With your notes not kept in step with your Majordome server, add a topic and open it: its
  conversation starts on this computer.

## 0.10.127

**New**

- **Ask Majordome what it records when something doesn't add up.** When a settings page and
  what you see disagree, your assistant can now read, in one go, what this Majordome records:
  recent failures, which machine your notes stay in step with, a move to a server, whether your
  Majordome server is still running, the devices connected and each AI account. On a computer,
  `majord state` in a terminal shows the same.

**Try this**

- Ask your assistant "Why does Your servers say my server is running?": it checks what
  Majordome records before answering.
- On a computer, run `majord state` in a terminal: recent failures come first, then your notes,
  your server and your devices.

## 0.10.126

**Fixed**

- **"Your servers" no longer says your Majordome server has your notes when this computer
  isn't connected to it.** After you removed it from Computers, the page still said "Running,
  with your notes on it". It now says this computer is no longer connected, and how to connect
  it again.

**Try this**

- In Settings, open **Your servers**: if your Majordome server is no longer connected to this
  computer, the page says so and offers to connect it again.

## 0.10.125

**New**

- **Make a topic of your own on the phone.** Tap **+ New** beside "Topics", or **New topic**
  under "Add a topic", and give it a name: Majordome finds a folder for its notes, as on the
  computer, and opens its chat. Starting a new chat offers **New topic** too, and takes what you
  typed with it.

**Fixed**

- **The phone's camera button says why it can't take a photo.** On Home, while your assistant
  can't be reached, tapping the camera did nothing. It now says photos go to your assistant and
  it can't be reached right now.

**Try this**

- On the phone, tap **+ New** beside "Topics", type "Garden plans" and tap **Add**: the topic's
  chat opens, and its notes folder is on your computer.
- After a routine such as a morning brief runs, open the phone app: "Needs you" doesn't count
  it, and its row shows what it found.
- Turn on airplane mode, open the phone app and tap the camera on Home: it says why it can't
  take a photo.

**Changed**

- **Routines no longer fill "Needs you" on the phone.** A routine's new report is not a request,
  so it stays in the list without counting; only its OK or its question does. Each routine's row
  now shows the first line of its latest report instead of "New reply", and a routine that ran on
  more than one computer shows as one row.

## 0.10.124

**Fixed**

- **Back up my brain says when the Majordome server your notes are kept in step with was
  stopped.** It used to say "Could not reach Majordome server" every few minutes, for weeks.
  It now says the server was stopped because its subscription ended, that these notes are only
  on this computer, and the day the server's copy is deleted.

**Try this**

- If your notes were kept in step with a Majordome server whose subscription ended, open
  Settings, then **Back up my brain**: the top line says the server was stopped and why.

## 0.10.123

**Fixed**

- **The phone says your Majordome server's subscription ended even when you are signed out.**
  It used to learn this only from your Majordome account, so a phone that was signed out, or
  signed in to another account, showed the server as not answering. It now asks the service
  about the server itself. Home then says the subscription ended, with **Subscribe again**.

**Try this**

- If a Majordome server's subscription has ended, open the phone app while signed out of your
  Majordome account: Home says the subscription ended, with **Subscribe again**.

**Changed**

- **Majordome servers are now in Frankfurt.** Fly.io is closing its Amsterdam and Paris
  regions, so every Majordome server was moved to Frankfurt, notes, chats and sign-ins with it,
  and new ones are made there. They stay in the European Union, at the same address.

## 0.10.122

**Fixed**

- **The Mac app says when your Majordome server's subscription ended.** It used to say "Majordome
  server is reconnecting" and retry forever. It now says the subscription ended and until when
  your notes are kept, with **Subscribe again**, which opens majord.me/start. On the phone, a
  chat kept on that server now says "Subscription ended" at the top instead of "Reconnecting…".

**Try this**

- If a Majordome server's subscription has ended, open one of its chats on the Mac: the bar
  above the message box says so, with **Subscribe again**.

## 0.10.121

**New**

- **The reading list is on the phone.** Press the book at the top of the phone app, on iPhone
  and Android. It has **Next** and **Everything** as on the computer: touch a row to open its
  link, the circle to finish it, and **…** to star it, snooze it, file it under a subject, add a
  tag or a note, or remove it. Paste a link in the box at the bottom to save it.
- **A link shared to the phone app can go straight to the reading list.** Sharing a link to
  Majordome opens a new chat holding it; press **Save to reading list** there to keep it for
  later. A **Reading list** link in an answer now opens the list on the phone.

**Fixed**

- **What a chat on your server saves shows on your Mac right away, with a backup folder too.**
  A link saved to the Reading list, a to-do or a note took up to five minutes to show in the
  Mac app when the Mac had a backup folder or Google Drive set. The Reading list, To-dos and
  topics also show it without leaving the page.

**Try this**

- On your phone, press the book at the top, paste a link in the box at the bottom and press
  **+**. Then press **Finished** on something you have read.
- On a Mac with a backup folder, in a chat kept on your server, say "add this to my reading
  list" with a link, then open Reading list: the link is there a few seconds later.

## 0.10.120

**New**

- **The guides and this list of changes are on the website.** Read them at
  <https://majord.me/guides> and <https://majord.me/changelog>; they were on GitHub only.
- **The website takes your email for news.** At the bottom of <https://majord.me>, leave it to
  get an email when something big ships.
- **Your assistant says when an app is not connected where the chat runs, and gives the link to
  connect it.** Ask for your Granola notes in a chat on your server when Granola is only
  connected on your Mac: it answers that Granola isn't connected on that computer, with a
  **Connect Granola** link. On the computer the link opens Connections on the right computer
  with the app first; on the phone it asks, then opens the app's sign-in page.
- **Connections offers an app on your other computer.** Under an app you connected, press
  **Also connect on** your server (or your Mac) to sign in there too. Each computer keeps its
  own sign-in.

**Fixed**

- **On the phone, a chat's "Key facts and files" says "1 topic" when it draws on one other topic.**
  It said "1 topics".

**Try this**

- On the App Store, look at Majordome's page: it has new pictures of the app.
- In a chat on a computer where Granola is not connected, ask "do you have Granola access?" and
  press the link in the answer.

## 0.10.119

**New**

- **The iPhone app is on the App Store.** Get it at <https://apps.apple.com/app/id6838492113>, sign in with your
  Majordome account or scan the code from Settings, Phone & notifications.
- **The phone app shows how to add your computer when your account already has a server.**
  "Add my computer" is in Settings under Your account and under Computers, and on home while
  a new server is being set up. Signed in, there is no code to scan: sign in to the same account
  in Majordome on your Mac and the phone finds it.
- **A Majordome server has a fixed price in dollars and pounds.** On the website it is $14 a
  month in the United States, CA$17 in Canada and £12 in the United Kingdom, as in the iPhone
  app, and the pages show the price in your currency. It was €14 converted at the day's rate.
- **Majordome runs on Intel Macs again.** Each version comes as two installers, one for Apple
  silicon and one for Intel. An Intel Mac that stopped at 0.10.21 updates by itself from here.

**Try this**

- On your iPhone, install Majordome from the App Store and sign in with your Majordome account.
- On an Intel Mac, download Majordome from <https://majord.me/download/intel>.

## 0.10.118

**New**

- **Two notes folders can become one.** Where a computer holds two, "Bring into…" moves one
  folder's topics into the other, with their notes and chats. Nothing is written over: a topic
  whose name or folder is taken gets a new one. The folder they came from is archived, which
  hides it and deletes nothing; Unarchive brings it back. It is in Settings, Notes folders, on
  the phone's notes folder menu, and the assistant does it when you ask.
- **The phone lets you pick the notes folder it shows.** With several, their name appears under
  "Majordome" on home: tap it to switch. Until you pick, the phone shows the notes it keeps in
  step with your computer.
- **Your servers says when a server also holds notes of its own,** such as the ones it started
  with before yours arrived, and offers to bring them into yours.

**Fixed**

- **The phone no longer shows a server's starter notes instead of yours** after you move your
  notes to it.
- **Deleting a chat also deletes the helper chats it started,** with what they wrote, and stops
  any that were still working on your AI account. Before, they stayed behind after the chat
  was gone.

**Try this**

- With two notes folders: Settings, Notes folders, pick one, then Bring into….
- Ask the assistant: "merge my other notes folder into this one".

## 0.10.117

**New**

- **Start a topic from the topic search.** When "Go to a topic" finds nothing with the name you
  typed, it offers "New topic" with that name; Enter opens the new-topic window with the name
  filled in.

**Try this**

- Press Cmd+K, pick "Go to a topic", type a name you have no topic for and press Enter.

**Changed**

- **The iPhone app is for iPhone only.** It no longer installs as an iPad app; on an iPad it
  opens as the iPhone app.

## 0.10.116

**New**

- **Remove a topic and delete its notes.** "Remove topic" now has "Delete its notes too". Tick
  it and your AI reads the notes and lists what you would lose, with a link to back up first.
  Afterwards "Undo" brings the notes, the topic and its conversation back, and so does "Undo
  this" under What it did. You can also just ask your assistant: it shows the same list on a
  card and waits for your yes. On the phone it is in a topic's touch-and-hold menu, with a
  "Back up first" button.

**Changed**

- **A new topic goes to the top of the list,** not the bottom.

**Try this**

- In a topic's ⋯ menu choose "Remove topic", tick "Delete its notes too" and read what your AI
  says you would lose. Go through with it on a topic you don't need, then press "Undo".

## 0.10.115

**Fixed**

- **Notes moved to a Majordome server reach GitHub again.** Notes that came from a computer
  kept an address only that computer could use, so the server's backup failed with "Host key
  verification failed". The server now uses your GitHub sign-in instead, and asks for it once
  under Back up my brain.

**Try this**

- On a Majordome server, open Back up my brain, sign in to GitHub and press "Back up now".

## 0.10.114

**Try this**

- Ask your assistant to "add a todo: call Ana Costa on Friday", then open To-dos: it's there.
- At the end of a chat in a topic, say "save this session", then open the topic's log.

**Changed**

- **Your assistant's built-in skills now match the app.** "Save this session", "Review my
  week" and "Import my old vault" write to your memory the same way the nightly memory pass
  does, one dated line with a link to where it came from. A saved session goes in its topic's
  log. "Add a todo" uses To-dos.md, the same list the To-dos page shows and adds to, and moves
  an older todo.md into it. Notes folders started before this get the new skills too, unless
  you edited them yourself.

## 0.10.113

**New**

- **New topics get their own icon.** When a topic's name says nothing plain, your AI picks the
  icon, so a topic called "Fasion" wears a shirt instead of a "#". Topics that still show a "#"
  get one too, the next time the list opens.
- **Thirteen more topic icons:** clothes, shopping, film and video, photos, art, games, pets,
  science, events, gifts, goals, news and repairs.

**Fixed**

- **Moving a large notes folder to a server no longer stops after five minutes.** Over a slow
  connection the copy used to end with "The new server could not do that."

**Try this**

- Add a topic with a name no word list would know, like a YouTube channel's, and see the icon
  it gets. Choose "Change icon" in a topic's ⋯ menu to see the new ones.

## 0.10.112

**Fixed**

- **"Move my notes to your Majordome server" moves this computer's notes even while the
  server's own notes are shown.** It used to stay greyed out with "Open a notes folder on this
  computer first".
- **"What's changed" in the update popover reads like the release.** Each change shows whole and
  in order, without stray "Fixed" or "Try this" lines.
- **Checking for updates no longer waits on, or complains about, an AI account you never signed
  in to.** The button used to spin for a minute, then say to sign in to Antigravity.

**Try this**

- Press the update button in the sidebar: it answers in seconds.

## 0.10.111

**Fixed**

- **Your servers no longer says a server has a copy of your notes when it holds other ones.** A
  server that started its own notes folder now reads "Holds other notes, not the ones on this
  computer", so the button to move your notes there stays on offer.

**Try this**

- In Settings, Your servers: each server says whether it has the notes on this computer.

## 0.10.110

**Try this**

- Start voice mode on your phone, lock it, put it in your pocket and keep talking.

**Improved**

- **Voice mode keeps going with the phone in your pocket.** Locking the phone or switching to
  another app no longer ends the conversation: the assistant keeps listening and answering. On
  Android a notification shows it is on, with a Stop button.

## 0.10.109

**Fixed**

- **The update button asks before downloading.** Pressing it used to start the download at once;
  now it asks first, and Cancel leaves everything as it was.

**Try this**

- When an update is waiting, press Update at the foot of the chat list.

## 0.10.108

**Fixed**

- **"Move my notes to your Majordome server" works again.** It said the app was not allowed to do
  this on your server even when it was, and the server's address beside the button was blank.
  If the app really cannot reach the server yet, it now says so instead.
- **The Phone page's steps fit the Majordome app too.** The first step no longer says your phone
  can't reach your computer once it already has, and the Home Screen and notification steps say
  what to do in the app as well as in the browser.

**Try this**

- In Settings, Always on, Let Majordome host it: press Move my notes to your Majordome server.
- Open Settings, then Phone & notifications, and follow the steps with the Majordome app.

## 0.10.107

**New**

- **majord.me/delete-account says how to delete your account** from the app, the web or by email,
  and what is deleted and what is kept.
- **Get a Majordome server from the Android app on Google Play.** The app installed from the Play
  Store sells the server through Google Play, the way the iPhone app sells it through Apple: the
  same price and free week, Restore purchases, and Manage subscription opening Google Play's
  subscriptions page. Cancel there, in the Play Store app under your profile, then Payments &
  subscriptions. The Android app from GitHub still pays on majord.me. Deleting your account stops
  a Google Play subscription from renewing.
- **The butler cats move on the phone, and live beside its title.** Both sleep next to
  "Majordome" while nothing needs you; when a chat does, one wakes with its letter. The cat
  bringing a request pops up on its card and blinks now and then. Press OK and it hops, happy;
  press Not now and it shakes its head. A tap wakes a sleeping cat for a moment. Each move is
  short, with a light vibration, and none of them loops.
- **The terms say who sells you a server and who handles VAT** on each way of paying (Link, by
  Stripe, on the website; Apple; Google Play), carry a withdrawal form, and give 14 days to change
  your mind on every subscription, refunded in full.
- **Privacy says what really happens:** notifications to the phone apps pass through Majordome's
  relay, where their title and text can be read on the way, and the page lists why each piece of
  data is kept, for how long, and which companies outside the EU see it.
- **Majordome says it is Majordome** to ChatGPT, Claude, Gemini and Mistral, not T3 Code. On
  ChatGPT, a speed option OpenAI keeps for apps it knows may no longer be offered.
- **The website and the README say plainly that Majordome is an unofficial fork of T3 Code.**
- **A Majordome server you pay for works with Claude or Mistral.** Their makers allow their plans
  on a server someone else sells; OpenAI asks for its approval first, and Gemini is left out. The
  welcome page, Settings, the phone and the set-up chat list only these two there. A server from
  an invite, and one of your own, keep all four. No Majordome server takes a Claude token pasted
  from `claude setup-token` any more: Sign in to Claude, which finishes on Claude's own page, is
  the way in there.

**Fixed**

- **You can change your mind within 14 days of starting any server subscription,** on the website
  or on Google Play, not only the first one, and get back everything you paid.
- **The public demo at majord.me/demo is closed:** it ran on one person's own AI account.
- **Settings no longer offers usage hubs,** which pool AI subscriptions.

**Try this**

- In the Android app from Google Play, open Get a Majordome server and press Subscribe.
- Read majord.me/terms#withdrawal before you subscribe.
- On the phone, tap one of the sleeping cats beside Majordome.
- On a Majordome server you pay for, open Settings, AI accounts, then Add an AI account: Mistral
  comes first, then Claude, and nothing else of Majordome's four.

## 0.10.106

**New**

- **Two butler cats.** A cream cat in a green bowtie and a ginger one in a red bowtie now look
  after the house. One holds a letter on a request that waits for your OK: Needs you on Today, a
  setting the assistant wants to change, a private document it wants to open, and the card at the
  top of the phone's chat list. Both are asleep on an empty chat list or to-do list, and on a
  feed with nothing in it yet.

**Fixed**

- **Add an AI account offers Mistral third,** after Codex and Claude.
- **After signing out of Mistral, Sign in comes back.** The card could say "This AI account can't
  be signed in to from here" instead.
- **A chat on an AI you signed out of moves to another AI.** Its next message went to the
  signed-out AI and failed with "The AI ran into a problem". It now goes to the AI new chats use,
  at the same level (Quick, Everyday or Powerful), and the chat stays there. If no other AI is
  signed in, the chat says which AI isn't signed in and how to fix it.
- **A Mistral chat shows the model that answers.** On a free Mistral plan, a chat started on
  Mistral Medium could keep saying so while GLM 5.3 Flash, the model the plan includes, answered.
  From its first answer the chat now says what answers it, and Everyday on Mistral means a model
  your plan has.
- **A used code says so on the phone.** On Add a computer, a code that was already used or ran out
  now says "This code was already used, or it expired", not that your computer no longer
  recognises the phone.

**Try this**

- Sign out of Mistral in AI accounts, then press Sign in on its card.
- Sign out of the AI a chat uses, then send a message in that chat: another AI answers.
- On a free Mistral plan, send a message in a Mistral chat, then open its model menu: it shows
  the model that answered.
- On the phone, scan a code you already used, then press Connect.
- With your computer set to "Ask every time", ask for something that needs your OK, then open
  Today: a cat brings the request.

## 0.10.105

**New**

- **Try Majordome without a server: majord.me/demo.** It gives a link to a shared demo server
  with made-up notes, for store reviewers and testers. The link opens the Majordome app, or this
  browser, limited to chats, Today, topics and notes; settings stay out of reach. The notes go
  back to their starting point every night.

**Fixed**

- **Mistral can be signed out of.** Its menu in AI accounts only offered Change account. It now
  has Sign out, like ChatGPT, which removes the Mistral key saved on the computer.
- **A link to a computer opens Add a computer in full on Android.** Opened while the app was
  closed, such as from majord.me/demo, the screen sat folded at the bottom with Connect out of
  sight. It now opens as a full page on Android, with Connect in view; on the iPhone it is still a
  sheet.
- **Add an AI account lists Mistral in its grid and keeps Antigravity under Show more,** still
  marked "Not recommended" there, so the choices line up in pairs.
- **Mistral answers on a free plan from the first chat.** Signed in to a free Mistral account,
  every message failed with "Mistral Large 4 requires a plan upgrade", even with Everyday chosen.
  Majordome now runs a model the plan includes: the one you chose when Mistral has it under
  another name, otherwise one Mistral offers. Nothing to change by hand.
- **An invitation works for someone without an account.** Signing in on majord.me/start with an
  email Majordome did not know said "Couldn't find your account". It now makes the account and
  carries on to the server.
- **An invite link shows only the invite.** The price and "Start my free trial" no longer come
  first for someone who was given a server. A line under **Make my server** links the terms and
  what the publisher of Majordome can see on a hosted server.
- **majord.me/start says where servers are and which AIs they work with:** Amsterdam, not Paris,
  and Claude, ChatGPT, Gemini or Mistral.
- **A limit on one model no longer reads as your whole AI used up.** Claude limits some models,
  such as Fable, on their own each week. Once Fable's was used up, every chat said "You've used up
  your AI plan this week", the usage page showed a second, red "Week" gauge, and new chats could
  move away from Claude. Now only a chat that uses Fable says so, by name: "Claude's weekly limit
  for Fable is used up. Other Claude models still work." Every message names the AI whose limit it
  is, and the usage page's gauges count the whole plan only.

**Try this**

- Open majord.me/demo on your phone, press Get my link, then Open in the Majordome app.
- Sign in to a free Mistral account and send a first message: it answers.
- In Settings > AI accounts, open Mistral's menu and choose Sign out.
- Open an invite link in a private window and sign in with a new email: the invite code is
  already filled in.
- While one model's own limit is used up, open a chat on another model: no warning shows.

## 0.10.104

**Fixed**

- **Every AI can be set up from Settings on the computer.** AI accounts listed only the AIs that
  were on, so once past the welcome page there was no way to turn on Gemini or Mistral. Claude,
  ChatGPT, Gemini and Mistral are now always listed, first and in that order; one with no account
  on shows **Set up** in place of its switch, which turns it on and opens the same setup as the
  welcome page. Turning an AI off brings **Set up** back.
- **Mistral comes first in Add an AI account,** and choosing it sets Mistral up. **Antigravity**
  there says "Not recommended" and, once chosen, why: Google has closed accounts used this way.

**Try this**

- In Settings > AI accounts, choose **Set up** next to Mistral: it downloads, then **Sign in**
  opens Mistral's page.

## 0.10.103

**Fixed**

- **A photo with the wrong file type no longer breaks a chat.** A picture whose name says JPEG
  but holds a PNG, or the other way round, made every later message in that chat fail. Majordome
  now tells the AI what the picture really is, for every AI account.
- **The phone notices a frozen connection within seconds.** When the link to your computer or
  server stops answering while it still looks connected, the phone opens a new one in a few
  seconds instead of waiting fifteen or more.
- **Gemini chats no longer stay on "Working".** When Gemini handed part of the work to a helper
  that stopped without reporting back, the chat never finished.

**Try this**

- Send a screenshot renamed from `.png` to `.jpg` in a chat, then send another message.
- On the phone, turn on airplane mode for a few seconds during a reply, then turn it off.

## 0.10.102

**Fixed**

- **Signing out of an AI moves new chats to one that is signed in.** Your choice under "New
  chats use" is kept, and new chats go back to it once you sign in again. On the computer, the
  phone and in chats Majordome starts itself.
- **Mistral answers on a free plan.** A Mistral plan that does not include the model Majordome
  asked for no longer fails with "The agent did not accept the model": Mistral answers with the
  model your plan has. While it starts, the chat says "Starting Mistral", not "Starting ACP
  Registry", and a refusal shows at once instead of after half a minute of retries.

**Changed**

- **On the phone, Gemini's warning is one line.** Gemini's card in AI accounts says "Not
  recommended", and **Learn more** opens the full warning, with a link to the terms.

**Try this**

- On the phone, in **Settings**, then **AI accounts**, press **Learn more** under Gemini.
- Sign out of the AI your new chats use, then start a chat: it goes to another signed-in AI.
- Send a message to Mistral on its free plan.

## 0.10.101

**New**

- **Mistral, beside Claude, ChatGPT and Gemini.** If your plan is Mistral's, choose it on the
  welcome page, or in Settings, AI accounts, on the computer or the phone. **Set up** downloads
  Vibe, Mistral's own program, by itself. **Sign in** then opens Mistral's page: sign in there,
  on this device or any other, and Majordome notices by itself, with nothing to paste. Quick,
  Everyday and Powerful work as they do with the others. A Majordome server already has Vibe.

**Fixed**

- **Settings, AI accounts, names each account after its AI:** ChatGPT and Mistral, not
  Codex or ACP Registry.

**Try this**

- On the welcome page, or on the phone in **Settings**, then **AI accounts**, press **Set up**
  next to Mistral, then **Sign in**. Once it is signed in, ask a hard question on **Powerful**.

## 0.10.100

**Changed**

- **On the phone, "Which AI" starts with the AI.** The top row names the AI that answers in this
  chat; tap it for a menu of your other AIs. Under it are that AI's Quick, Everyday and Powerful,
  and **Other models** now lists only that AI's models instead of every model of every AI.
  Switching AI keeps the chat's level. Each level says which model it means, and the stars are
  gone from the model list.
- **On the computer, the button in the message box can change the AI too.** With more than one
  AI signed in it now reads "Claude · Everyday", and its menu ends with **Answer with another
  AI**. Before, it only changed the level.
- **The phone app updates itself.** Most improvements now arrive when you open Majordome,
  without a new TestFlight build or a new file to install on Android: the app downloads them
  and uses them the next time it starts. Once one is downloaded, "An update is ready" shows above
  the message box with **Restart**, which switches to it at once. Changes to the app's native
  parts still come as a build.

- **Majordome now warns you before you sign in to Gemini.** Google has suspended Gemini, with
  no warning, on accounts used through apps like Majordome, and a closed Google account takes
  its email and photos with it. Gemini's setup on the computer and on the phone says so, its row
  reads "Not recommended", and the advice is a Google account you could lose, or Claude or
  ChatGPT. Every list of AIs also says that each one runs on your own account, under its maker's
  terms.
- **The terms now cover the free app too.** A new part, Your AI accounts, says what Majordome is
  and is not responsible for when an AI's maker limits or closes your account.

**Fixed**

- **Majordome now reaches Anthropic only through Claude Code.** It no longer looks up your
  reset credits on its own. The reset credits Claude sometimes offers are no longer shown or
  redeemed in Majordome; redeem them in Claude itself.
- **Usage now shows Gemini's tokens and cost from what is on your computer.** It no longer
  asks Google for your Gemini allowances. Older versions of Google's Gemini program are now
  refused, with a prompt to update.
- **Signing in to ChatGPT from an Android phone no longer stays on "Signing in…".** You came
  back to the app after approving, but the phone was reconnecting at that moment and the
  computer never heard the sign-in had finished. The phone now sends it again until it is heard.

**Try this**

- On the phone, open Settings, then AI accounts: Gemini's card says what to know before you sign
  in to it. On the computer, the welcome page's Assistant list does the same.
- In a new chat on the phone, tap the AI button beside the message box, then the top row, and
  pick another AI.

## 0.10.99

**Changed**

- **Settings on the phone says "AI accounts", not "Claude plan".** The second row and its page
  no longer name one AI: Claude, ChatGPT and Gemini all live there.
- **Choose on the phone which AI new chats use.** With more than one AI signed in, the top of
  **AI accounts** lists them under "New chats use". Tap one and new chats, routines and the small
  jobs move to it; chats already open keep theirs.
- **Each AI has its own card and icon on the phone's AI accounts page.** ChatGPT and Gemini
  shared one card, so one's sign-in field sat right above the other's name.

**Fixed**

- **Signing in to ChatGPT from the phone no longer ends on a page that cannot load.** ChatGPT's
  page now opens inside Majordome, and when you approve you are back in the app, signed in,
  with nothing to copy. Sign in there with Google, Apple or an email as usual. **Paste** stays
  for the rare time the page still does not come back. On the iPhone the page closed but the
  app stayed on "Signing in…": it now finishes. The page also says **Signed in** as soon as
  the sign-in succeeds, instead of several seconds later.
- **The voice no longer reads the one-tap replies aloud.** When an answer ended with reply
  buttons, talking with the assistant and **Read aloud** finished by saying "Replies: Start my
  day, What's on my plate…". The buttons are now only on screen.
- **The phone says when a Majordome server's subscription ended.** It used to say the server
  "isn't answering" and offer **Try again**, which could never work. Settings, the server's page,
  Today and home now say the subscription ended and until which day your notes are kept, with
  **Subscribe again**. Once you have paid, the same server starts with everything on it and the
  phone connects to it by itself. After paying, the page goes to your list of computers instead
  of staying on **Subscribe** as if nothing had happened.
- **A topic named in an answer is its badge more often.** The assistant wrote some topics as
  plain words you could not click, above all the topic you were in. It is now asked to write
  every topic it names as its link. Conversations started before this update keep the old habit
  until they start afresh.

**Try this**

- On the phone, open **Settings**, then **AI accounts**, and tap ChatGPT under "New chats use".
  Start a new chat: it answers with ChatGPT. **Set up** next to an AI you have not used yet
  installs it and signs you in from the phone.
- If your Majordome server's subscription ended, open **Settings** on the phone and tap the
  server: **Subscribe again** brings it back with your notes.

## 0.10.98

**New**

- **Talk from the phone's home screen.** While "Ask anything" is empty, the button beside it
  starts a conversation: a new chat opens, already listening.

**Changed**

- **Today on the phone is about what is coming.** The date, the arrows and the journal are gone
  from it. It lists your reminders with their time in front, the to-dos still open, and your
  routines. Press + beside Reminders or Routines to add one; hold a row to run or edit it.
- **Today's page is one tap away, and you can write in it.** The row above "Write a line…" opens
  today's note as you wrote it. Tap anywhere in it to write: **To-do**, **List**, **Title** and
  **Indent** shape the line you are on, **Done** saves. **Yesterday** at the foot goes to earlier days.
- **A line you add to the day's note lands as you typed it,** on the phone and on the computer.
  It no longer gets the time in front.
- **The first time you use the voice, the phone says what it is for.** The sheet that offers
  the download now explains that the voice reads replies aloud and lets you talk hands-free,
  with the size underneath.

**Try this**

- On the phone, open Today and press + beside Reminders. Pick a time and say what to come back
  with.
- Write a line from Today, open Today's page, tap the line and turn it into a to-do.
- On the phone, open Majordome and press the round button at the bottom right of home, then
  say something.

## 0.10.97

**Changed**

- **After you get a server, the phone takes you through two steps.** "Your server is ready"
  now asks one thing at a time: first your AI (Claude, ChatGPT or Gemini, or **Later**), then
  your notes, then **Start chatting**. Each answer stays on the page as you go. The same two
  steps show on home when a computer still needs setting up.
- **Signing in to ChatGPT or Gemini from the phone opens the page for you** and says what to
  bring back, with a **Paste** button. Cancelling a sign-in no longer reads as a failure.

**Fixed**

- **Notifications show on an Android phone while Majordome is open.** "Send a test" pressed
  from the app showed nothing on Android, and so did anything that arrived while you were in
  the app. Nothing to update on the phone.
- **ChatGPT's sign-in page says Majordome.** It asked to "Connect your T3 Code to ChatGPT",
  and the page that brings you back said T3 Code too. So did messages about an AI account
  that is off, not installed or out of date.

- **On the phone, you can allow what the assistant asks for.** When it asked before changing
  a setting, or to open one of your private documents, the phone showed a box to type a
  value in, so the only answer was no. It now shows the same card as the computer: **Allow**
  (or **Allow once** for a document) and **Don't allow**. The Set-up chat on the phone can
  change settings again.
- **Replies the assistant offers are buttons on the phone.** An answer that ended with
  "Replies: Yes, set it | No thanks" showed that line as text. The line is gone, and each
  reply is a button under the latest answer: a tap sends it.
- **A link to a Settings page opens that page on the phone.** Passwords and keys, Archived
  chats, Your account, Computers, Notifications, Routines and About open, as the Claude plan,
  look and language, and voice already did. For a page only the computer has, the phone
  now names it: "Skills is on your computer".

**Try this**

- On the phone, open Settings, press the button at the top right and ask "Let routines work
  for up to 45 minutes", then press **Allow** on the card.
- On the phone, ask for a reminder without saying when. When the answer ends with a
  question, tap one of the replies under it.
- On the phone, ask "Where do I keep my passwords?" and tap the link in the answer.
- On the phone, with a new server, press **Later** on "Your AI", start your notes, then sign
  in to an AI from the card on top of home.
- On an Android phone, open Settings, then Notifications, and press "Send a test".

## 0.10.96

**New**

- **Setting up Majordome is a short conversation.** The first screen on the computer no longer
  shows a form. Majordome asks one thing at a time: your name, which AI it should think with,
  where to keep your notes, then what you want help with first. Each answer stays above as you
  go, and what you ask last becomes your first chat.
- **Run Majordome on ChatGPT or Gemini, not only Claude.** The welcome page on the computer and
  set-up on the phone offer Claude, ChatGPT and Gemini. Pick the plan you pay for: Majordome
  installs what it needs and takes you through the sign-in. One signed in is enough.
- **Gemini signs in with a link and a code,** so it works on a server with no screen, and from
  the phone. A Majordome server has it installed already.
- **The phone names the AI you use.** Settings says "ChatGPT plan" or "Gemini plan" where it
  said "Claude plan", and lists all three so you can add one, change account or sign out.
- **ChatGPT and Gemini are called that,** not Codex and Antigravity, on the welcome page,
  Connections, the overview, the model levels and the phone.
- **Connections stops talking about Claude when you do not use it.** With ChatGPT or Gemini
  alone it no longer asks you to sign in to Claude, and apps you connected through Majordome
  show on "what your assistant can see" whichever AI answers.
- **Routines on Gemini run without stopping to ask** before using Majordome's own tools or a
  connected app.

**Changed**

- **Setting up a server on the phone shows its steps.** After you subscribe, the page lists
  Subscribed, Making your server, Starting Majordome and Connecting this iPhone, and ticks each
  one as it really finishes, instead of one line at the top of an empty page.

**Try this**

- In Settings, About, hold the version number, press **Open** beside "Open as a new owner", and
  answer Majordome's four questions.
- On a new computer or a new server, press **Set up** next to ChatGPT or Gemini instead of
  signing in to Claude, then ask "what is in my journal today?".
- On the phone, subscribe to a Majordome server, or connect to the one your account has, and
  watch the steps tick.

## 0.10.95

**Changed**

- **Your account on the phone asks "Where does Majordome run?"** when your account has no
  computer yet. **On my computer** lists three steps and names the email to sign in with; a
  Majordome server is its own row. Coming back to the app checks again by itself. Sign out and
  **Delete my account** are now ordinary rows, with delete on its own in red.
- **"Where things stand" is a card.** Above a topic's chat, it now sits in its own rounded box,
  lined up with the replies under it, with when it was updated beside its name.
- **The sidebar shows when you are signed in.** The account button at the bottom is your
  initial in a filled circle once you are signed in, and its tooltip is your email. Signed
  out, it stays the outline of a person and says "Sign in".

**Fixed**

- **Subscribing on the iPhone after deleting your account works again.** If your Apple account
  was still paying for a server whose Majordome account you had deleted, Subscribe said the
  purchase belonged to another account, and no account could use it. The account you are
  signed in to now takes the subscription and gets its server.

- **Open as a new owner no longer stops on "Keychain Not Found".** The second Majordome that
  Testing opens now has a keychain of its own in its empty home, so macOS has somewhere to keep
  its secrets and asks nothing.

**Try this**

- On a phone signed in to an account with no computer, open Your account.
- Open a topic and look at the top of its chat.

## 0.10.94

**Changed**

- **The phone's message box says "Everyday", not a model's name.** The button shows the level
  the chat is on: Quick, Everyday or Powerful. Tapping it offers those three and nothing else;
  every model and its options are behind "Other models".
- **Your account, in Settings, is one list.** Under your email, **Your computers** shows this
  computer and every other one in your account by name, each with what it needs: add it, give
  it an address so your phone can reach it, or connect to it.
- **The phone's first screen says you are signed in.** The account row reads "Signed in as"
  with your email, and **Sign out** is right under it.

**Fixed**

- **Canva connects.** Pressing Connect next to Canva ended on "Invalid redirect URI". Canva only
  lets a sign-in come back to the computer itself, so it is now offered on the computer Majordome
  runs on, and no longer in the catalog of a server you reach from elsewhere.
- **A server that is gone no longer locks you out of chatting.** When the server that kept your
  conversations can't be reached, the notice now has **Use this computer**: this computer takes
  over your conversations and routines. Before, it only told you to wait, even after the server
  had been removed or its subscription had ended. One click also showed the notice twice.

**Try this**

- On the phone, open a chat and look at the button left of the microphone, then tap it.
- In Settings, Connections, App catalog, press Connect next to Canva.
- Open Settings, then Your account, on the Mac.
- If New chat says your server can't be reached, click **Use this computer** on the notice.

## 0.10.93

**New**

- **A Testing page in the Mac app and the browser, out of sight.** Hold the version number in
  Settings, About, as on the phone. **Start over as new** signs you out and forgets every other
  computer; this one keeps its notes. Signed in, **Empty the list** clears the servers your
  account remembers, for when one was deleted elsewhere.
- **Open as a new owner, in the Mac app.** The same page opens a second Majordome on an empty
  home: no notes, no account, no assistant signed in, as on a Mac that never had it. It leaves
  your own Majordome, its notes and its background service alone, and starts empty again each
  time you open it.
- **Sign in with Apple.** The sign-in screen offers Apple beside Google and your email, on the
  phone, the Mac app and the website. No update is needed.
- **An app catalog on the Connections page.** The apps you can connect have their own section,
  under the ones already connected. It now holds Notion, Linear, Atlassian (Jira and Confluence)
  and Canva beside Granola. Connect one and it moves up to Apps.

**Try this**

- In Settings, About, press and hold the version number, then press **Open** beside "Open as a
  new owner" and go through the welcome page as someone new.
- Open Settings, then Connections, scroll to App catalog and connect an app you use.

## 0.10.92

**New**

- **Take a photo into a chat, on the phone.** The "+" beside the message box starts with "Take a
  photo": the camera opens and the photo lands in your message like one from the library. The
  camera button beside home's box takes a photo and opens a new chat holding it, with what you
  had typed, ready for your question.
- **Notifications in the phone apps.** Settings on the phone has a ninth row, Notifications,
  with one switch: "Notifications on this phone". The phone asks your permission when you turn
  it on, not before. You are told about the same things as in a browser: a chat is waiting
  for you, "Start my day" is ready, the assistant couldn't finish, and what you asked to be told
  about. Tapping one opens that chat. Nothing shows for the chat you are already looking at.
- **The phone is in your computer's list.** "Devices that get notifications" on your computer
  shows the phone app next to your browsers, with the same Remove.
- **It says when it can't.** A computer running an older Majordome, or one with no way to reach
  Apple or Google, shows "Your computer can't send them yet" on the phone. Until Majordome's
  own sending keys are in place, that is what every phone shows.

**Try this**

- On the phone, tap the camera beside "Ask anything…", photograph a receipt, then write "file
  this" and send.
- On the phone, open Settings, then Notifications. Until the sending keys are in place it says
  "Your computer can't send them yet"; after that, turn the switch on and press "Send a test".

## 0.10.91

**New**

- **Connect Granola without leaving Majordome.** Settings, then Connections, has an **Apps**
  section. Press **Connect** next to Granola, approve in your browser, and your assistant can
  read your meeting notes and transcripts. It works with whichever AI you use, on the computer
  you connected it on.
- **Routines only read from a connected app.** In a chat you are in, the assistant can also
  change things there, such as renaming a meeting. A routine cannot, until you turn on
  "Let routines make changes in Granola" for that app.
- **Disconnect** removes Majordome's access at the app itself.

**Try this**

- Connect Granola, then ask in a new chat: "what was my last meeting about?"

## 0.10.90

**New**

- **The phone opens on your topics, like a messaging app.** No more bar at the bottom. One list:
  what needs you on top, then your topics in your own order, each saying where it stands, with
  one box at the bottom to ask anything. Settings is the round button at the top, next to
  search.
- **What needs you rises to the top.** A chat waiting for your OK, for an answer, or with a new
  reply moves into "Needs you". A short request can be answered right there with OK or Not now;
  anything longer opens the chat.
- **Today is one page.** A strip under the title says what is left to do and which routine ran
  or runs next; tap it for the day: to-dos, routines, journal, and "Write a line…" at the
  bottom. The Overview and Journal switch is gone.
- **Routines show on Today.** Each one says when it last ran or runs next. Tap one to open its
  chat; hold it to run it now, edit it, or hide it from the list of chats.
- **Settings on the phone is eight rows.** Your computer and your Claude plan come first and say
  how they are doing. Each computer's own page holds its switches, such as how much the
  assistant asks before changing things.
- **Ask about your set-up.** The button at the top of Settings opens one chat, kept for that,
  where you can ask "is my backup working?" or have a routine moved to another hour.
- **"I'm new here" on the phone's welcome page folds.** Tap it to see the ways to start.

**Try this**

- Open the phone app: your topics are the first thing you see. Tap the Today strip, tick a
  to-do, write a line, come back.
- In Settings, open your computer, choose "Ask every time", then ask the assistant to change a
  note: the request shows on the list with OK and Not now.
- In Settings, tap the button at the top right and ask "is my backup working?".

## 0.10.89

**New**

- **A topic the assistant looked in wears its badge.** When an answer draws on one of your
  topics, the topic's name shows in the answer on its colour, with its icon, on the computer and
  the phone. Click or tap it to open that topic.

**Try this**

- In a new chat, ask something one of your topics knows about, such as "what would be a good
  distance to run tomorrow?", and look for the topic's badge in the answer.

## 0.10.88

**New**

- **A Testing screen on the phone, out of sight.** Hold the version number in Settings, About.
  **Start over as new** signs you out and forgets every computer, so the app opens on its
  welcome again. Your notes and your account are not touched.

**Fixed**

- **A chat with no name yet reads "New chat" everywhere.** Some screens on the phone and the
  computer still said "New thread", T3 Code's word.
- **The code on the Welcome page's Phone step opens Majordome.** It opened T3 Code's app in the
  App Store. It now opens majord.me/open, where your phone signs in and finds your computer.
- **The account page and the guide no longer say a hosted server is by invitation only.** They
  now say both ways in: subscribe on majord.me/start, or enter an invite code.

**Try this**

- In Settings, About, hold **Version**, then press **Start over as new**.

## 0.10.87

**New**

- **The voice, on Android.** The speaker button under an answer reads it aloud, and the round
  button in an empty message box starts a spoken conversation: you talk, the assistant answers
  aloud and listens again. It is the same free voice as on the iPhone, made on the phone after a
  one-time 145 MB download. Music pauses while it speaks and comes back after; a call or another
  app taking the sound stops it. Play/pause on a headset cuts an answer short, and **Talk** on
  the app icon's menu opens a new chat that listens at once.

**Try this**

- On Android, press the speaker under an answer, accept the download, and listen.
- Press the round button in an empty message box and ask something out loud.

## 0.10.86

**New**

- **Today offers your first topic.** While your notes have no topic, Today shows "Start a
  topic" under the box, with the ready-made ones: Meals, Money, Health and others. On the
  computer, picking one asks you to confirm; on the phone it opens the topic's chat. The row
  is gone once you have a topic.

**Fixed**

- **On the phone, Claude's sign-in opens in your browser.** It opened as a sheet inside
  Majordome, which knows none of your accounts, so you had to sign in to Google or Claude from
  scratch. Your browser already has them. The box for the code stays in Majordome.
- **On Android, the payment page and "Manage subscription" open in your browser** too, for the
  same reason.
- **A topic's routine is no longer lit along with the topic.** With a topic open, the sidebar
  highlighted both its row and the routine under it, as if you were somewhere else.

**Try this**

- With new notes, open Today and press **Health** under "Start a topic".
- On the phone, with a server where Claude is not signed in, press **Sign in** on Today's
  Claude card: your browser opens. Approve, copy the code, come back to Majordome and press
  **Paste code**.

## 0.10.85

**New**

- **Manage subscription, on the iPhone.** Your account page and the server page have a
  "Manage subscription" link that opens Apple's own sheet, where a Majordome server's
  subscription is seen and cancelled without leaving the app.
- **Get a Majordome server from the Android app.** Under **Add a computer > No computer to
  leave on?**, sign in and press **Subscribe**. The payment page opens in a browser tab, with
  Google Pay when your phone has it; close it when you have paid, and the app makes your
  server and connects to it. It is the same subscription as on majord.me, cancelled on
  majord.me/server.

**Changed**

- **A new server is finished in the phone app, not in your browser.** Signing in to Claude opens
  Claude's page as a sheet over Majordome; close it and the box for the code is right there,
  with a "Paste code" button. "Start new notes" is a button on the same screen. Before, both
  happened on a web page in another browser tab. If Claude is signed out later, Today shows
  the same card.
- **The iPhone's Today is one box that talks to your assistant.** "Ask anything, or tell me what
  to remember", with the same four starters as on the computer. Sending opens a chat with your
  message already sent. Your lines for the day, the day arrows and "Write a line" moved to a
  **Journal** tab beside **Overview**. With no connection, what you send is kept as a journal
  line and reaches your assistant later.
- **On the iPhone, new notes ask your name in a sheet,** and nothing else. The three "how it
  works" steps, "Try a line" and the topic suggestions are gone from Today; topics start from
  **Chats**.

**Fixed**

- **On the iPhone's server page, signing in and subscribing are two steps you can see.** A
  single button used to change from "Sign in to continue" to "Subscribe" once you had an
  account, with nothing saying so. The page now shows "1. Sign in" and "2. Subscribe"; once
  you are signed in it shows your email with a tick, and Subscribe.
- **An Apple account that already pays for a server is told so before Apple's sheet.**
  Subscribing from a second Majordome account went through Apple's sheet and then said the
  purchase belonged to another account. The app now says, without the sheet, that this Apple
  account already pays for a server on another Majordome account.
- **A file on a server your computer cannot open has no "Open in" button.** A PDF or note on
  a Majordome server showed a VS Code button that did nothing but say "No SSH route".
- **Connecting an iPhone to the server you already have ends on your list of servers.** It
  used to stop on a nearly empty page saying "This phone is connected to your server", with
  a Done button to press.
- **Signing in on the phone finds the Majordome server your account already has.** The
  account page used to say "Your account has no computer yet", and the server page offered
  Subscribe; the server only appeared after pressing it. Both now show **Connect this phone
  to it** as soon as you are signed in.
- **The box for Claude's code is still there when you come back from the browser.** If the
  phone lost its connection while you were on Claude's page, the card was back to its **Sign
  in** button with nowhere to paste the code. The card now keeps its place.

**Try this**

- On the computer, open a PDF kept on your Majordome server: there is no VS Code button
  beside the path any more. A file on this computer still has it.
- On the iPhone, open Settings, then Your account, and press "Manage subscription".
- On an iPhone with no account, open "Get a Majordome server", press "1. Sign in" and sign
  up, then press Subscribe.
- On the iPhone, press **Plan my day** on Today, then go back and open **Journal**.
- On the phone, with a server where Claude is not signed in, open Today, press **Sign in** on
  the Claude card, approve, copy the code, close the sheet and press **Paste code**.
- On Android, open **Settings > Computers > Add a computer > No computer to leave on?** and
  sign in: the price appears on the card. **Subscribe** opens the payment page; closing it
  without paying brings you back with "No payment was found yet".

## 0.10.84

**New**

- **Majordome on Android, a first build.** The phone app now builds for Android as Majordome,
  with its own icon: Today with to-dos you can tick and a line you can add, your chats and
  topics, new chats, and the same Settings as the iPhone. It is an APK you install by hand,
  not a Play Store app. Not on Android yet: replies read aloud, talking with your assistant,
  and buying a server from the phone.

**Changed**

- **Your assistant no longer writes a saved number in full when you ask what it is.** Ask
  "what's my passport number?" and it answers with the first and last characters, such as
  `4*******1`, without reading the number, so it stays out of the chat history. It gives all of
  it when you say you need to type it yourself. It also uses the masked form whenever it
  mentions a saved key.

**Try this**

- Ask "what's my passport id?", then "give me all of it".

Not released yet.

- On the Mac, run `vp run mobile:apk`, then put `release/Majordome.apk` on an Android phone
  (`adb install release/Majordome.apk`, or send yourself the file and open it). In
  **Settings > Phone & notifications** on the computer, show the code and scan it from the app.

## 0.10.83

**New**

- **Start your note about you in one click.** While your notes have no `me.md`, the **About
  you** row in a chat's side panel and the top of the map have a **Start it from my notes**
  button. It opens a chat where your assistant searches your notes, writes the note and tells
  you what is still missing. On the iPhone the row says "Nothing yet"; the nightly tidy still
  starts the note for you.
- **New notes welcome you.** The first time you open Today on a new notes folder, on the
  computer or the iPhone, a small card asks what to call you, then shows in three steps how
  Majordome works. Your name goes into `me.md`. It shows once per notes folder, whichever device
  you finish or skip it on; notes you already had are not asked.
- **Talk with your assistant on the Mac and in the browser.** When the message box is empty, the
  round button where Send sits starts a conversation in that chat: you speak, it answers aloud,
  and it listens again. Stop talking and your words are sent, or press Send. Click the panel, or
  press `Space` or `Esc`, to cut an answer short. Answers come as a few short sentences, with the
  detail left on screen. When the assistant needs your approval or an answer, it says so and waits
  for you to answer the card; it never approves by voice. Closing the panel, leaving the chat or
  30 seconds of silence end the conversation, and words not yet sent stay in the message box.
  `Cmd+Option+V`, or **Start voice chat** in the command palette, does the same. It uses the voice
  that reads replies aloud, and transcribes wherever your dictation does.

**Changed**

- **A key saved on one computer says which one lacks it.** In Settings, Passwords and keys, the
  line under such a key now reads "Save it again to have it on this Mac too" instead of "to have
  it everywhere".
- **The iPhone's server screen offers your own server first.** "An always-on server" now shows
  two choices: your own server, recommended, with a guide at
  [majord.me/own-server](https://majord.me/own-server), and a Majordome server, as before.
- **The map's About you line is quieter:** a tinted line with the note's name set apart, in
  place of a sentence and a loud button.
- **"Saved to your notes" is one line.** Under a reply it says how many notes were saved; press
  it to see which ones.
- **The phone's first screen asks where you stand.** "Let's connect to your brain" is for someone
  who already has Majordome: sign in, or scan a code. "I'm new here" is for everyone else: use
  your computer, or get a Majordome server.
- **"Use your computer" tells you where to get Majordome for your Mac:** the address to open, a
  button that sends the link to your Mac, and the code to scan once it is installed.

**Fixed**

- **A new chat started by talking gets short spoken answers from its first message.** The first
  answer of a chat begun with **Talk** was written as if for reading.

**Try this**

- On the iPhone, open the server screen and press **Read the guide**.
- In any chat, look at **What this chat knows** on the right and press **Start it from my
  notes**.
- To see the welcome, start a second notes folder on a spare computer, or use a test
  server: it only shows on notes that are new.
- Open a chat, leave the message box empty and click the round button: ask what is on today, then
  press `Space` while it answers and ask something else.
- On a phone with no computer yet, press **Use your computer** and send yourself the link.

## 0.10.82

**New**

- **Your note about you fills itself.** If you had notes before `me.md` existed, tonight's "Tidy
  my memory" searches them for your name, address, phone, email, employer and household, starts
  the note, and lists each line in your feed with the note it came from. It does this once.
- **About you is on the map,** under Knows, as "Nothing yet" until the note has been started.

**Changed**

- **The map has a plainer name:** "What your assistant can see and do", in place of "What the
  assistant has here".

**Try this**

- Open the map from a chat (the three linked dots): **About you** is under Knows.
- Tomorrow morning, look for "Tidy my memory" in your feed and open `me.md`.

## 0.10.81

**New**

- **Talk with your assistant on the iPhone.** When the message box is empty, the round button
  where Send sits starts a conversation: you speak, it answers aloud, and it listens again. Stop
  talking and your words are sent, or touch Send. Touch the panel, or press play/pause on your
  headset, to cut an answer short. While you talk, answers come as a few short sentences, with the
  detail left on screen. When the assistant needs your approval or an answer, it says so and waits
  for you to touch the card; it never approves by voice. Closing the panel, leaving the chat, a
  phone call or 30 seconds of silence end the conversation, and words not yet sent stay in the
  message box. **Talk**, on the app icon's menu, opens a new chat that listens at once. It uses
  the same free voice as reading aloud, and needs iOS 26, or a computer or cloud model chosen for
  voice input. Not on Android yet.
- **Replies read aloud on the iPhone.** Under each answer, next to Copy, a speaker button reads it
  to you. Touch it again to stop. Code and tables are skipped, and a French answer is read in
  French. The voice is free and needs no key: it is made on the phone. The first time, Majordome
  asks to download it (145 MB, fetched once from GitHub). Choose among its voices, or remove the
  download, in **Settings > Voice > Speaking**. Not on Android yet.
- **Replies read aloud on the Mac and in the browser.** The same speaker button sits next to Copy
  under each answer, and `Cmd+Shift+U` (or **Read the latest reply aloud** in the command palette)
  reads the newest one. Press again to stop. The speech is made on your computer, by its graphics
  card. The first time, Majordome asks to download the voice (220 MB on most computers, fetched
  once). The button is not shown in a browser without WebGPU.
- **A note about you.** `me.md` in your notes folder holds what forms, bookings and letters ask
  for: your name, address, phone, work, household and emergency contact. Every chat starts
  knowing your name and contact details and reads the rest when a task needs it. Your assistant
  fills it as you mention things, and looks in your notes before it asks you.
  [About you](docs/user/about-you.md)
- **Passport, tax and bank numbers are kept encrypted.** They go in **Settings > Passwords and
  keys**, not in a note, and `me.md` only names them. Give a passport's last day and you are
  reminded before it expires.
- **The welcome page asks what to call you** and what you want help with first. Both are
  optional. Your name starts `me.md`, and what you want help with is sent as your first chat.

**Changed**

- **New notes folders start lighter.** The "run /brain-setup" placeholder and its command are
  gone, and the memory note starts with two headings instead of a template. Notes folders you
  already have are not touched.

**Fixed**

- **A number you type in a chat no longer ends up in your notes' history.** A chat's first words
  name the save of what it changed, so a passport number, an IBAN or a key typed there was kept
  in the history and in every backup. Long numbers and long unbroken strings are now left out.

**Try this**

- On the iPhone, open a chat, touch the round button in the empty message box and ask "What is on
  my plate today?". Touch the panel while it answers, then ask something else.
- On the iPhone, ask for something in French, then touch the speaker under the answer. Start
  dictating while it reads: it stops.
- In **Settings > Voice > Speaking**, press play beside a few voices and keep the one you like.
- On the Mac, press `Cmd+Shift+U` after an answer arrives and listen while you do something else.
  Open another chat: it stops.
- In a chat, say "My phone number is 06 12 34 56 78 and I live at 12 rue des Lilas, Lyon", then
  open `me.md`: both are under Contact. Start a new chat and ask "What's my address?".
- Say "My passport number is 19AB12345, it expires on 2 April 2031". Check that **Settings >
  Passwords and keys** lists `passport-number` with its last day, and that `me.md` has no number.
- If your notes are older than this version, ask "Fill in me.md from my notes."

## 0.10.80

**New**

- **A server you already have, in one command.** In **Settings > Your servers**, **Use a server I
  already have** gives one line to paste on any Linux server. It installs Majordome there, private
  to your Tailscale network, and ends with a link. Paste the link in **Add a computer**, then
  press **Move my notes to your server**: your notes are copied with their history and the two
  copies stay in step.
- **Pick a topic from a new chat on the iPhone.** Your topics are listed under "What's on your
  mind?". Touching one opens that topic's own chat, with what you had typed waiting in its
  message box.

**Changed**

- **Your servers is short again.** Under the list, **Add a server** has three lines: **Let
  Majordome host it**, **Rent one for me** and **Use a server I already have**. Each opens its own
  page with its steps, and a link back. Once your notes are on a server, only the last line stays.
- **Settings has more room.** Its window is a little wider and taller on a large screen, and the
  assistant beside it starts narrower. Drag its edge to widen it; the app remembers.
- **New chat on the iPhone is a softer blue.** The button is washed with the accent colour rather
  than filled with it.

**Try this**

- Open **Settings > Your servers** and click each of the three lines under **Add a server**.
- On a server you rent, paste the line from **Use a server I already have**, then add it with the
  link it prints.
- On the iPhone, touch New chat, type a line, then touch a topic and send.

## 0.10.79

**Changed**

- **The map lists skills by name.** An opened **Skills** box used to show every description at
  once. It now shows the names; click one to read what it does. The same goes for any box whose
  lines carry long notes.
- **On the iPhone, an empty Chats tab opens on Start a topic.** The ready-made topics come first,
  and **Start a chat** is underneath.
- **A first Today on the iPhone is no longer blank.** Until you have a chat, an empty Today offers
  three lines to try (a touch writes one in the box) and the ready-made topics. Touching a topic
  adds it and opens its chat.
- **The iPhone's bottom bar has words.** Today, Chats and Settings are written under their icons,
  the one you are on has a filled icon, and New chat is the one coloured button.

**Try this**

- Click the three linked dots at the top of a chat, open **Skills**, then click a name.
- On the iPhone, look at the bottom bar: each icon has its word under it.

## 0.10.78

**New**

- **The map of what the assistant has opens at once.** The three linked dots at the top of a chat
  now open the map in a window, drawn by Majordome itself: no message is sent and the assistant
  is not asked. It also shows the assistant's own tools (files, web search, browser, routines)
  once a chat has run with Claude.
- **A better-looking map.** Each box has its own icon tile, lines end in a dot on the box they
  reach, and they draw in when the map opens. A box now opens and closes smoothly, and the lines
  follow it.
- **The map is on the website.** majord.me shows an example you can click, under "See what your
  assistant has."
- **Start a topic from the iPhone.** An empty Chats tab now says what a topic is and offers the
  ready-made ones: Meals, Money, Health, Trips, Home and paperwork, Job search, People. One touch
  adds it, with its folder and starter notes. Once you have chats, the ones not added yet are
  under **Add a topic** at the bottom of the list. The routine that comes with some of them is
  still added from the computer.

**Try this**

- Click the three linked dots at the top of a chat, then click **Memory note** or **Skills**.
- On the iPhone, open Chats and touch **Money**, then open it and say what you pay each month.

**Fixed**

- **The iPhone welcome no longer asks you to sign in when you already are.** Its first row is now
  **Your account** with your email, or **Connect to** your computer when your account lists one.
- **Subscribing on a TestFlight build makes the server.** The purchase went through at Apple, then
  the app said "Apple took the purchase, but Majordome could not confirm it yet", every time. Test
  purchases are now found. One made before this is picked up when you next open the app, or with
  **Restore purchases**.

## 0.10.77

**New**

- **Usage: what your assistant used, and on what.** A page under the three dots (pin it to keep it
  in the rail), also in the command palette. It opens on the last 30 days: the total, a chart by
  day and the split by AI and model. Under **Breakdown**, **Routine** says what each routine and
  reminder used and how many times it ran, and **Topic** says what each topic used, with the other
  chats in a row of their own. **Outside Majordome** is the same AI used elsewhere on that computer,
  such as in a terminal. When your plan reports its limits, small gauges above the list show how
  much of the session and of the week is used; click them for the detail. Money is an estimate at
  API prices, not a bill. Usage from before this version is cut the same way, as far back as the
  chats still exist.
- **Skills you can browse.** The Skills page is now one short line per skill: its name, when it is
  used, and whether your assistant wrote it or it came from Majordome. A search finds one by name,
  tabs narrow to one origin with a count each, and clicking a skill shows its steps as readable
  text. Skills waiting for your yes stay on top. One you stopped using now sits under **Off** with
  **Use again**, apart from the ones your assistant just wrote. Skills is also under the three
  dots, where you can pin it.
- **A "?" at the foot of the icons.** It opens a short menu: **What's new**, **Guides** and
  **Report a problem**. After an update it carries a blue dot until you have opened What's new. On
  a phone it is beside Settings at the foot of the chat list, and all three are also in the
  command palette.
- **Report a problem.** It opens a new report on GitHub with your version and what you run the app
  on already filled in. Nothing from your notes or chats is sent.

**Changed**

- **What's new puts "Try this" first.** The things worth trying are in a box at the top. Below the
  notes, the five versions before are folded, one click each, and **Full changelog** has the rest.

**Fixed**

- **The search box in Settings stands out.** It has its own shade, lighter or darker than the
  list under it, and a thin outline while you type in it.

**Try this**

- Open **Skills** from the three dots, type a word in **Search skills**, then click a skill to
  read its steps.
- Click the **?** above Settings, then **What's new**, and open one of the earlier versions.
- Click the three dots in the rail, open **Usage**, then **Routine** under Breakdown to see what
  "Start my day" costs you.
- Open Settings and look at **Search** above the list of pages.

## 0.10.76

**New**

- **An icon for the map of what the assistant has.** The three linked dots at the top of a chat ask
  for the drawing in one click, so there is no sentence to remember. On the iPhone it is **What the
  assistant has here** in the chat's menu.

**Try this**

- Open any chat and click the three linked dots beside its title.

## 0.10.75

**New**

- **Library: every file in one place.** A new page lists what is kept with your notes that is not
  a note (bills, scans, spreadsheets, pictures) and what you attached in any chat, newest first.
  Tabs sort them by kind, a list beside them narrows to one topic, and a search finds a file by
  its name. Pictures show as themselves. Click a file to open it; the small button on it goes to
  the chat or topic it came from. Library is under the three dots, where you can pin it.
- **Unread chats, in one place.** A chat with a reply you have not read is listed under **Unread**
  at the top of the sidebar, with a count. The group is there only while something is unread. The
  Chats page has an **All / Unread** switch that lists the same chats. Opening a chat takes it out
  of Unread; **Mark unread** in a chat's menu puts it back.
- **A "New" line where the unread part starts.** A chat with an unread reply opens on a thin line
  labelled New, above the first thing you have not read, instead of at the very bottom. It replaces
  "New since you were last here", stays while you are in the chat, and is gone the next time.
- **Two more ready-made routines.** **A note worth rereading** brings back one older note each
  Wednesday and says why it matters now. **To-dos left behind** lists, each Friday, the to-dos
  that have waited longest and asks which to drop.

**Changed**

- **Ready-made routines are picture cards.** On **Routines**, each ready-made routine is now a
  card: a small drawing of what you get, its name, and one sentence saying when it runs and what
  it does. Click a card to add it. The last card, **Your own**, hands the assistant a routine you
  describe in words. With no routine yet, the cards are the page; otherwise they come after your
  list.
- **Connections shows each service as a card.** Settings > Connections now lays out your AI
  accounts, Gmail, Calendar, Drive and your backups as cards with their own mark, their state, and
  one button: "Sign in", "Set up" or "Manage", which opens the place where that is done.
- **Download a file the assistant names.** Right-click a file in an answer and choose "Download"
  to save a copy on the device you are reading on, also when the file lives on another computer or
  on your server.

**Try this**

- Open **Library** from the three dots, pick **Images**, then one of your topics.
- Ask something in a chat, then go to Today before the answer is there. When it arrives, open the
  chat from **Unread** in the sidebar and look for the New line.
- Open **Routines**, scroll to **Add a routine** and click **To-dos left behind**.
- Open **Settings > Connections** and press "Set up" on Google Drive.
- Ask the assistant to write a short file, then right-click its name in the answer and choose
  "Download".

## 0.10.74

**Changed**

- **What the assistant has is drawn as a map.** Asked to show what it knows, can do and can reach,
  the assistant now shows a map with this chat in the middle and a line out to each thing: your
  instructions, its skills and notes on one side, its connections and tools and what it can reach
  on the other. A dotted line means it has only the names, or must ask you first. Majordome draws
  the map itself, so it looks the same every time, in your language, on the computer and the phone.
- **The boxes of the map open.** Click a box with an arrow to see what is behind it: the start of
  your instructions, the memory note and the daily notes it read, each skill with when it is used,
  where each other topic stands, each connection and whether it needs sign-in, the topic's files,
  and what each saved key and private document is for. Click again to close it. A key's value and
  what a private document says are never shown.

**Try this**

- In a topic, write "Show me a diagram of what you know, what you can do and what you have access
  to here." Then click **Memory note**, **Skills** and **Saved keys**.

## 0.10.73

**New**

- **Ask to see what the assistant has.** In any conversation, ask it to show what it knows, what
  it can do and what it can reach. It draws one diagram of three groups: what it read before your
  first message (your instructions, its skills, the memory note, today's note, this topic's notes
  and the names of your other topics), what it can use (the connections of your AI account, and
  its own tools), and what it can reach (this computer, your notes folder, the topic's files, your
  saved keys and private documents, by name). The lists come from Majordome itself, not from what
  the assistant believes about itself, and never show a key or the text of a note.

**Try this**

- In a topic, write "Show me a diagram of what you know, what you can do and what you have access
  to here."

**Changed**

- **The iPhone app opens on a welcome.** A phone with no computer yet shows what Majordome is, in
  the words and the lettering of the website, and the ways in: **Sign in**, **Scan a code**, and
  **Get a Majordome server**.
- **A reinstalled iPhone app starts clean.** iOS keeps an app's saved computers and sign-in when
  you delete it, so a new install used to open on a computer it could not reach. It now forgets
  them and opens on the welcome. Updating the app changes nothing.
- **"Your computer can't be reached" is no longer a dead end on the iPhone.** Under **Try again**
  are **Your computers** and **Your account**.
- **The iPhone page for getting a Majordome server is redrawn.** Three short lines say what a
  server gives you; the price, the button and the small print stay at the bottom of the screen.

**Fixed**

- **On the iPhone, the app no longer forgets that you are signed in.** After pressing
  **Subscribe**, or when a purchase was still waiting at launch, the app showed **Sign in to
  continue** and the sign-in form answered "You're already signed in".
- **On the iPhone, error messages can be read.** On Today, Your account and the server page they
  were written in a red so pale it could not be seen.

## 0.10.72

**New**

- **Today shows what is going on.** Under the box where you start a chat, two short lists: **Needs
  you**, the chats where the assistant asked you something, wants your OK, could not finish, or
  has a reply you have not read; and **Working**, the chats and routines it is busy with right
  now. Click one to open it. When nothing is going on, nothing is shown. Chats on all your
  servers are included.

**Try this**

- Ask something on **Today**, come back to Today while it works, and watch the chat move from
  **Working** to **Needs you** when the answer is ready.

## 0.10.71

**New**

- **Routines shows your week.** Above the list, seven days: what ran and how it went (done,
  couldn't finish, skipped, stopped), and what is still to come, reminders included. The arrows
  move a week at a time. Click a run that happened to open its chat, or one still to come to see
  its routine. On a phone the days are a list. Each server starts keeping its runs with this
  version, so earlier weeks show only each routine's last run.

**Fixed**

- **Update no longer offers what it cannot do.** On a server we run, or one you run from our
  image, Claude and Codex come with the server and only a server update changes them. The app
  offered to update them anyway, and it failed every time with an npm error. It now leaves them
  out.

**Try this**

- Open **Routines**, press **Run now** on one, and watch it land on today.
- After your servers are on this version, click **Update** when a newer Claude is out: the
  servers should not be listed for Claude, and nothing should fail.

## 0.10.70

**New**

- **An update says so.** When a new version is waiting, the round arrow at the foot of the chat
  list becomes a tinted button that reads "Update", or "Restart to update" once it is downloaded.
  In a narrow list it shrinks back to the icon.

**Try this**

- Wait for the next version after this one, then look at the foot of the chat list.

## 0.10.69

**New**

- **Your pages are icons down the left edge.** Today, Notes, To-dos and the rest moved out of
  the chat list into a narrow strip beside it, with Settings at the foot, so topics and chats get
  the room the page names took. The three dots list every page; the pin beside each one puts it
  in the strip or takes it out. Your choice is kept on this computer. On a phone the same icons
  run across the top of the menu.

**Fixed**

- **The AI drawing says a little more.** AI accounts shows the Claude and ChatGPT logos,
  Connections says "Gmail, Calendar, MCP", and Skills says "What it knows how to do". The boxes that carry
  this get more of the width, so nothing is squeezed in a narrow window.

**Try this**

- Open Settings, AI, with the Assistant panel open beside it.
- Click the three dots in the left strip and unpin a page you never open. It stays in that list.

## 0.10.68

**New**

- **Passwords and keys and Private documents each start with a drawing.** Three boxes say how it
  works: you save a key, it is kept on your computers, the assistant uses it without seeing it;
  and for a private document, the assistant asks, you say yes each time, it opens for that task
  only.

**Fixed**

- **Names in the drawings are no longer cut off.** In a narrow window "The assis…" and
  "Connecti…" were unreadable. A name now wraps onto more lines, and the boxes are a little
  taller and wider.
- **Fewer words in Settings.** The overview pages have one line of introduction and no headings
  over the drawing and the list; the boxes show names only, and the second "Open" link is gone.
  The line under the window sketch and the one explaining "Main" are removed. A server that is
  fully set up no longer has a "Setup" section. The warning about routines running twice, the
  empty list, and the "Remove from this app" question are shorter.

**Try this**

- Open Settings, Files & credentials, then each of its two pages.
- Open Settings, AI with the Assistant panel open beside it, so the page is narrow.

## 0.10.67

**New**

- **Change your mind and get refunded, from the page.** For 14 days after you first subscribe on
  the website, [your server's page](https://majord.me/server) has "I changed my mind: stop it
  and refund me". Anything you paid comes back to your card, the subscription ends and the
  server is stopped; your notes are kept for 30 days so you can get them out.

**Changed**

- **A Majordome server is €14 a month.** It was €12, which did not cover what the server costs
  to run. New servers are also smaller and in Amsterdam, which is what keeps the price there.
  The first 7 days are still free. Anyone already subscribed keeps their price and their server.

**Fixed**

- **A screen the assistant names in bold is a link, in every conversation.** In 0.10.66 the link
  only appeared when the assistant chose to write one, and a chat begun before the update, or one
  run by a server that had not updated, never did. Now the app itself links the name: "go to
  Settings, then **Phone & notifications**" opens that page, and so do Routines, Reminders,
  To-dos, Reading list and What it did. It works on answers already in your chats.

**Try this**

- Open the assistant, look at its earlier answer about setting up your phone, and click
  **Phone & notifications**.
- On [majord.me/server](https://majord.me/server), in the first 14 days, look for the line
  saying until when you can change your mind.

## 0.10.66

**New**

- **The assistant links the screen it sends you to.** When something is yours to do, such as
  pairing a phone or signing in, it used to write "open Settings, then Phone & notifications" and
  leave you to find the page. The name is now a link: click it and that page opens. It works for
  the pages of Settings and for Routines, Reminders, To-dos, Reading list and Notes. On a phone,
  tapping it says the page is on your computer.

**Fixed**

- **The "This app" page shows the window, not a made-up diagram.** Its drawing joined Voice and
  Keyboard shortcuts to General with lines that meant nothing. It is now a sketch of the
  Majordome window with each setting named on the part it changes: Writing messages and Voice
  on the message box, Browser on the page beside a chat, General and Appearance on the window
  itself. Each name opens its page.
- **The boxes in the drawings open their pages.** On the Notes, AI and You and your devices
  pages, click "Back up my brain", "Connections" or a server in the drawing to go straight to
  it. A box that is not a page, such as "You", stays a plain box.

**Try this**

- Ask the assistant "connect my phone", then click **Phone & notifications** in its answer.
- Open Settings, select **This app**, and click a label in the sketch.
- Select **AI** and click "Connections" in the drawing.

## 0.10.65

**Fixed**

- **A part of Settings slides open and shut.** Its pages used to appear and vanish at once. They
  now slide over a fifth of a second, and the small arrow turns with them. With "Reduce motion"
  on in your system settings, they still switch at once.

**Try this**

- Open Settings and press the small arrow at the end of "This app" a few times.

## 0.10.64

**Changed**

- **The iPhone app no longer carries T3 Code's widgets.** They showed a coding agent's activity
  and plan usage, and never worked in Majordome. Sharing something to Majordome from another
  app is unchanged.
- **The iPhone app no longer says "Beta" beside its name.** That badge came from T3 Code.

**New**

- **You choose the main server.** On Your servers, each server that has your notes and a
  signed-in AI now has "Make main". The server you pick runs your routines, answers the
  assistant and keeps your chats; the one that did it before is told to stop straight away. Every
  computer keeps its copy of your notes. To change back, press "Make main" on the other one.
- **The phone on the drawing opens its settings.** Click your phone on Your servers to go to
  Phone & notifications, where it is set up.
- **Settings is six parts, and nothing else until you open one.** The left side now reads: This
  app, Notes, Files & credentials, AI, You and your devices, Others. A part's pages show when
  you open it. Others holds what used to be under Advanced, plus Status, About and Archived
  chats. Browser and Keyboard shortcuts moved into This app, and Passwords and keys into Files &
  credentials. Settings still opens on Status.
- **Four parts explain themselves.** Select This app, Notes, AI or You and your devices: a page
  says in a few lines what the part is, shows a drawing of how its pieces fit together, and
  lists its pages with a line about each. You and your devices shows your real computers, phone
  and servers.

**Try this**

- Open Settings, Your servers and press "Make main" on a server that is not the main one. Check
  the "Main" mark moves, then that a routine runs there and not on the old one.
- Open Settings and select **AI**: its page opens and its three pages unfold beside it. The
  small arrow at the end of a part's row folds it again.
- Select **Others** to find Status, Computers, Labs and the rest.
- Search still finds every page, whichever part it is in.

## 0.10.63

**Fixed**

- **Your servers warns when two computers run the same routines.** If a move of your routines
  never reached one of your servers, that server went on running them, and each routine ran
  twice with nothing to say so. The page now says which two, and two buttons let you keep one:
  "Only on your Majordome server" or "Only on your server". The other is told directly and
  stops. Both servers need this version.
- **Short settings pages lost their row of section links.** The links under a page's title
  ("Your servers · Setup · Bring your notes back") now show only on a page long enough to need
  them, about a screen and a half or more.
- **A server Majordome hosts no longer shows where it is hosted.** Its row on Your servers says
  "Majordome looks after it" and no address.

**Try this**

- Open Settings, Your servers. If a warning about routines running in two places is at the top,
  choose where they should run and check the warning goes away.

## 0.10.62

**New**

- **Your servers has a drawing, with your phone on it.** At the top of the page: this Mac and
  your phone on the left, your servers on the right, and a line for what opens what. A dashed
  line or box means "not reachable" or "not set up yet".
- **The main server is marked.** "Main" is on the computer where the assistant answers and your
  chats are kept, in the drawing and in the list.

**Fixed**

- **Your servers no longer shows a finished checklist under "Done".** The steps to set a server
  up are now called "Finish setting up your Majordome server" (or your server's name) and show
  only while something is left. Once it is all done, a short "Setup" section says so in one
  line, with the link to set up your phone.

**Try this**

- Open Settings, Your servers and look at the drawing: is "Main" on the server you expect, and
  does your phone's line go to the server it opens?
- Open Settings, Your servers. With a server fully set up, the four numbered steps are gone and
  "Setup" says it is finished.

## 0.10.61

**New**

- **Majordome is blue now, not orange.** In the dark theme, buttons, headings and the selected
  page are a soft blue on the dark ink of the logo. In the light theme they are a deeper blue on
  white. Orange sat too close to the amber of a warning. Blue is none of the colours that mean
  something, so a green "fine", an amber warning and a red error each stand out at once. The
  line around the message box and its ring while you type are blue too.

**Fixed**

- **On the phone, signing out disconnects every computer.** A phone used to stay connected
  to its computers after you signed out, so the notes and chats were still there, even after
  signing in as someone else. **Sign out** now leaves a clean phone: every computer is
  disconnected, whichever way it was added. Nothing is deleted on the computers.
- **On the phone, a removed computer's notes no longer stay on screen.** The phone keeps a copy
  of today's note and your topics so Today opens with no connection. That copy was kept after
  the computer was removed, in Settings or by signing out, so its topics were still listed. It
  is now forgotten with the computer, along with any lines still waiting to be sent to it.

**Try this**

- Look at a page with a warning, such as Settings, Your account when your phone cannot reach
  this Mac: the amber dot stands apart from the blue button beside it. Then switch between
  light and dark in Settings, Appearance.
- On the phone, open **Settings > Your account** and press **Sign out**: Today and Chats are
  empty. Sign in again and press **Connect** to bring a computer back.

## 0.10.60

**New**

- **The message box is easier to find.** It has a thin warm line along its edge, and it lights
  up with an orange ring while you type in it. Nothing moves or blinks.
- **The app tells you what changed after an update.** The first time it opens on a new version,
  a note says "Updated to version …" with a **See what's new** button. It opens that version's
  notes from this page: what is new, what was fixed, and what to try. The note shows once per
  version, and never on a first install.
- **What's new is also in Settings, About**, so you can read the notes again whenever you want.
  The command menu finds it too: type "what's new" or "changelog".
- **On the phone, a chat speaks plainly in more places.** A question from Majordome now says
  "Majordome has a question" and "Send my answer". Messages you write while it is still replying
  are "waiting", not "queued". Stopping a reply that won't stop explains itself without "turns"
  or "processes". A long chat says "Earlier messages summarised" instead of counting tokens.
- **On the phone, the Chats list says what happened.** After you mark a chat as done, snooze or
  unpin it, the notice says "Marked as done", "Chat snoozed" or "Chat unpinned". A chat you have
  not named yet is called "New chat" when you delete it. Hiding a routine from Chats tells you
  where to find it again, with Undo.
- **On the phone, adding a computer is clearer.** After you scan the code, the phone says it is
  connecting instead of asking you to scan again. On an iPhone the keyboard no longer hides the
  code and the Connect button, and Return on the address takes you to the code.
- **On the phone, allow, and see it register.** The answer you tap on an approval shows it is
  being sent.
- **"Your server" is now "Your servers", and lists all of them.** The page used to show only the
  one server it had set up or moved your notes to. It now starts with every server this app is
  connected to: its address, whether the app can reach it, whether it has a copy of your notes
  and runs your routines, and whether it is signed in to an AI account. **Add a computer** adds
  one you already have, and **Remove from this app** forgets one, without a visit to Advanced,
  Computers. With several servers, the steps below say which one they are about.

**Fixed**

- **Labs no longer offers "Share a chat with a guest".** It needed T3 Connect, which Majordome
  does not have, so the switch could never work.
- **On the phone, renaming a computer saves on the first tap.** Save lights up only when you
  changed something.
- **On the phone, a computer that refuses or doesn't answer says why in plain words,** and what
  to do next, without a technical address in the middle. "Check again" on Your account now tells
  you when it still finds no computer.
- **On the phone, small things are easier to hit:** the Working, Snoozed and Done labels, "Show
  more", the ✕ on an attached photo or file, and the stop button on a question.
- **On the phone, a Chats list with nothing left but closed topics** now offers to start a chat
  instead of staying blank.

**Try this**

- Open any chat and click in the message box: it should light up, then go quiet again when you
  click elsewhere. Try it in the Assistant panel and in the light theme too.
- Swipe a chat to mark it as done and read the notice at the bottom, then tap "Done" to fold
  that section.
- Touch and hold a routine, choose "Hide this routine from Chats", and tap Undo.
- Write two messages while Majordome is still answering, then tap "2 waiting" above the message
  box.
- Go to Settings, Computers, Add a computer, tap Address and check the Connect button stays
  above the keyboard. Then open a computer's details, change its name and tap Save once.
- Open Settings, then Labs: two switches are left, Linked computers and Suggest my next message.
- Open Settings, then Your servers. Each server is there with what is on it, and the sections
  under the list name the server they are about ("What is left on your Majordome server").
- Open Settings, About and select **See what's new**.
- After the next update, look at the top right of the window when the app opens.

## 0.10.59

**New**

- **Chats have their own background.** A chat now sits one step lighter than the pages around it,
  so you can tell at a glance where the conversation is. The same goes for the Assistant panel
  beside a page such as Routines. In the light theme, pages are a touch creamier so a chat's
  white stands out.

**Try this**

- Open Routines with the Assistant panel beside it: the panel is lighter than the page. Then open
  a chat and compare it with the sidebar and with what is open beside it. Try both themes.

## 0.10.58

**New**

- **A key icon at the bottom of the sidebar opens Passwords and keys**, next to Settings and the
  phone. The page is also in the command menu: type "keys" or "passwords".
- **Every chat says which computer answers it.** With more than one computer, the message box
  of a chat, the assistant panel included, shows a small icon beside the model level: a laptop
  for this computer, a server for your own server, a cloud for a Majordome server. Hover it to
  read "Answered on …". Each computer has its own keys, files and sign-ins, so an answer depends
  on where it is made. With one computer, nothing shows.

**Changed**

- **Finishing something on your reading list is a check mark, not an empty box.** The box at the
  end of each row looked like a way to select rows. It is now a round check mark:
  point at it and it says "Mark as finished", and on a finished row it is green and brings the row
  back.

**Fixed**

- **An answer no longer says it used "T3 Code".** Under an answer, the line naming the services
  it reached, such as Gmail, also showed "T3 Code" when your assistant had used one of its own
  tools, like your saved keys. Only outside services are named now, in old answers too.

**Try this**

- Click the key at the bottom left of the window.
- Open a topic's chat and the assistant panel in Settings: hover the small icon at the bottom
  right of the message box.
- Ask your assistant "which keys do I have saved?": no "T3 Code" line should sit under the answer.
- On your reading list, select the check mark at the end of a row, then **Undo**.

## 0.10.57

**New**

- **A key you save is saved on all your computers.** With a Mac and an always-on server, Settings,
  Passwords and keys now shows one list instead of one per computer, and has no computer to pick.
  Add a key and it is saved on each computer that holds your notes; remove it and it goes from
  each. A key that is on one computer only says so under its name ("Only on this Mac"), with what
  to do. The form says where the key will be kept, and that whoever runs a Majordome server could
  read a key kept there. With one computer, nothing changes.
- **Your assistant says which computer it looked on.** When it finds no saved key, it names its
  computer and says a key saved on another one cannot be used from there, instead of "there are
  no saved keys at all".

**Try this**

- With a Mac and an always-on server: open Settings, Passwords and keys. A key you saved on the
  Mac alone says "Only on this Mac". Add a key with the same name again, then ask the assistant
  beside the page "which keys do you have?": it should list it.
- Remove a key there, then check it is gone on the phone too.

**Not yet**

- A key your assistant saves in a chat stays on the computer that answered. A computer that was
  off when you saved or removed a key keeps what it had: the list says so, and saving or removing
  again fixes it. The phone still lists keys under each computer's name.

## 0.10.56

**Fixed**

- **A chat hears of a new topic the same day.** A conversation you had already used today only
  learned of a topic you made, renamed or finished with its first message of the next day, while
  "What this chat knows" already listed it. It is now told the new list with the next message you
  send there.

**Try this**

- In a chat you already wrote in today, make a new topic from another chat, then ask the first
  one "which topics do I have?": it should name the new one.

## 0.10.55

**New**

- **A saved key can say until when it works.** In Settings, Passwords and keys, a key has an
  optional "Works until": a day, or how long it lasts, such as "1 year". In its last month the
  list says it stops working soon, and your assistant tells you when it uses the key, routines
  included. You can also tell your assistant how long a key lasts when you give it. On the
  computer and in the phone app.

**Try this**

- Add a key with "1 year" under Works until: the line under its name should say the day.
- Choose **Change last day** on it and write a day already past: the row should say it is past
  its last day and what to do. **No end date** clears it.
- With a Mac and an always-on server: open Settings, Passwords and keys. It shows the server. Add
  a key, then ask the assistant beside it "which keys do you have?". Then pick your Mac in "on":
  the first line says where your assistant answers.

**Fixed**

- **Passwords and keys opens on the computer your assistant answers from.** With an always-on
  server, your chats are answered there, but the screen opened on the computer in front of you. A
  key saved there was one the assistant could not see, and it said you had none. The screen now
  opens on the server, and when you look at another computer it says so: "Your assistant answers
  on …", with a button to go there.
- "and 3 more" under the topics of "What this chat knows" now opens the rest of the list, and
  "Show fewer" folds it back. It was plain text before. Same in the phone app's chat details.

## 0.10.54

**Fixed**

- Checking a key or password twice in a row, after changing where it comes from, no longer lets
  the first check's answer replace the second one's. T3 Code had fixed this on 21 November;
  Majordome's own copy of that screen had missed it.

## 0.10.53

**New**

- **Two weeks of T3 Code's own improvements.** Majordome is built on T3 Code, and this brings in
  everything it changed up to 25 November: about 400 fixes, faster rendering of long answers,
  dictation on the Mac with Apple Speech, search that finds the exact words of a query in double
  quotes, a sidebar you can hide and bring back by dragging its edge, an AI account that shows
  what it is doing while it starts, and a copy button on file previews. Nothing of Majordome's own
  was removed, and no usage data is sent, as before.
- **"What this chat knows" is shorter.** The list of your other topics is folded into one line,
  "Other topics (10)". Click it to see where each one stands. Same in the phone app's chat details.
- **Clearer buttons under each answer.** The three small buttons are a little larger, and the one
  that looked like a programmer's branching symbol is now a speech bubble with a plus, named
  "Continue in a new chat from here". Same change on the phone.

**Try this**

- Open a topic you use every day, send a message, and look for anything that reads or sits
  differently from yesterday. This update touches nearly every screen.
- In the search box, type two words in double quotes: only chats with those words together show.
- Settings, Advanced, "Passwords and keys" still opens.
- Open a topic's chat details: the panel stops after the notes it starts with and one "Other
  topics" line.
- Hover an answer and look at the buttons under it: copy, a bubble with a plus, a reply arrow.
  Hover the bubble to read its name, then click it: a new chat opens that continues from there.

## 0.10.52

**New**

- **A chat you keep for weeks stays up to date with your notes.** A conversation used to keep the
  notes it was given when it began: your memory note, the daily notes, its topic's notes. Now
  the first message you send it on a new day gives it all of them again, as they are that day,
  along with where your other topics stand. A routine that runs every day in one chat gets the
  same. Nothing to turn on, and it works with every AI account.

**Try this**

- Tomorrow, in a topic you have used for a while, ask "what is in my memory note about …" for
  something you added since the chat began. It answers from today's note without going to look.

## 0.10.51

**New**

- **The levels keep up with new models without an update of the app.** Which model Quick,
  Everyday and Powerful mean for each AI account is now a small list in Majordome's repository.
  Your computer and your server read it once an hour, so when a maker renames a model or adds a
  new one, the levels follow within the hour. A model you chose yourself in Settings is never
  changed. Offline, or with "check for updates" of AI accounts turned off, the list that came
  with the app is used.

**Try this**

- Nothing to see: Settings, AI accounts, "Levels of AI" shows the same models as before.

## 0.10.50

**New**

- **Three levels of AI: Quick, Everyday, Powerful.** Majordome now asks for a level, not a model.
  Quick does the small jobs (chat titles, key facts, summaries, drawings). Everyday is for your
  chats and routines, and new chats start on it. Powerful is for hard questions, when you choose
  it. Each AI account has its own three, taken from what its maker recommends: Haiku, Sonnet
  and Opus with Claude; Luna, Sol and Astra with ChatGPT (Codex); Flash, Argon and Carbon with
  Gemini; Composer, Auto and Grok 4 with Cursor; Haiku, Auto and Opus with Kiro.
- **Choose the level in the message box.** A new control at the bottom of the message box, on
  the computer, shows the chat's level and moves it to another one. It names the model behind
  each level. On the iPhone, the three levels are at the top of "Which AI".
- **Choose the model for each level.** Settings, AI accounts, "Levels of AI" lists the three
  levels with the model each one uses, and lets you change it.

**Changed**

- New chats and new routines start on the Everyday model (Sonnet with Claude). Before, they
  followed the model of your last chat, which was often Opus. Chats and routines you already
  have keep their model until you change it in their message box.

**Try this**

- Open a chat. At the bottom right of the message box, press "Everyday", choose "Powerful", and
  send a message.
- Start a new chat: it is on "Everyday" again.
- Settings, AI accounts, "Levels of AI": change the model for Powerful, then look at the list in
  a chat's message box.

## 0.10.49

**New**

- **Bitwarden Secrets Manager as a place keys are kept.** Settings, Passwords and keys, Add
  source now offers Bitwarden Secrets Manager. It signs in with a machine account's access
  token, so it works on your always-on server; the Bitwarden password manager is not supported,
  because it needs your master password. Save the access token as a key named `bitwarden`, then
  add the source. That key is marked "Signs Majordome in to…" and your assistant cannot take it.
- **A key your assistant uses can stay in 1Password, Bitwarden or any other source.** In "Add a
  key" on the computer, pick the source next to the key field and enter where the key is.
  Majordome keeps no copy and reads it from the source each time, so a key you change there is
  the one used. It refuses to save a place it cannot read.

- **A chat now knows about your other topics, and says when it looks in one.** Every
  conversation is told the names of your other topics and where each one stands. When your
  question touches another topic, it reads that topic's notes and names the topic in its answer.
  It is also told that a fact for all your topics belongs in your memory note, the one note every
  chat starts with.
- **What this chat knows.** A chat's side panel has a new section listing the notes the chat
  starts with (the topic's own notes, your memory note, today's and yesterday's notes) and the
  topics it only knows the standing of. A row opens its note. On the iPhone it is under the "i"
  of a chat. A conversation already under way was given its notes when it
  began, so the first change shows in chats you start after the update.

**Fixed**

- The list of keys now updates right after you add or remove a source.

**Try this**

- In Settings, Passwords and keys, add a key, add an "Encrypted file" source, then add a second
  key that points at the first with `secret://` and its name: it shows "Kept in" and the source.
- Open a topic and look at "What this chat knows" at the bottom of the side panel. Then start a
  new chat and ask something only another topic's notes can answer, such as a date or an amount
  from it: the answer should name the topic it looked in.
- With a Bitwarden Secrets Manager account: follow "Bitwarden Secrets Manager" in the Secrets
  guide, add a key kept there, and ask your assistant to use it.

## 0.10.48

**New**

- **Who can get into a server Majordome hosts, said plainly.**
  [majord.me/trust](https://majord.me/trust) lists what the person who runs Majordome can
  technically do on a hosted server, what he promises, and why a server of your own is the
  better choice if you can run one. It carries a prompt to paste into an AI assistant that
  helps you pick a server and set it up. The page that sells a server links to it.
- **Key facts, "In short" and Files on the iPhone.** A chat on the phone has a new button at the
  top right, an "i" in a circle. It opens what sits beside the chat on the computer: the
  conversation in short, then its dates, links, places and names, and for a topic the files kept
  with it. Touch a link to open it, anything else to copy it, and a file to look at it. "Add a
  file" puts one from the phone in the topic's folder; touch and hold a file to remove it. Not on
  the phone yet: "Draw it", searching the key facts, and adding or removing a private document.
  (From the next iPhone build.)

- **Keys your assistant can use, listed.** Settings, Passwords and keys now starts with the API
  keys, tokens and passwords saved for your assistant: add one, see when it was last used, remove
  it. Your assistant sees the names and what each is for, so it can tell you whether it can reach
  a service, and it uses a key without asking you for it again and without the key appearing in
  the chat. You can also hand it a key in a chat and ask it to keep it. On the iPhone the same
  list is under Settings, Passwords and keys (from the next iPhone build). Saving a key is the
  permission: the assistant does not ask before using one.

**Try this**

- In Settings, Passwords and keys, add a key, then ask in a chat "which keys do you have?".
- On the iPhone, open a topic's chat and touch the "i" at the top right.

## 0.10.47

**Fixed**

- **The app no longer says it collects usage data.** Majordome sends none, but the setup page
  and Settings, About still carried T3 Code's sentence about anonymous usage data and opened T3
  Code's privacy policy. Both now say "Majordome sends no usage data" and open
  [majord.me/privacy](https://majord.me/privacy). On the iPhone, Settings, About, Legal opens
  Majordome's page too (from the next iPhone build).
- **On the phone, a chat is as quiet as on the computer.** The "Worked for 6s" lines and the
  steps behind an answer are left out unless you choose otherwise in Settings, Appearance.
- **A topic is closed, not "done".** "Mark as done" on a topic is now "Close this topic", closed
  topics sit under **Closed topics**, and "Reopen" brings one back, on the phone and the computer.
  On the phone, a topic's chat no longer offers "Mark as done" at all.
- **Majordome's own steps show Majordome's mark,** not the T3 logo, on the phone and the computer.

**Try this**

- Open the menu of a topic (right-click on the computer, long press on the phone): it says
  "Close this topic". Close one, find it under Closed topics, and reopen it.
- Open Settings, About and press "View policy": it opens majord.me/privacy.

## 0.10.46

**Fixed**

- **A paid server is always made.** If making one was cut short, the page said "Your server is
  on" and nothing finished it; it is now finished within the hour, and the page goes on making
  it. Someone who paid just as the last place went gets their server too.
- **The hourly check on paid servers no longer waits on address cleanup,** and it can tell the
  owner when it fails.
- **A new topic opens when an old server is still connected.** With a server you used before
  still in Connections, a new topic could fail with "That topic is no longer in your notes":
  its chat was started on the old server, whose notes had stopped updating. Chats now start on
  the server that is in step with your notes.

## 0.10.45

**New**

- **The page that sells a server looks the part.** At
  [majord.me/start](https://majord.me/start) the price, the free days and what the server
  gives you now sit in one card, and making the server shows its four steps as a progress
  line.

**Fixed**

- **A topic's files open inside Majordome.** Clicking a private picture in a topic's Files list
  downloaded it through your web browser; it now opens over the chat, read into memory and never
  written to Downloads. An ordinary file opens in the side panel instead of a browser tab. A
  private file that is not a picture, such as a PDF, is still downloaded.

  **Try this:** in a topic, click a private picture (the lock icon) under Files: it should show
  over the chat, with nothing new in Downloads.

## 0.10.44

**New**

- **A Majordome server can be paid for,** once payment is switched on. At
  [majord.me/start](https://majord.me/start), sign in, pay by card and the server is made for
  your account; an invite code still works. The same page then shows how your subscription
  stands, opens Stripe's page for your card and invoices, and deletes your account. On the
  iPhone, **Get a Majordome server** buys it through Apple and connects the phone to it.
- **A server that is no longer paid for is switched off, not deleted.** Its notes are kept for
  30 days, and you can switch it on for a day from the same page to get them out. Paying again
  in that time brings the same server back.
- **The terms of a paid server are written down,** at [majord.me/terms](https://majord.me/terms):
  the price, the free week, cancelling, refunds, and what happens to your notes. The privacy
  page now says what paying keeps about you.

**Changed**

- **Key facts are short, and the full list opens beside the chat.** The chat's panel now shows
  three: what is coming first, soonest on top, then the latest links, places and names. **All**
  opens every key fact in the side panel, with a search field, grouped by kind, the days that are
  over last under "Earlier". **Key facts** is also a new entry in that side panel (press K).
- **A topic's files have a folder tree with search.** The side panel's **Notes** entry is now
  called **Files** and, in a topic's chat, opens on the topic's own folder. Under the topic's
  Files list, the line at the bottom opens the same tree. Majordome's own hidden folders no
  longer show in it.

  **Try this:** open a topic with a few files, click **Browse and search the folder** under
  Files on the right, and type part of a file name. Then click **All** next to Key facts.

**Fixed**

- **On the phone, Your account shows how each server's connection really stands.** It said "This
  phone is connected to it" for any server the phone had saved, even one that no longer
  recognised the phone, and offered no way back in. It now says what is wrong, and shows
  **Connect again** when the server has let the phone go.

## 0.10.43

**New**

- **An answer shows which services it used.** When the assistant reached Gmail, Google Calendar,
  Google Drive or another connected service, its logo and name sit under the answer. A service
  that refused is not shown.

**Fixed**

- **A phone signed in with your account stays signed in.** It was let in for one hour only, then
  the server "no longer recognised this phone". It now stays connected like a phone that scanned
  a code: for 30 days after it was last used. Sign in once more on the phone after updating.

**Changed**

- **On the phone, your account can be deleted** from Settings > Your account. Your notes and the
  computers already connected are not touched.
- **The phone no longer makes a Majordome server from an invite code.** That is done on the
  website. The phone still says a Majordome server exists, and finds yours when you sign in.

**Try this**

- On the phone, open Settings > Your account and press Connect on your server. Come back to the
  app after more than an hour: it should still be connected.

## 0.10.42

**Safer**

- **The assistant can no longer rewrite its own rules.** What a conversation or routine changes
  in `CLAUDE.md`, `AGENTS.md`, the notes folder's settings (routine limits included) or a
  `.claude` folder is put back when it ends, and what it wrote waits in `.agents/held-back/` for
  you to copy back. Changes you make in Majordome are kept.
- **Notes settings cannot point outside your notes folder,** and memory and daily notes are no
  longer read or written through a link that leads out of it.
- **A device you removed stops getting notifications.** If you pair a browser again, turn
  notifications on again on it.
- **Saved links are only looked up on the public internet,** also when a page redirects or its
  name leads to your own network or tailnet.
- **A copy of your notes is no longer left on the server** after moving them to another computer.
- **Signing in with your account now needs a key only your account holds for each server.** A
  sign-in shown to one server can no longer be used on another of yours. Majordome on your
  computer adds the key by itself the next time it starts; the phone needs this version.
- **Majordome asks before keeping two computers in step.** A server that says it holds your notes
  is no longer linked by itself: Settings > Back up my brain asks once, and "Not now" is kept.
- **The Mac asks before copying a site's sign-in to a server's browser,** once per site.
- **A server updates to the exact version a release names,** not to whatever "latest" points at.
  To get this on a server you set up yourself, run the update command from the guide once more.
- **Hosted servers answer over HTTPS only and each has its own private network.** This applies to
  servers made from now on.

**Try this**

- Open Majordome on your Mac, wait a minute, then update the iPhone app in TestFlight and open
  your server from Settings > Your account: it should connect as before.
- Ask the assistant to add a line to `CLAUDE.md`. When it finishes, the line is not there, and
  what it wrote is in `.agents/held-back/`.

## 0.10.41

**Fixed**

- **Usage "by other requests" no longer counts a conversation twice.** The first message after
  Majordome restarted was charged with everything said before it in that conversation, which
  made other requests look as large as the chats themselves.

**Improved**

- **On the phone, every topic is in one list.** A topic you have not talked in yet now sits at
  its own place among the others, in your order, not in a block above them.

## 0.10.40

**Improved**

- **Each conversation costs less to start.** The assistant is no longer handed Claude's
  page-publishing tools, which it never used here, nor your personal Claude Code plugins,
  skills and hooks. A first message is about 22,000 tokens lighter on a computer that has
  them, about 12,000 on a server. Skills in your notes folder are kept.
- **Routines cost less.** What a routine writes to the AI's cache is kept five minutes and not
  an hour, which is cheaper and enough for a run that takes a few minutes.
- **A privacy address.** Questions and deletion requests go to privacy@majord.me.
- **On the phone, topics stay at the top of Chats.** They keep their own order whatever they
  are doing, with your other chats under "Recent". A chat that is working is no longer folded
  away into a "Working" section.
- **On the phone, Settings starts with "Your account".** It shows your email, or "Sign in"
  when you are signed out.

**Try this**

- On the iPhone, update Majordome in TestFlight, then open Chats: your topics are at the top.
  Send one a message and watch it stay there while it works.

## 0.10.39

**New**

- **Your topic conversations follow you to your server.** A topic you talked in before you
  had a server kept that conversation on your Mac, so your phone started a new one. Now, once
  you have a server, each topic's conversation on your Mac moves there by itself, with
  everything said so far, and the assistant there knows it. A chat your phone already started
  stays under the topic. Pictures and files are not moved, and the copies left on the Mac are
  in Settings > Archived chats.

**Fixed**

- **Signing in from the Mac app adds your computers every time.** After a sign-in with Google,
  which leaves for the browser and comes back, nothing was added and the phone listed no
  server. The app now remembers that you pressed Sign in, waits for its connections to come
  back, adds each computer and opens Settings > Your account.

**Improved**

- **Set up your phone by signing in.** Settings > Phone & notifications now starts with
  majord.me/open: sign in on the phone and press Open, with no code to scan. It says what is
  missing when the computer is not in your account or has no address. The code is still
  there, under "No account? Use a code instead".
- **Your account page is shorter.** One Sign in button when signed out, each computer says
  what to do next, and errors say how to fix them.
- **Back up my brain puts the easy choice first.** The backup folder comes first, the page
  says one place is enough and shows one main button. A working backup says when the next
  copy is made, and messages use plainer words. A wrong passphrase on restore now says so.
- **Your server starts with the easy way.** Settings > Your server puts "Let Majordome host
  it" first, with the right address (majord.me/start); renting your own and the terminal
  guide follow. The terminal guide was missing one file to download.
- **The iPhone app gets you to your notes faster.** Sign in is the first choice everywhere,
  connecting your first computer returns to Today, an empty account says what to do on the
  computer with a Check again button, and a typed code has a Connect button.
- **majord.me/open opens your Majordome by itself** when you have only one, and
  majord.me/start accepts an invitation link with the code in it.

**Try this**

- Sign out in Settings > Your account, then press Sign in at the bottom of the sidebar. Your
  Majordome server should then show on your phone, at majord.me/open and in the iPhone app.
- Open Majordome on your Mac and wait a few seconds for "topic conversations moved to your
  Majordome server". Then open one of those topics on your phone: it is the same conversation.

## 0.10.38

**Improved**

- **Signing in adds your computers by itself.** Press Sign in and every computer and server
  the app is connected to joins your account, and the ones your phone can reach are listed
  there. No more "Add to my account" for each. A computer you later remove from the account
  stays removed until you sign in again.
- **One button gives this Mac an address.** When your phone cannot reach a computer yet,
  Settings > Your account now has "Give it an address" right there, and lists the computer as
  soon as it has one.

**Try this**

- Sign out in Settings > Your account, then press Sign in at the bottom of the sidebar. Your
  Mac and your servers should show your email without pressing anything else.
- If the page says your phone cannot reach this Mac, press "Give it an address".
- Open the iPhone app and sign in: your servers should be listed with a Connect button.

## 0.10.37

**Improved**

- **Add your always-on server to your account from the Mac.** Settings > Your account now
  lists every computer and server the app is connected to, each with "Add to my account".
  Before, it listed only this Mac, so a server Majordome hosts, the one a phone can reach
  from anywhere, could not be added.

- **Sign in is the first thing the iPhone app offers.** With no computer added yet, Today now
  opens on a Sign in button, above "Add a computer with a code" and the invite code.

**Try this**

- Open Settings > Your account. Each computer and server you are connected to has its own
  section. Press "Add to my account" on your Majordome server, then open the iPhone app and
  sign in: the server should be listed with a Connect button.

## 0.10.36

**New**

- **A Sign in button in the sidebar.** At the bottom, beside Settings and the phone. Signed
  in, it becomes a shortcut to Settings > Your account.

- **Sign in on the iPhone app.** "Add a computer" has a third way in: "Have a Majordome
  account?" Sign in with Google or your email and the phone lists your servers; press Connect
  and it is in, with no code to scan. (In the next iPhone build.)

**Try this**

- Look at the bottom of the sidebar: press Sign in, or, once signed in, the person icon, which
  opens Settings > Your account.

## 0.10.35

**New**

- **Sign in to find your servers.** A Majordome account is optional and does one thing: a
  device you sign in on finds your servers by itself, with no code to scan. In Settings > Your
  account, sign in with Google or your email and add this computer. Then, on a phone or any
  browser, open majord.me/open, sign in and press Open. Pairing with a code works as before.
  (The iPhone app does not have sign-in yet.)
- **A server Majordome hosts belongs to your account.** The invite page is now
  majord.me/start: sign in, enter your code, and the server is yours from its first start. If
  you ever lose every device, signing in gets you back in.

**Try this**

- Open Settings > Your account, press Sign in, and use Google or your email. Your email should
  show under Account.
- Press "Add to my account" next to this Mac. If it says other devices cannot reach it, turn
  the address on in Settings > Phone & notifications, come back and press "List it".
- On your phone's browser, open majord.me/open, sign in, and press Open next to your Mac.

## 0.10.34

**New**

- **The phone code can open the Majordome app.** In Settings > Phone & notifications, the code
  now has two choices: "In the browser", as before, and "In the Majordome app", which opens the
  iPhone app on its add-a-computer screen with the address and code filled in. Opened on a
  phone, the page also has an "Open in the Majordome app" button. (The iPhone app is not in the
  App Store yet.)

**Improved**

- **You can tell your phones apart.** In Settings > Phone & notifications, each phone that can
  open Majordome now says what it is and how it gets in, such as "iPhone, Majordome app" or
  "iPhone, Safari", with the day and time it was added. Before, two of them could both read
  "iOS".

## 0.10.33

**Fixed**

- **The icons of your servers were the wrong way round** in Settings > Computers and wherever a
  computer is shown: a server of your own had a cloud and a Majordome server had a server. A
  Majordome server is now drawn as a cloud and your own as a server. Each server shows the right
  one once it has updated.

## 0.10.32

**New**

- **Move the notes on your computer to your Majordome server.** Once the server is in this app
  (Settings > Computers > Add a computer), Settings > Your server > "Let Majordome host it" has
  a button, "Move my notes to your Majordome server". It copies your notes with their history,
  then the two copies follow each other, as with a server of your own. Nothing on your computer
  is removed. The page then shows what is left: signing in to Claude there, and moving
  routines. "Bring my notes back" undoes it and leaves the server as it is.
- **A Majordome server keeps a month of daily copies of its disk**, where it kept five days.

**Try this**

- On a new Majordome server, do not press "Start new notes". Add the server to the Mac app,
  then press "Move my notes to your Majordome server" and check a note appears on both.

## 0.10.31

**Fixed**

- **Phone setup on a Majordome server uses the server's own address.** The Phone page offered to
  give it a second address, as it does for a computer of yours. It now goes straight to the code
  to scan, says "your Majordome server", and leaves out Tailscale, same-Wi-Fi pairing and turning
  the address off, which do not apply there.

**Try this**

- On your Majordome server, open Settings > Phone & notifications, press "Show the code" and
  scan it with your phone.

## 0.10.30

**Changed**

- **A Majordome server's welcome page is two choices.** It shows Claude alone as the assistant,
  and for notes "Start new notes" or restoring a backup from Google Drive. Codex, other AIs and
  using a folder already on the computer are left out there; other AIs are still in Settings.
- **On a Majordome server, Settings > Your server says the server is looked after**, and no
  longer offers to set one up.

**New**

- **Majordome can host your server, by invitation.** With an invite code,
  <https://broker.majord.link/start> makes a server for you in about half a minute and opens it,
  already yours: nothing to rent, no terminal, no Tailscale. You sign in to Claude there with
  your own account and start new notes. Settings > Your server points to it under "Let
  Majordome host it".

**Try this**

- Open <https://broker.majord.link/start> with an invite code, wait for your server, press
  "Sign in" on Claude, then "Start new notes".

## 0.10.29

**Changed**

- **"Always-on server" is now "Your server".** The settings page, the guides and every sentence
  that named it say "your server". A server you already connected shows the new name too, and
  searching Settings for "always-on" still finds the page.
- **A server that Majordome hosts for you is called "Majordome server"**, and gets a cloud beside
  its chats where your own server gets a server and this computer a laptop. On its welcome page,
  starting fresh says the notes folder is on your Majordome server, not in your home folder.
- After signing in to Claude with a link and a code, the card just says "Signed in."

**Try this**

- Open Settings: the page that was "Always-on server" is "Your server". Search for "always-on"
  and it still comes up.
- On Routines or Status, check that sentences read "on your server".

## 0.10.28

**Changed**

- **Signing in to Claude on a server is a link and a code.** On the welcome page of a server you
  reach from a browser, or of another computer added to the app, "Sign in" on Claude now shows a
  button that opens Claude's sign-in page and a box for the code that page gives you. Before, it
  ran in a hidden terminal and said a page had opened in your browser, which a server cannot do.
  On your own computer nothing changes: the page still opens by itself.

**Try this**

- Open a server in a browser before Claude is signed in there, press "Sign in" on Claude, open
  the link, and paste the code. Claude should say Ready a moment later.

## 0.10.27

**Changed**

- **Connections, Back up my brain and Private documents show one computer at a time.** With more
  than one computer, a switch under the title picks which one you see, instead of every computer
  stacked down the page. On Back up my brain, a dot marks a computer whose backup needs you. The
  section line is gone from these pages; the other settings pages keep it.

## 0.10.26

**Changed**

- **The section line on settings pages is one quiet line.** With several computers on a page, it
  names the computers and shows only the sections of the one you are reading, instead of
  repeating every section per computer. The current section is underlined, not boxed.

## 0.10.25

**New**

- **The sign-in copy is in the side browser's menu too.** The three-dot menu now has "Use my
  sign-in for …", with your browsers under it, and "Sign out of … here".
- **The key stands out on a sign-in page.** When the page's address looks like a login page, the
  key button in the side browser's bar is outlined and coloured, so you know it can help.

**Try this**

- Open github.com/login in the side browser: the key button should be outlined. Open the
  three-dot menu and find "Use my sign-in for github.com".

## 0.10.24

**New**

- **Long settings pages list their sections under the title.** The line stays at the top while
  you scroll, shows where you are, and takes you to a section when you click it. Try it on Back
  up my brain, AI accounts, Connections or Phone & notifications.

**Changed**

- **Restoring notes: the destination can be typed.** "Where your notes go" has a "Type a path
  instead" line, like the backup's location has.

**Fixed**

- **The sign-in button shows on every tab.** The key button in the side browser's bar only
  appeared on tabs running on another computer. It is now there for tabs that load on this
  computer too, where it signs Majordome's own browser in to the site.
- **The "Not saved" message on a note no longer squeezes into a one-word-wide column** when the
  note is shown in a narrow space; its buttons move below the text instead.

**Try this**

- Open a site in the side browser yourself, such as github.com. Press the key button in its bar
  and pick Chrome: the page should reload signed in.
- Open Back up my brain in Settings and use the line of sections under the title.

## 0.10.23

**New**

- **Use your own sign-in in the server's browser, one site at a time.** A chat kept on your
  always-on server browses signed out. In the desktop app, the side browser's bar now has a key
  button: press it on a page and choose Chrome, Safari or another browser on this computer, and
  that one site's sign-in is copied over. The same menu signs the server out of the site again.
  Only you can press it; the assistant cannot ask for your sign-ins.

**Try this**

- In a chat kept on your always-on server, ask the assistant to open a site you are signed in to
  in Chrome, such as github.com. Press the key button in the side browser's bar and pick Chrome:
  the page should reload signed in as you.
- From the same menu, choose "Sign out of … here": the page should reload signed out, and your
  own Chrome should still be signed in.

## 0.10.22

**Changed**

- **The backup passphrase is no longer shown on screen.** Setting one up asked you to type it
  twice and then displayed it in clear with an "I wrote it down" box. It now only asks twice, with
  a yellow reminder to write it down on paper.
- **Chats open in place in the sidebar.** The Chats row has an arrow that lists the chats still
  going right under it, like a topic does. The row itself still opens the page with all of them.

**Fixed**

- **The list of devices that get notifications keeps itself up to date.** Turning notifications
  on from your phone did not show on your computer until you reopened the page. The list now
  reads again every few seconds while you look at it.
- **Removing a phone also stops its notifications.** A phone removed from "Phones that can open
  Majordome" stayed in the list of devices that get notifications. It now leaves both. This works
  for phones that turn notifications on from this version; one set up before still has to be
  removed from the second list by hand.
- **Unsaved writing comes back when the note's computer can't be reached.** Going back to a note
  whose save failed showed "Environment … is offline" instead of what you wrote. It now shows your
  text with the "Not saved" line and Try again. A note that can't be read says so in plain words.

## 0.10.21

**Changed**

- **Done chats leave the sidebar.** A topic's list in the sidebar shows only the chats still
  going; the "Show done" row is gone. Done chats are at the bottom of "Other chats" in the
  topic's side panel, under "Done", each with a "Bring back" button. The Chats page still lists
  them all.
- **An empty chat is not listed, and not made twice.** A chat opened with + or Cmd+T shows in the
  tabs and the sidebar only while you are in it, until you write in it. Pressing + again opens
  that same empty chat instead of adding another "New chat".

**Fixed**

- **Closing a chat that is still working asks first.** The X on a topic's tab used to fail with
  an error naming the chat by a code. It now asks "Stop it and mark it as done?" and does both.
  Elsewhere, a chat that cannot be marked as done says why in plain words: it is still working,
  it is waiting for your answer, or it has a message waiting to be sent.

**Try this**

- In a topic, send a chat a long question and press the X on its tab while it answers: it should
  ask before stopping it.
- Mark a chat under a topic as done: it leaves the sidebar. Open the topic's side panel, press
  "Done" at the bottom of "Other chats", then "Bring back".
- Press Cmd+T twice in a topic without writing anything: you should land in the same empty chat
  both times.

## 0.10.20

**Fixed**

- **A new chat in a topic no longer flashes.** Starting one from the + or with Cmd+T made the
  topic's tabs vanish for a moment and the header offer "Make this a topic", until the server
  confirmed where the chat belonged. The new chat now joins its topic's tabs straight away.

**Try this**

- In a topic, press Cmd+T a few times: each new chat should appear in the tabs without the row
  of tabs disappearing first.

## 0.10.19

**New**

- **Cmd+T starts a new chat in a topic.** While reading a topic, Cmd+T (Ctrl+T on Windows and
  Linux) does what the + beside its tabs does: a new chat about it, starting from its notes.
- **Chats under a topic show how they are doing.** In the sidebar, each chat listed under a topic
  now carries the same small dot as the topic itself: working, waiting for you, or a reply you
  have not read.
- **Claude with an API key.** No Claude plan? In Settings, under AI accounts, the Claude account
  now has a "Claude API key" field. Paste a key from the Claude Console and Majordome uses it:
  every message is then billed by use, and your connectors are left out. Remove the key to go
  back to your plan.
- **Your assistant writes skills for itself.** Tell it how you want something done "from now on"
  and it writes the steps down as a skill, so the next conversation does it right the first time.
  The nightly "Tidy my memory" routine does the same for ways of doing things it finds in your
  notes. Nothing it writes is used until you say yes: Settings, then Skills lists what waits, with
  the exact steps to read, and Keep or Delete. "Stop using" on a skill moves it back to the
  waiting list. A reply that wrote a skill says so under it, with a Review button.
- **Restore from a backup, in the app.** Choose the folder your backup is in, type your
  passphrase, and your notes come back in a new folder. It is on the welcome screen and in Back
  up my brain; nothing already on the computer is changed.
- **Notes and What it did in the sidebar.** Notes has its own row, and the list of what the
  assistant did is under Automatic. That list is now called "What it did" everywhere.
- **Act on a chat without opening it.** Every chat on the Chats page has a "…" menu: rename it,
  mark it as done or bring it back, add it to a topic, or delete it. The arrow next to a chat's
  title is always visible, so the same menu is easy to find on a phone.
- **See and remove the phones that can open Majordome.** Phone & notifications lists every phone
  you added. If you lose one, "Remove this phone" cuts its access.
- **Connecting Gmail, Calendar and Drive is explained.** "Email, calendar and files" shows the
  steps and a button to your Claude account's connectors when nothing is connected, and a
  connector that needs a sign-in links to where you sign in.
- **See and change your focus from Next.** The reading list's Next view says which subjects it is
  showing, with a Change button to tick subjects in or out of focus.
- **Set up a routine from the page.** The Routines page has a "Set up a routine" button, and each
  routine's switch says "On" or "Off".

**Changed**

- **Chats no longer carry coding tools.** Your assistant is not told about pull requests, issue
  trackers or code worktrees any more: about a fifth less to read before each answer.
- **Routines say when nothing will run.** The Routines page tells you when routines are paused
  until tomorrow, when no computer runs them, or when they only run while this computer is awake.
  A routine stops promising a next run in the meantime.
- **A skipped run reads as skipped.** A routine whose time passed while the computer was asleep
  says so, with the day and time, instead of showing a failure. Every last run says when it was.
- **Reminders warn when nothing will ring.** If no phone or computer has notifications turned on,
  the Reminders page says so and links to where you turn them on.
- **Always-on server setup says what it needs first.** The page lists the two accounts, the
  payment card and the rough monthly price before asking for anything, shows one key's steps at a
  time, and has one button: "Check my keys", then "Set up a server for me". Putting the server on
  your phone now goes through Phone & notifications, with nothing to install.
- **Phone setup shows your progress.** Each step is marked Done as soon as Majordome can see it,
  and the notifications switch says why it won't turn on.
- **Pick the backup folder instead of typing it,** with one-click buttons for iCloud Drive,
  Dropbox, OneDrive and Google Drive when they are on the computer.
- **Asking before removing.** Stopping a backup, disconnecting Google Drive, forgetting the GitHub
  sign-in or the server keys, and "Delete for good" in the reading list's Trash now ask first and
  say what stops and what stays. Ticking something off the reading list offers Undo.
- **The reading list fits a phone.** A row's length and date sit under its title, kinds and tags
  wait behind one Filter button, and the "…" menu is shorter. Rows can be moved from the keyboard.
- **One word for one thing.** Topics and chats are both "done" (not "finished" or "earlier"),
  chats outside a topic are in "Chats" (not "Recent"), a chat not named yet reads "New chat", and
  messages say "computer" and "chat" throughout. Chat statuses read "Needs your OK", "Waiting for
  your answer", "New reply". Times and dates follow your device's own style.
- **Less developer talk.** Pin and Snooze are gone from chat menus and the Usage page from the
  sidebar and the search. The side panel offers "Notes" and "What changed", and a side chat is a
  "Quick question". A topic's "…" offers the same actions in the sidebar and in its header.

**Fixed**

- **`majord update` can no longer fetch another app.** It looked for new versions in T3 Code's
  releases. It now says how Majordome updates: the app offers each new version itself, and a
  Docker server updates with `docker compose pull && docker compose up -d`.
- **A note that could not be saved keeps your text.** If saving fails, Done keeps the note open,
  and leaving the note no longer drops what you wrote: it is there, with the same message, when
  you open the note again. Done and the save status moved to the top of the note, where the
  Assistant button no longer covers them.
- **A clearer choice when a note changed somewhere else.** When the assistant or another device
  changed a note while you were writing, you choose between "Keep mine (replaces the other
  change)" and "Use the other version".
- **Page names in messages match the app.** Messages that pointed to "Connections", "Providers"
  or "Environments" now name "Computers" and "AI accounts".
- **Clearer buttons on routines and reminders.** Cancelling a reminder asks with "Keep it" and
  "Cancel reminder", and "Run now" shows "Running…" while a routine runs.
- **Links and hints lead to Majordome.** The start-up error screen's download and "report a
  problem" links, and two terminal messages that told you to run T3 Code's installer, now point
  to Majordome's download page and its always-on server guide.
- **No more T3 Code support tool.** The start-up error screen no longer offers a command that
  filed reports with T3 Code, and `majord triage` points to Majordome's own issue page.
- **Adding a computer no longer offers SSH.** That way of connecting needs a download Majordome
  does not publish, so it could never finish.
- **Phone-width fixes.** In Back up my brain, choosing a folder no longer pushes the page off the
  screen, and neither does "Do it by hand" on the always-on server page. The Journal's week fits
  on one line, finished rows in the reading list line up with the others, and the list of
  subjects in focus stays put while you tick.

**Try this**

- In a chat, say: "From now on, when I send you a receipt, rename it with the date and the shop,
  put it in admin/receipts and add a line to admin/receipts/log.md. Remember how to do this."
  The reply should end with a "Wrote a skill" line and a Review button.
- Open Settings, then Skills: the new skill is under "Waiting for your yes". Read it, then Keep
  it. It moves to "In use".
- Choose "Stop using" on it: it goes back to the waiting list, where Keep brings it back and
  Delete removes it.
- Open a note, press Edit, write something and press Done: Done is now at the top.
- On the Chats page, open the "…" beside a chat and rename it.
- Open Routines: each row says On or Off and when it last ran.
- In Settings, open Back up my brain and choose a backup folder with the picker.
- In a topic, press Cmd+T: a new chat about it opens. Send it a message, go to another chat, and
  watch the dot on its row in the sidebar.

## 0.10.18

**New**

- **Each chat shows which machine keeps it.** With an always-on server, the tabs of a topic and
  the chats listed under it in the sidebar carry a small icon: a server for chats kept on the
  server, a laptop for chats kept on this computer. Hover one to read it. Nothing changes when
  your notes are on one machine only.

**Try this**

- Open a topic that has a "Chat on this Mac" tab: the Main tab should carry a server icon and
  that one a laptop. Hover each to read where it is kept.
- Look at the chats listed under a topic in the sidebar for the same icons.

## 0.10.17

**New**

- **The side browser works on an always-on server.** A conversation kept on the server can now
  open pages and render previews there: the server image carries what the built-in browser
  needs, and Chrome keeps its own sandbox. A new server gets this on its own. On a server set up
  by hand before this version, fetch the two files again as the guide's "If something goes
  wrong" section shows.
- **"Go to a topic" in the Cmd+K list.** The topic search no longer needs its shortcut to be
  found: open the list with Cmd+K and pick it, or type "topic".

**Changed**

- **A smaller app.** The download no longer carries a leftover build file or the 3D phone and
  tablet models of a panel Majordome does not show. The installed app is about 28 MB smaller.
- **A new topic's first screen no longer names its folder.** The line "Notes go in …" is gone;
  the folder still shows under the topic's name at the top.
- **A topic's log is called "Log".** The panel beside a topic listed its `log.md` as "Running
  log", a name used nowhere else. It now reads "Log", like the file it opens.

**Fixed**

- **A backup problem shows at the top of "Back up my brain".** With two machines, the page listed
  this computer first, so a problem on the other one sat below a green tick, out of sight. The
  machine that needs you now comes first.
- **A new topic opens as soon as it is made.** With an always-on server, making a topic ran a
  whole backup before its conversation opened, so the window closed and nothing happened for
  several seconds. Now only the notes are exchanged with the server, and the window stays up,
  busy, until the topic is on screen.
- **A ready-made topic's routine joins its conversation.** With an always-on server the routine
  was added before the server had heard of the topic, so it kept a conversation of its own.

**Try this**

- Make a new topic: its conversation should open at once, with the window busy until it does.
- Press Cmd+K and pick "Go to a topic".
- Click "Fix" on the backup warning in the sidebar: the machine with the problem is at the top.
- In a conversation kept on your always-on server, ask the assistant to open a web page in the
  side browser.

## 0.10.16

**New**

- **Keys for topics and their chats.** Ctrl+Tab and Ctrl+Shift+Tab move through the chats of the
  topic you are reading, like tabs in a browser; Cmd+Option+Right and Left do the same.
  Cmd+Option+Down and Up open the next and the previous topic. Cmd+G opens a search over your
  topics: type a few letters and press Enter. All five can be changed in Settings, under
  Keybindings.

**Fixed**

- **Open in Obsidian finds the folder.** Obsidian answered "Vault not found" when it knew the
  notes folder under another path than Majordome does, such as a shortcut to it. The link now
  names the folder instead of its path.

**Try this**

- Open a topic with more than one chat and press Ctrl+Tab, then Ctrl+Shift+Tab.
- Press Cmd+Option+Down a few times to walk through your topics.
- Press Cmd+G, type the start of a topic's name and press Enter.
- Open a note from a topic and choose Open in Obsidian.

## 0.10.15

**Changed**

- **New chat no longer looks like the page you are on.** In the sidebar, New chat and the search
  button are now outlined rather than filled, they sit a little apart from the list of pages,
  and the page rows are slimmer. Only the page you are on is filled.

**Fixed**

- **Open in… shows with an always-on server.** Notes opened from a topic showed the server's copy,
  so the button to open the file in Obsidian or an editor was missing. It now opens this
  computer's copy of the same note, and the path shown on hover is the one on this computer.

## 0.10.14

**New**

- **Key facts beside every conversation.** The links, places, dates and names you mention are
  now listed on the right of the conversation, in the main chat of a topic and in every other
  chat. The list updates after each reply. A link opens; anything else is copied when you click
  it. Each update is one small extra request to your AI plan.
- **The conversation in short, and drawn.** Under the key facts, "In short" says in a few lines
  what you asked, what was settled and what is still open, rewritten after each reply. "Draw it"
  shows the conversation as a small diagram; a drawing is made only when you ask, and each one is
  one small request to your AI plan.

**Try this**

- In any conversation, mention a link, an address, a name and a day ("next Thursday at 10"),
  and wait for the reply: they should appear under **Key facts** on the right, the day written
  out as a date. Click the link, then click the name.
- Under them, read **In short** after a few replies: does it say where the conversation stands?
- Press **Draw it** in a conversation about a plan or a choice. Close it and press it again: the
  same drawing should open at once. **Draw again** makes a new one.

## 0.10.13

**New**

- **Subjects for the reading list.** Group what you saved around what you are learning: make a
  subject with **+ Subject**, file rows under it from their **…** menu, and press a subject to
  see only its rows. Put the few you are working on **in focus** and **Next** shows the top row
  of each, instead of the first three of the whole list. Subjects are separate from the topics
  in the sidebar. The assistant can file a row under a subject; it never makes one.
- **Open a note in another app.** A file open in **Notes** has a button beside its name that
  opens it in Obsidian, in an editor installed on this computer such as VS Code, or in the
  default app for its kind; it can also show the file in its folder or copy where it is. The
  button remembers the app you used last. It shows when the notes are on the computer you are
  using, so not on the phone.

**Try this**

- In Reading list, **Everything**: press **+ Subject**, name it, then file two rows under it.
- Choose the subject, open the **…** beside it and **Put in focus**; then look at **Next**.
- In **Notes**, open a note, press the arrow beside its name and choose **Obsidian**.

**Fixed**

- A chat under a topic is highlighted in the sidebar while it is open, like the topic itself.

## 0.10.12

**New**

- **With an always-on server, your conversations live on the server.** Chats you start on your
  computer are now kept on your always-on server, so your phone shows the same ones. Conversations
  you had before stay on your computer, listed under their topic as "Chat on this Mac". If the
  server can't be reached, Majordome says so instead of starting a second conversation on your
  computer. If the server's AI is signed out, conversations stay on your computer until it is
  signed in.
- **The assistant works on your reading list.** Ask it in any conversation to save a link for
  later, say what is next, note what you took from something, or find a few things on a subject
  and add them. Links it saves now get their title, picture and length like the ones you paste,
  and it writes a **Why** line on what it recommends.
- **Search the reading list.** The field above the filters finds rows by any words in their
  title, site, tags, summary, notes or link.
- **Done a bit.** On a Next card or in a row's **…** menu: say where you got to, and the row keeps
  it and steps aside until tomorrow.
- **A Trash for the reading list.** Removed rows wait in a folded Trash group, where you can put
  them back or delete them for good.

**Try this**

- Ask the assistant: "save https://… for later", then "what should I read next?".
- Open Reading list, type a word in the search field, and press **Done a bit** on a Next card.
- Remove a row, open **Trash** under the list and put it back.

**Fixed**

- **Reading list pictures fill themselves in.** A link saved before pictures existed, or while
  its site was down, stayed without one until you chose "Look it up again" on it. Majordome now
  looks those pages up again by itself when it starts.
- The Phone page says "your always-on server" in its sentences, not "Always-on server" as if
  that were a name.
- The sidebar's row of icons fills the width, with larger icons.

## 0.10.11

**New**

- **A topic's chats are tabs.** Under a topic's name there is now a row of tabs: **Main**, the
  topic's one continuing conversation, then its other chats, and a **+** that starts one more from
  the topic's notes. The cross on a tab marks that chat as done; the main one stays.
- **With an always-on server, your phone connects to the server.** "Set up my phone" on your
  computer now gives the address to the computer that runs your routines, when that is another
  one, and the code opens your phone on it. So the phone shows the routines and chats that live
  there and keeps working while your own computer sleeps. If your own computer already has an
  address, the page says so and offers to turn it off. To move a phone you already set up: turn
  that address off, press "Set up my phone", scan the new code and add Majordome to the Home
  Screen again.

- **The sidebar menu folds into a row of icons.** On a phone, Today, To-dos, Reading list,
  Routines and Reminders start as five icons on one line, which leaves the screen to your topics.
  The small arrow at the end of the row shows the names again, and the arrow next to
  "Automatic" folds them back. Works on a computer too; your choice is remembered per device.

**Fixed**

- On a computer that already had Tailscale, the Phone page opened the old Tailscale steps and
  made it look as if the phone still needed Tailscale. "Set up my phone" now always leads, and
  the Tailscale steps stay folded under "More private" unless you open them.

## 0.10.10

**New**

- A phone icon at the bottom of the sidebar, next to Settings, opens phone setup directly. It
  shows on a computer, not on the phone itself.

## 0.10.9

**New**

- **Your phone, with nothing to install on it.** Settings > Phone & notifications now starts with
  "Set up my phone": Majordome gets this computer its own address, you scan a code, add Majordome
  to your Home Screen and turn on notifications. No Tailscale and no account. The address is on
  the internet (only devices you add with a code get in) and the connection passes through
  Cloudflare; "Turn off this address" closes it at once. Tailscale is still there under "More
  private: only your own devices", and a phone already set up that way keeps working.
  Worth trying: set up your phone on mobile data, with Wi-Fi off, and send yourself a test
  notification.

**Fixed**

- The assistant panel's intro is one short line ("Ask about Private documents, or say what to
  change.") instead of two sentences describing where you are.
- Status no longer says routines "couldn't finish" on a computer that isn't the one running them.
  When your always-on server runs the routines, this Mac's dormant copies are not listed or
  counted as problems.

## 0.10.8

**Changed**

- **Chats have their own page.** The Recent and Earlier lists are gone from the sidebar. One
  "Chats" row under your topics, with how many are still going, opens a page listing the chats
  that aren't part of a topic, newest first, with the finished ones folded under "Earlier".
  Search in the sidebar still finds any chat.

**New**

- **Reading list: a Next view.** Just the first three things to do, each with **Finished** and
  **Not now**. Switch back to **Everything** any time.
- **Reading list: snooze.** Put something off until tomorrow, next week or in a month. It waits in
  a folded **Snoozed** group and comes back on its day by itself.
- **Reading list: videos and podcasts show how long they play**, YouTube included, and you can
  change what kind of thing a saved link is from its **…** menu.
- **Settings on a phone is a list you tap into**, with a "‹ Settings" button to go back, instead of
  a column of unlabelled icons.
- **Every Settings page starts with a title and one sentence saying what it is for**, and all
  pages share the same look. The page you are on is clearly marked in the list.

**Fixed**

- A brand-new notes folder no longer shows "Routines aren't running" for a few seconds.
- The strip above a topic's chat now says what it is: "Where things stand".
- Adding a Markdown file through a topic's Files offers "Open it", which opens the note.
- On Today, "Plan my day" sends straight away. If you already typed something, it is kept and
  nothing is sent for you.

**Try this**

- Reading list > **Next**, then **Not now** on one of the cards. On a video saved earlier,
  **… > Look it up again** should bring its length.
- Open Settings and click down the list: every page should look like the same app. Make the
  window narrow (or use your phone): Settings should become a list you tap into.
- Press "Chats" under your topics: your recent chats should all be there, and "Earlier" should
  hold the ones you marked as done.

## 0.10.7

**New**

- **Notes can be edited.** Open a Markdown note in Notes and press **Edit**: type, and it is saved
  a moment after you stop. **Done** goes back to the note as it reads. If the assistant or another
  device changed the note meanwhile, you choose whose version to keep.

**Changed**

- **Feed and Notes left the sidebar.** Both are still there: from Today ("All notes" and
  "Everything it did" beside "Lately in your notes"), from a topic's header and side panel, and
  from the command menu ("Open notes", "Open feed"). The Feed's dot became part of the card at the
  foot of the sidebar: "The assistant is waiting for you" or "…couldn't finish something".

**Fixed**

- In a topic, the "Where are we?" and "What's next?" chips now send at once. "Remind me…" still
  waits in the box for you to finish the sentence.
- Adding a Markdown file to a topic looked like nothing happened: it is a note, so it goes under
  Notes, not Files. The app now says so, and the Notes list and its count update right away.

**Try this**

- Today > "All notes", open a note with a table or a picture, press **Edit**, type, then **Done**.
- In a topic that already has messages, press "Where are we?": it should send by itself.
- Add a `.md` file through a topic's Files: a message should say it went to Notes.
- With the Feed gone from the sidebar, check you can still get to it from Today and the command
  menu.

## 0.10.6

**New**

- **A topic's page says where things stand.** Above a topic's chat, a short strip shows where
  things are and what comes next, kept by the assistant at the top of the topic's log. It folds
  to one line, and appears once the assistant has written it.
- **The topic's header names it**: its icon, its name, where its notes are, how many, and when it
  was last touched, with the topic's menu beside it.
- **The side panel is about the topic**: its notes, its to-dos (tickable), its routines and
  reminders, its files and its other chats. The usage meters are gone from there; one line appears
  only when your AI plan is running low.
- **Files open instead of downloading** when the browser can show them (PDFs, pictures, text),
  with a separate download button and the date beside each.
- **Mark a topic as finished.** It leaves the list and can be brought back from "Show finished";
  its notes and chat stay.
- **A first screen for a new topic**, with three ways to start.
- **One-tap replies.** When the assistant ends with an offer ("Want me to set a reminder?"), its
  answers appear as buttons under the message.
- **Days in a chat.** A quiet line names each day, and "New since you were last here" marks what
  arrived while you were away.
- **A quieter chat.** "Worked for 6s" rows and the model picker in the message box are gone (both
  remain in Settings), and the jump bar on the left appears only in long chats.

- **The server updates itself.** An always-on server now updates every night at 05:00 and clears
  out old versions. One set up by hand needs a one-time command; see the Always-on server guide.
- **One "needs attention" card.** The card at the foot of the sidebar now also appears for a
  signed-out AI account, routines that can't run, and a computer that can't be reached. With
  several problems it says how many and opens Status.
- **Phone & notifications is one page.** Phone setup is a checklist that ticks itself off, with
  notifications below it.
- **Plainer Settings.** About 145 labels are reworded, and the Connections page links to where a
  sign-in is fixed.
- **Tags and a summary, written for you.** When you save a link, your own AI account suggests up
  to three tags and one sentence on what it is about. Tags you already use are preferred, and
  nothing you tagged yourself is changed. With no AI account ready, the link is saved as before.
- **Reading list thumbnails.** A saved link shows its page's own picture (a video's thumbnail, an
  article's cover). For links saved before, use **… > Look it up again**.

**Fixed**

- A GitHub sign-in is no longer forgotten the first time GitHub refuses it, only after two rounds
  in a row.
- Settings search finds pages by everyday words: "phone", "text size", "sleep", "laptop".
- Reading list: "Hide finished" is a switch, so you can see whether it is on.

**Try this**

- Open a topic: the header should name it and link to its notes; the side panel should list its
  notes, routines and files.
- In a topic, say something that changes where things stand, then reopen the topic: a "Where
  things stand" strip should appear above the chat. (It needs the assistant to write it first.)
- Ask the assistant something it will answer with an offer, such as "remind me about this": do
  buttons appear under its reply, and does one tap answer?
- Topic menu > Mark as finished, then "Show finished" at the end of the list and Bring back.
- Create a new topic and look at its first screen.
- Click a PDF in a topic's Files: it should open in a tab, not download.
- Reading list: save a new link and wait a few seconds; "Adding tags and a summary…" should give
  way to tags and a sentence under the title.
- Reading list: on the two links you already saved, **… > Look it up again** should bring their
  pictures. Save a new video and a new article and check both show one.
- Settings > Phone & notifications: do the steps already done show "Done"? Does the old
  Notifications entry in the command menu land on the notifications part?
- Sign out of your AI account (or turn it off) and watch the foot of the sidebar.
- Search Settings for "phone" and "text size".
- On the server: run the one-time command from the guide, then `systemctl list-timers` should list
  `majordome-update`.

## 0.10.5

**New**

- **Reading list.** A screen in the sidebar for what you want to read, watch or listen to later.
  Paste a link and Majordome looks up its title, where it is from and how long it takes. Tag,
  star, reorder by dragging, add a note, mark finished, filter by kind or tag. The list lives in
  your notes folder.
- The ready-made topics "Reading" and "Learning" are gone; the Reading list replaces them.

**Try this**

- Paste an article link, a YouTube link and a plain title. Paste the same link twice.
- Drag a row, tick one as finished, turn "Hide finished" off and on.
- In a chat, say "save this for later" with a link, then look at the Reading list.
- Row menu > Ask the assistant about this, before and after finishing something.

## 0.10.4

**New**

- **New sidebar.** New chat is a button with search beside it; then Today, Feed, Notes, To-dos;
  Routines and Reminders sit under "Automatic". Connections moved to Settings.
- **The backup warning is a card** at the foot of the sidebar, shown only while something is
  wrong.
- **Settings opens on Status** and is grouped by what you are setting up: Your notes, The
  assistant, Your devices, This app, with Advanced folded away. "Chat" is now "Writing messages",
  "Chats" is "New chat defaults", "Keybindings" is "Keyboard shortcuts".
- About 27 settings that only matter when writing code are hidden.

**Fixed**

- A topic you drag no longer jumps back for a moment after you drop it.
- A reminder set with the assistant no longer links to a chat you can't find again.

**Try this**

- Click the search button: the field appears under New chat and goes away when left empty.
- Drag a topic to a new place and watch the moment you let go.
- Open Settings: it should land on Status.

## 0.10.3

**New**

- **Dragging topics** to reorder them: the topic follows the pointer and the others make room. On
  a phone, hold a topic for a moment, then drag.
- **Ready-made topics** in New topic (Meals, Money, Health, Trips, Home and paperwork, Job
  search, People), each with starter notes and usually a routine that posts in the topic's chat.
  A folder you already have for the subject is used as it is.
- **Ready-made routines** on the Routines page: What needs a reply, Prepare tomorrow, Evening
  journal prompt.

**Try this**

- New topic with an empty name: pick a ready-made one, then check Routines for its routine.
- Routines > Ready-made routines > Add.

## 0.10.2

**New**

- **Setup can't be skipped by accident.** The welcome page stays until the assistant is ready or
  you choose to continue without it.
- **Failed loads say so**, with a way to try again, on Routines, Reminders and To-dos.
- **Plainer menus and settings**: chat, the assistant, AI account, notes folder, computer.

**Try this**

- Today with no AI account set up: it should say so and link to the fix.
