# Homepage proposal · What survives when you unplug the phone?

[Full T3 assignment](T3-MISSION-03.md) · [Twelve inverted objects](INVERTED-OBJECTS.md) · [Continuity](CONTINUITY.md) · [Synthetic cases](CONTINUITY-CASES.json) · [Field guide](FIELD-GUIDE.md)

## The first ten seconds

Open directly on Claude’s stage. A small phone, the named circle **Evening set** and a player are already there. A loop is visibly running. The small heading says **Durable Objects**. The question is **If you unplug this phone, does the music stop?** The primary control is **Unplug the phone**.

Start with the phone as a remote. Its line disappears. The player keeps time. Leave the circle and its name exactly where they were. Offer **Try as keyboard**, then **Try as player**. Keep the same set, people and moment of disconnection. Show what changed in a single sentence beside the scene. Make roles directly selectable for replay.

| Role | Visible consequence | What the visitor can check |
|---|---|---|
| Remote | The player carries on | The disconnected phone has lost control |
| Keyboard | Its chord ends, the loop continues | Another player’s notes remain |
| Only player | All sound stops | The arrangement can be restored silently. Start is explicit |

Place the explanation after the first action. “Evening set remembers the arrangement. The player makes the sound.” Then ask **What deserves its own name?** Let the equipment fade until only the named set remains. Introduce Radio as the next named example on the same stage. Let the visitor change the hardware around it, then keep the hardware and change the application. Try the red button handoff before the room versus speaker replay. A digital twin is one possible answer. The set itself is another.

## Integration notes

Work in blackmath88/durable-object. Inspect AGENTS.md if present, current branches, PRs and deployed previews. Record source SHAs and adapt to newer work. Keep the following responsibilities separate.

- Use [#3](https://github.com/blackmath88/durable-object/pull/3) as the integration base while it contains [#1](https://github.com/blackmath88/durable-object/pull/1). Preserve the tested engine, eight experiments, Mission, evidence, offline behaviour, original prototype and old deep links. Check the story snapshot sync script.
- Read this proposal and its adjacent research from the docs branch or main. Bring the necessary docs into the new branch. Use [#6](https://github.com/blackmath88/durable-object/pull/6) for design/ including its README, north-star, atlas and catalogue. It already contains #2 and #4. Preserve those HTML files unchanged as comparison references. Work on a fresh integration branch.
- Open and interact with all three studies before editing. Use $refine-ui. Build the homepage in HTML, CSS and JavaScript. Start with the original stage geometry, type, spacing and controls. Keep the pale field, quiet left navigation and short right-hand lesson. Avoid a marketing hero, feature tiles and dashboards.
- Follow the meaning of every mark. Filled circle awake, outline asleep, permanent nameplate, blue for messages and saved state, red for refusal or failure. A disconnected phone does not imply the object slept. Use text as well as colour. Messages travel continuously behind the Worker. Keep labels legible. Provide pause, replay, reduced motion and a readable static final state.
- Make the three outcomes above executable through deterministic events. Preserve one world across the scene, caption and optional evidence. Distinguish the simulator’s view of the player from the coordinator’s last report, which can be stale. Use only synthetic data. Audio is optional and requires explicit user action. Never infer audibility from an acknowledgement.
- Add quiet Story, Atlas, Code and Lab navigation. Keep the current example when a real mapping exists. Otherwise label the related study and provide a return to the exact previous scene. Do not invent matching source lines. Distinguish illustration, simulation and source example. Reuse the existing studies for deeper exploration. Add the twelve examples as a new Atlas collection with two playable cases and ten predictions. Follow the full assignment for scope.
- Let visitors compare request nine under room and speaker ownership. Keep Ada in Kitchen borrowing the Studio speaker. Both runs have four owners. Show who sees the change from the execution trace. Ask the visitor to predict before replay. Keep the answer out of the first frame.

## Review before handoff

Run existing domain, prototype, browser and story checks using the current scripts. Add regression tests for each disconnect, stale reports, silent restore, explicit restart, replay, Back and unchanged legacy routes. Compare the originals, #3 and the new page in three rendered passes covering composition, motion and touch. Inspect 360, 768 and 1280 px, keyboard focus, reduced motion and console errors. Verify that the old reference files are unchanged.

When this mission is commissioned, open a draft PR and publish a dedicated Cloudflare static preview with an explicit public asset allowlist. Keep production, existing previews and real devices untouched. Verify the remote interactions and return the URL, commit, screenshots, tests and remaining gaps. No merge. No live Durable Object provisioning.

**Owner evaluation** · Can someone explain why the same unplug action has three outcomes, then choose an owner for a shared presentation remote? Record actual feedback separately from browser checks.
