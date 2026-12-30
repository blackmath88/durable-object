# Mooring at bollard:7

## Three ideas set aside
1. Tug-of-war over a rope or auction paddle: a disguised button race.
2. Dragging a coin or ticket into a box: seat booking with a drag instead of a click.
3. Turning a shared dial against a rival: another version of the existing counter and dial pieces.

## The choice
Two boats, Ada and Nori, face a single iron mooring post named `bollard:7`. The reader grabs Ada's rope loop and drags it onto the post, or holds back while Nori throws first. Both can reach at once. Each throw travels across the gap before `bollard:7` puts the wishes in one order; the loser sees their loop slip off in red while the winner's line cinches tight.

## What was given up
No multi-bollard harbour, score counter, queue history, or mode toggle. There is one post and one gesture, with no log of past races.

## Durable Object behaviour
Single-threaded storage ordering per named object (`bollard:7`), message travel time separating request from decision, idempotent duplicate claims, and hibernation clearing memory while storage holds the moored owner.
