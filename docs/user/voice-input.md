# Voice input

Dictate into the composer instead of typing. The transcript lands in your draft
for review, and only sending the message sends anything to an agent. Dictation
also works in citation comments, diff and file annotations, pull request
comments, replies, and review summaries, and in the desktop app's browser
annotation editor.

On iPhone and Android, voice input transcribes on the device by default. To opt in
to a named environment on that phone, open **Settings → Voice → Transcribe on**. See
[Voice input on mobile](./composer.md#voice-input-on-mobile).

## Choose where audio goes

On web and desktop, you choose where transcription runs.
Nothing is sent until you choose one: open **Settings → Voice** and set
**Transcribe with** to the environment that should transcribe for you.
On a new device, the microphone or dictation shortcut opens that setting from the composer.
Microphone audio recorded on this device is sent to that environment over your
authenticated connection, transcribed there, and discarded. The choice is saved
on this device only, so every computer and browser you use asks for it once.
Set it back to **Off** at any time; a recording in progress is discarded.

If the chosen environment goes offline, voice input waits for it. T3 Code never
substitutes another environment.

In the desktop app on macOS 26 or later, you can instead choose **Apple Speech**
under **On this Mac**. Audio stays on the Mac and macOS transcribes it. The first
recording in a language can take longer while macOS downloads its speech model.
**Language** set to automatic uses your Mac's language. Silence filtering and
filler-word removal are not available; the dictionary applies only when transcript
cleanup is on.

For cloud dictation, choose **OpenAI** or **Grok Voice Transcribe** via the environment
you want to use. If it needs a key, enter one and choose **Save and enable**.
You can also choose a [secret provider](secrets.md) instead of **Value** and enter a
reference. Unlock the vault on that environment before dictating. Anyone with
dictation access to the environment can use the key, but only this device opts in.
If a key is already saved, just confirm the provider. After
you stop, the environment forwards your recording and any vocabulary hints to
the selected provider, which bills its API account. No local model download or chat
subscription is needed. Switch back to **This device** on mobile or **Off** on
web and desktop to stop sharing. Removing the key stops that provider for everyone
on the environment.

**OpenRouter** works the same way but has no default model: pick one from its live
speech-to-text catalog when you enable it, or later under **Manage OpenRouter**.
The model choice is yours alone and needs no settings access, so anyone with
dictation access can pick a different model without touching the saved key.
OpenRouter chooses who runs the model. T3 requests zero data retention; your
OpenRouter account can also allow safety retention. If no endpoint qualifies,
dictation fails instead of switching models.
Vocabulary hints are not sent to OpenRouter; dictionary spellings are applied
after transcription. If OpenRouter stops listing your model, dictation stops
until you choose another.

## Set up a model

In **Settings → Voice → Transcription**, download a model and choose **Use model** if it
isn’t already selected. **Test model** lets you try it without sending a message.
If you use the composer microphone before a model is installed, it offers to download one.
The recommendation uses your Voice language, or your system’s preferred languages with **Auto-detect**.

If another app already downloaded one of these models, you don’t need a second copy.
**Download** first looks in Handy’s model folder and the Hugging Face cache on that
environment and uses a copy it finds there instead of downloading. For a copy anywhere
else, on web or desktop, paste the path of the model file or its folder under the model
list and choose **Use existing**. The path is on the environment
that transcribes, not on the device you are using. T3 Code checks that the file is exactly a
model from its list and then uses it in place. Removing the model in T3 Code leaves your file
alone; if the other app deletes it, download or link the model again. Files in another
format, such as Core ML, ONNX, or MLX builds of the same model, can’t be used.

Select the languages you dictate in to compare models that support all of them.
Accuracy shows how often the model got words or characters wrong in each
language; speed is the time to transcribe 30 seconds on a reference CPU or GPU,
matching the selected environment's transcription backend. Recommendations use
the same reference tier for every selected language. Choose **All languages** to
browse without a language preference. Filtering does not switch your model.

**Advanced** controls GPU or CPU use and when an idle model is unloaded. With hardware set to
**Auto**, a recording that fails on the GPU is retried once on that same
environment's CPU; a GPU you picked yourself reports the error instead. Nothing
is ever retried on another environment. Models marked **Live preview** show
text while you speak. On web and desktop, turn off **Advanced → Streaming transcription**
to transcribe with the same model after stopping instead. This may help when live
transcription falls behind. The preference is saved on this device and only applies
to models that support native streaming. Other models can process long recordings in chunks at pauses
while you record; models with built-in long-form support transcribe when you stop.

## Dictate

Press the microphone in the composer, or `mod+shift+d` (`mod` is Command on
macOS and Ctrl elsewhere). Press again, or the check mark, to finish; `Esc`
discards the recording and leaves your draft unchanged. Recordings last up to
five minutes. Text is inserted at the cursor or replaces the selection you had
when recording started, and the editor is read-only while dictation runs.
Changes that reach the draft meanwhile, such as a cited message, are kept;
the text then goes after your selection instead of replacing it.
A file or thread you paste or drop in meanwhile can be removed by focusing its
chip and pressing Backspace or Delete.

Pressing Send while dictating finishes the recording and sends the draft once
the transcript has been inserted. Cancelling also cancels that queued send. In
the other editors, Save, Comment, Reply, Submit review, or Attach works the
same way, and the shortcut targets the editor that has focus, or the composer
when none does. In the desktop browser's annotation editor, the microphone and
the shortcut work while the page has focus; the page you are annotating never
sees the recording, which runs in T3 Code itself.

**Dictation shortcut** in Voice settings picks how the keybinding behaves:
**Auto** tap-toggles or records while held, **Hold** records only while the keys
are down, and **Toggle** always needs a second press. Change the chord itself in
[Keybindings settings](./keybindings.md).

## Improve recognition

- **Language** picks what you speak. **Auto** lets a multilingual model detect
  it. Models that translate offer **Translate to English**.
- **Dictionary** holds names and terms the model should get right. Add an alias
  under a term when transcription keeps producing a particular misspelling.
  Your dictionary is saved on this device. The name of the project you dictate
  in is sent along as a hint.
- **Project dictionary** is vocabulary saved with a project on its environment,
  so everyone who dictates in that project gets the same spellings. Pick the
  project at the top of Settings to edit it; with an environment selected, the
  entries apply to every project there. Project spellings win when they overlap
  your personal dictionary. Each recording carries up to 100 entries from the
  two combined.
- **Silence filtering** is on by default. Your chosen environment skips non-speech
  audio before transcription. Turn it off to keep those sections. Filtering happens
  after upload: it does not grant permission to send audio or reduce how much is sent.
- **Remove filler words** drops hesitation sounds from finished transcripts.

Language and these preferences travel with each recording to the chosen
environment; nothing else about the project is sent.

## Clean up transcripts

**Transcript cleanup** is a separate choice and is off by default. When on, the
finished transcript and up to 1,024 characters each from before, inside, and
after your selection are sent to the cleanup model on the draft's environment,
which fixes punctuation, numbers, and spoken corrections such as "make it 42,
sorry, 24". Depending on the model, that can involve an external service. Audio is never
sent to it. Use the built-in instructions or write your own, press **Skip**
while cleanup runs to insert the raw transcript, and if cleanup fails the raw
transcript is inserted.

Cleanup uses the environment's text generation model unless you pick a
**Cleanup model** for that environment, for example a cheaper or faster one.
It can be a text generator instead of a coding agent; see
[text generation models](./text-generation.md).

If cleanup misses the way you correct yourself, set a **Correction cue**: the
word or phrase you say to flag a correction, such as "scratch that". Cleanup
applies the correction only where the context shows one and drops the cue, and
the model hears the cue as a dictionary hint.

## Reading replies aloud

The speaker button under an answer reads it aloud, on the iPhone, on Android, in the Mac app and in
a browser.
Press it again to stop. Reading also stops when you leave the chat, start dictating, or ask for
another answer to be read.

The voice costs nothing and needs no key or account. The first time, Majordome asks to download it,
once, and keeps it on the device. After that the speech is made on the device. The answer itself
still comes from your AI provider, as before.

- **iPhone and Android:** 145 MB, fetched from GitHub. On mobile data the button says so.
- **Mac app and browser:** 220 MB on most computers (145 MB where the graphics card lacks 16-bit
  floats), fetched through majord.link. The speech is made by the graphics card, so the button is
  shown only where the browser has WebGPU: the Mac app, Chrome, Edge, and Safari 26 or later. The
  first sentence takes two or three seconds while the voice gets ready; the button shows three dots
  until sound starts. A browser may empty its storage when the disk runs short; Majordome then asks
  for the download again.

In the Mac app and the browser, `mod+shift+u` reads the newest answer on screen, or stops the
reading; so does **Read the latest reply aloud** in the command palette. Change the chord under
**Chat: Read the Latest Reply Aloud or Stop** in the keyboard shortcuts.

Code blocks and tables are not read; you hear that there is code or a table on screen. The answer
is read in its own language when that is clear, otherwise in the app's. The voice speaks 31
languages, French and English among them.

In **Settings → Voice → Speaking**, play each voice and pick one, or remove the download. Reading
aloud asks for it again the next time.

The voice is Supertonic 3, used under the BigScience OpenRAIL-M licence. Its use restrictions are
in **Settings → About → Open source licenses**.

## Talking with the assistant

You can talk instead of typing, on the iPhone, on Android, in the Mac app and in a browser. When the
message box is empty, the round button where Send sits starts a conversation in that chat: you speak, the
assistant answers aloud, and it listens again.

On the phone the same button is on the home screen, beside "Ask anything": it opens a new chat that
is already listening.

- **Your turn ends** about two seconds after you stop talking. Send ends it yourself.
- **To cut an answer short,** touch or click the panel. The assistant stops, on your computer too,
  and listens. Talking over it does not interrupt it: nothing listens while it speaks.
- **Answers are shorter.** While you talk, the assistant is asked for a few spoken sentences with no
  tables, lists or code, and to say that the detail is on screen when there is more. What you said
  appears in the chat as a normal message.
- **Approvals and questions.** The assistant says it needs your answer on screen and waits. Answer
  the card; the conversation goes on from there. Nothing you say approves anything.
- **It ends** when you close the panel, leave the chat, or say nothing for 30 seconds. Words not yet
  sent stay in the message box. If the connection drops during an answer, you hear what had
  arrived, then that the connection was lost.

A soft sound marks your message being sent, and a quieter one repeats while the assistant is
thinking.

What goes where: the assistant's voice is made on the device, as for reading aloud, and asks for
the same one-time download. What you say is transcribed wherever your voice input is set to. The
words then go to your AI provider like any message you type.

### On the phone

**Talk**, on the app icon's menu on the Home Screen, opens a new chat that listens at once.
Play/pause on your headset cuts an answer short. The conversation goes on when you lock the phone
or switch apps, so it can stay in your pocket; on Android a notification shows it is on, with Stop.
A call ends it, and the screen stays awake while the panel is open.

What you say is transcribed on the phone by default (iOS 26 or later; Android 12 or later with
Google's on-device speech), or on the computer or cloud model you chose under
**Settings → Voice**. Another phone needs one of those; without either, the button is not shown.

### On the Mac and in a browser

`mod+alt+v`, or **Start voice chat** in the command palette, starts and ends a conversation in
the chat on screen. `Space` or `Esc` cuts an answer short, `Enter` sends what you said, and `Esc`
otherwise ends it. Starting dictation or asking for a reply to be read aloud ends it too.

What you say is transcribed where your dictation is: the model on your computer, Apple Speech
(macOS 26 or later, in the Mac app), or a cloud key. If you have not chosen yet, the button opens
that choice first. Each turn is transcribed once you stop talking, so the words appear when the
message is sent, not while you speak.

The button is shown where Read aloud is: it needs WebGPU, a microphone, and a connection you can
write messages on. Safari asks for a click before it plays or records sound more strictly than
other browsers; if it will not listen again after an answer, the conversation ends and says so.

## Test and troubleshoot

In **Settings → Voice**, voice input uses the first connected microphone in the
**Microphone** list. A microphone joins the list below System default the first
time it is seen, so nothing changes until you move it up. If a preferred
microphone is unplugged, the next connected one is used.

**Test microphone** records from that microphone for up to ten seconds and
plays it back in your browser; the audio stays on this device and is never transcribed, so silent playback
points at the microphone. **Test model** on the selected model shows a transcript using the
same environment, language, and dictionary as the composer, but skips transcript
cleanup even when it is on, so you see what the model heard. Browser recording
needs HTTPS or localhost and microphone permission; for a remote server over
plain HTTP, use the desktop app.
