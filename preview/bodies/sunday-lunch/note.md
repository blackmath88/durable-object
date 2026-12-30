# Note

**What is wrong with `stream/first-broken-page.js`:** It turns stream cancellation into an anonymous print-shop chore with no stakes, where clicking a button only counts abstract surplus sheets in a tray.

**Three ideas set aside:**
1. An AI reply streaming word by word until the reader hits stop on a mistake.
2. A live build log streaming lines until the first failing test.
3. A live auction ticker the reader pauses before bidding.

**Choice:** Sunday lunch at her parents' house, where Mara streams holiday photos from `roll:mara` to the living-room TV before the roll reaches Friday night. The reader advances the slideshow and yanks the stop plug on the cable. Pulling early stops the phone while only a holiday photo is on the wire; waiting one photo too long lets Friday night slip onto the wire, so the phone stops yet Friday night still flashes onto the TV.

**What I gave up:** Variable buffer sizes, a delete button, and a second room or mode. One cable and one plug keep the whole tension on timing.

**Durable Object behaviour:** A stoppable `ReadableStream` from one named object (`stream/first-broken-page.js`), where cancellation stops future chunks but cannot recall what already left.
