# KELELA Access mobile app (Expo, React Native)

On the phone it appears as **Lumi**, with a game-style picture as its icon, so that it does not stand out.
Expo Go shows its own icon on the home screen: the Lumi icon appears only in a built app. Confirm the right to use
the picture (and that the name is free) before publishing. Inside, the screens still say KELELA.

Survivor side only. It uses the same backend as the website and reads the website's translations, legal text and
emergency rules from `../access/src`, so those are edited in one place.

## Run (Android emulator)
```bash
cd apps/mobile
nvm use 22
export JAVA_HOME=$(/usr/libexec/java_home -v 21)
npm install
npm run android    # builds Lumi (debug) and starts Metro; the backend must be running on port 8000
```
Checks: `npm run typecheck`, `npm test` (locked record, shake detection and app lock rules).

The emulator reaches the backend at `http://10.0.2.2:8000`. A built (release) app needs `EXPO_PUBLIC_API_URL=https://...`.
Emergency numbers are built into the app from `../access/public/emergency-data.json`; rebuild after exporting new ones.

## What is in version 0.1
Home, Get help now, quick exit, Find services, the floating guide chat (typed or spoken questions, read aloud, feedback), What's happening, Online abuse,
Know your rights, About, Settings (language, theme, contrast, text size, screen reader help, guide voice, privacy),
five languages, the locked record (PIN, encrypted screenshots and notes), contact requests with My requests, and
Shake to lock (shake or the eye button shows a plain game screen; optional PIN to come back).

## Not done yet
Exporting the record, a final package id (now `com.example.lumi`), a release build, iPhone testing,
right-to-left layout for Arabic (text only is right-aligned), native-speaker review of translations.

## Tested on an Android emulator (2026-12-05)
Lumi debug build installs and shows its icon. Floating chat: open, ask, answer cards, emergency warning, quick exit, feedback, keep after close, clear,
read aloud (start and stop, English).
Not yet confirmed: voice recording and transcription, Amharic read aloud.
The debug build needs Metro running on the computer; there is no standalone (release) build yet.

Earlier run in Expo Go:
Home, Get help now, services, guide, information pages, English/Amharic switch, quick exit, and the locked record
(create, note, picture, view, lock, wrong PIN, unlock, delete, erase). Not tested: TalkBack, a real phone, iPhone,
the lockout wait on a device, and whether the soft keyboard covers buttons on a real phone.

## Contact requests
Simulated, as on the website. The anonymous session is kept in memory only, so closing the app or leaving quickly
disconnects earlier requests: they can no longer be seen or withdrawn from the phone.
Emulator: form, review, consent, send, My requests, withdraw, and the list being gone after leaving quickly.

## Photo and audio capture in the locked record
A safety card is shown before the first capture after each unlock. Recording starts only on a press, covers the
screen while on, and stops and saves on hide, shake, leaving the app or screen off (10 minutes at most). Android's
green camera/microphone dot is visible to others. The camera app may keep its own copy in the gallery or add a place
to the picture. Audio and playback need a readable temporary file for a moment; it is deleted afterwards.
Emulator: record, shake stops and saves, back key stops and saves, throw away, play and stop, take a photo, record
stays unlocked through the permission question and camera, temporary files removed.
Not tested: whether the sound is audible (the emulator runs without audio), screen-off during recording, the
10-minute limit, permission refused, low memory killing the app while the camera is open, a real phone, iPhone.
Video is not implemented. Location is not saved with captures.

## Incident timeline
Entries in the locked record are grouped by the day they happened (newest or oldest first), can carry an optional
incident name to filter by, and their written details can be edited (the change time is kept; the file, its
fingerprint and the added time do not change). Earlier text is not kept. Dates are read as year-month-day in the
Gregorian calendar only; Ethiopian-calendar dates would sort wrongly. Anything else is listed under "No clear date".
Emulator: add two notes, both orders, incident filter, edit, delete. "No clear date" is covered by computer tests only.

