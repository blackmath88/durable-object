Three ideas set aside:
1. A side column of labelled buttons driving a centred radio diagram.
2. A six-step vertical slideshow advancing one sentence per screen.
3. A skeuomorphic stereo cabinet with browser-window mockups and a log console.

Choice:
One flat, directly touchable bench centred on `radio:kitchen`, with nothing attached at first. Rooms and a removable key pin sit on the left, the 07:00 alarm and station marks on the radio itself, and two pluggable bodies (Unit A with a speaker, Unit B without) on the right. Four separated registers below keep name, wishes, body generation, and last report apart.

What I gave up:
Guided step buttons, prose explanations, and a visible event log. The reader learns only by pulling the key, ringing the alarm, leaving the tab, and dragging Unit B onto the socket.

Durable Object behaviour that carries it:
Single-instance addressing by name, volatile memory cleared on hibernation while storage persists, at-least-once single-alarm delivery deduplicated in storage, permission checked inside the object, and monotonic generation fencing that refuses stale reports from replaced bodies.