## Exporting chosen items
Nothing is preselected. A check screen lists what will be written and warns before Android's folder picker opens.
Copies (the attached files plus `details.txt`, with typed details optional) go into a new `files-<time>` folder and
are **not encrypted**. Android then keeps Lumi allowed to use the picked folder until the app is removed or its data
cleared. Nothing is sent or shared by the app. No new package.
Emulator: choose two items, warning, write to Documents, exported photo matched its fingerprint, cancel at the
picker. Not tested: audio export, several files at once, "without typed details" on the device, a full or removed
storage, hide or shake while writing, a real phone, iPhone.

## Safety check-in timer

More, Safety check-in (Home shows a card while a timer exists). Presets 5, 15, 30, 60 minutes or 1 to 1440 of her own; default 5.
Nothing is ever sent by the app: when time is up she opens a prepared text message (optionally with a one-time map link) and
presses send. Chosen photos, screenshots or recordings from the locked record can go, after her record PIN, one at a time
as a picture message to the number (`expo-sms`; Android attaches one file) or all by email if she gave an address
(`expo-mail-composer`). She presses send herself. Mobile networks may refuse large MMS files. No evidence is included unless chosen.
The reminder (`expo-notifications`) is titled "Lumi" with game-style words she picks or writes; no pop-up channel.

**Send automatically is a placeholder:** a disabled button. Adding provider keys alone will not enable it. Still to build:
hosted server timer with cancel, SMS and email providers, consent for storing the contact and message, warning and grace
period, and handling of offline phones and false alarms. Text and email alert only, never evidence.

Stored while a timer exists (SecureStore): time, name, phone, message, reminder words, email, chosen entry ids. Deleted when
the timer ends. Anyone who can open Lumi can see and end it. Quick exit and hide do not end it. Unencrypted attachment copies
go to the app cache and are deleted when the timer ends, before the next send, or at next app start.
Limits: no help if she cannot reach the phone; reminders can be late or missing; Android does not report whether anything was sent.

Tested on the emulator (2026-12-05): preview; 1-minute timer; reminder delivered with the app in the background, with the chosen
words; notifications refused (timer still runs); timer survives restart; time-up screen; end timer; text message opened
filled in, not sent (draft removed); choosing a file with the record PIN; preview of file and recipient; wrong PIN at send time.
Picture message (emulator): after the record PIN, the messaging app opened with the number, the photo and the text filled in;
not sent, draft removed; Lumi was locked again on return. Not tested: sending or receiving an MMS, large files, audio,
other messaging apps, setup and preview without an email address.

Reported working by the user on the emulator (not observed by the developer): opening the email with the chosen photo attached.
**Not tested:** whether such an email arrives with the file, audio attachments, several files, at which moment the attachment copies are deleted (the copy folder was absent when checked after the user's test), map link, 15 more minutes with notifications allowed, own reminder words, Amharic screen, no-mail-app case, 5-minute
early reminder, real phone, iPhone, TalkBack, battery saving, restart of the phone.

## Shake to lock
On by default, only while the app is open. Hold the picture on the game screen to come back. **Without a PIN anyone
who knows this can open the app.** The PIN and the "hidden" state are saved in secure storage only once a PIN is set.
Without a PIN, hiding also disconnects contact requests. It hides; it erases no history, notifications or screenshots.
Emulator (simulated sensor): shake, gentle movement, eye button, off switch, PIN set, wrong and right code, still
hidden after restart, PIN removed. Not tested: a real hand shake on a real phone (sensitivity values are estimates),
false triggers while walking or riding, TalkBack on the game screen, iPhone. Fingerprint unlock was not added.

## Safety limits of the locked record
- Each added picture gets a SHA-256 fingerprint and "Check this file". It shows whether the saved copy changed since
  it was added; it proves nothing about the original or when it was made. Someone who can open the record could
  delete the entry and add another. Emulator: the fingerprint matched one computed outside the app; "Unchanged" shown.
  "Changed" and "cannot be read" are covered by computer tests only.
- The PIN guards the app; the encryption key is held in the phone's secure storage and is not derived from the PIN.
- A rooted or monitored phone, or spyware, can defeat it. It does not hide that the app is installed.
- It has not had a security review. Do not offer it to real survivors before one, and before a safety expert approves the wording.
