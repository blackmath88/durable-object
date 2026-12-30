import { address } from "./world.js";
import { metrics, compare } from "./scenarios.js";
const json = (x) =>
  "<pre>" +
  JSON.stringify(x, null, 2).replaceAll("&", "&amp;").replaceAll("<", "&lt;") +
  "</pre>";
export const options = (values, selected) =>
  values
    .map(
      (v) =>
        "<option " + (v === selected ? "selected" : "") + ">" + v + "</option>",
    )
    .join("");
const station = (t) => t.station + " r" + t.revision;
export function physical(w, selected) {
  return (
    "<h2>House · " +
    w.config.policy +
    " owners · tick " +
    w.time +
    "</h2>" +
    Object.entries(w.speakers)
      .map(([id, s]) => {
        return (
          '<section class="room ' +
          (selected === id ? "chosen" : "") +
          '"><b>' +
          id +
          " · " +
          s.room +
          "</b> · " +
          (s.online ? "online" : "offline") +
          " · desired " +
          station(s.desired) +
          " · reported " +
          station(s.reported) +
          (s.desired.revision !== s.reported.revision
            ? " · <strong>pending r" + s.desired.revision + "</strong>"
            : "") +
          "<br>Last target from " +
          (s.desired.key ?? "none") +
          "<br>" +
          w.clients
            .filter((p) => p.speaker === id)
            .map((p) => {
              const key = address(w.config.policy, p),
                o = w.owners[key];
              return (
                p.remote +
                " " +
                p.name +
                " → " +
                key +
                " · " +
                (p.connected
                  ? o
                    ? station(o.saved)
                    : "untuned"
                  : "disconnected") +
                (p.write ? "" : " · read only") +
                (o?.memory
                  ? " · instance " +
                    o.generation +
                    " · " +
                    o.memory.changes +
                    " changes"
                  : o
                    ? " · evicted"
                    : "")
              );
            })
            .join("<br>") +
          "</section>"
        );
      })
      .join("")
  );
}
const table = (heads, rows) =>
  '<div class="scroll" tabindex="0"><table><thead><tr>' +
  heads.map((h) => "<th>" + h + "</th>").join("") +
  "</tr></thead><tbody>" +
  rows
    .map(
      (row) => "<tr>" + row.map((x) => "<td>" + x + "</td>").join("") + "</tr>",
    )
    .join("") +
  "</tbody></table></div>";
export function summary(w, baseline) {
  const sets = baseline ? [baseline, w] : [w];
  const results = baseline
    ? compare(baseline, w)
    : [
        {
          config: w.config,
          metrics: metrics(w.events),
          outputs: Object.values(w.speakers).map((s) => s.reported.station),
        },
      ];
  const contrast = sets
    .map((run) => {
      const last = run.events.filter((e) => e.request === "q9");
      const save = last.find((e) => e.operation === "save");
      return (
        "<p><b>" +
        run.config.policy +
        "</b> · q9 · " +
        save.key +
        " changes from " +
        station(save.before) +
        " to " +
        station(save.after) +
        ". Seen by " +
        last
          .filter((e) => e.operation === "observe")
          .map((e) => e.person)
          .join(", ") +
        ". Sent to " +
        last
          .filter((e) => e.operation === "set station")
          .map((e) => e.destination)
          .join(", ") +
        ". " +
        (last.some((e) => e.operation === "conflict")
          ? "Conflicting preference, later arrival wins."
          : "No handoff conflict.") +
        "</p>"
      );
    })
    .join("");
  return (
    contrast +
    results
      .map(({ config, metrics: m, outputs }, i) => {
        const events = sets[i].events;
        return (
          "<section><h3>" +
          (baseline && !i ? "Baseline" : "Run") +
          " · " +
          config.policy +
          " · " +
          config.place +
          "</h3>" +
          m.owners +
          " owners contacted · busiest " +
          m.busiest.join(", ") +
          " (" +
          m.peak +
          ") · " +
          m.cross +
          " cross-owner messages · " +
          m.conflicts +
          " conflicts · " +
          m.remote +
          " remote paths · " +
          (m.remote * 50 +
            (events.filter((e) => e.operation === "contact").length -
              m.remote) *
              1) +
          " ms illustrative sum, never measured<br>S1–S4 reports · " +
          outputs.join(" / ") +
          table(
            [
              "Request",
              "Origin → Worker → owner",
              "Saved",
              "Observers",
              "Command",
              "Handoff / conflict",
            ],
            events
              .filter((e) => e.operation === "contact")
              .map((e) => {
                const path = events.filter((x) => x.request === e.request),
                  all = (op) => path.filter((x) => x.operation === op);
                return [
                  e.request + " " + all("request")[0].actor,
                  e.origin +
                    " → " +
                    e.worker +
                    " → " +
                    e.location +
                    " · " +
                    e.key,
                  station(all("save")[0].after),
                  all("observe")
                    .map((x) => x.person)
                    .join(", "),
                  all("set station")
                    .map((x) => x.destination)
                    .join(", "),
                  all("handoff")
                    .map((x) => "from " + x.destination)
                    .join(" ") +
                    (all("conflict").length ? " · conflict, later wins" : "") ||
                    "—",
                ];
              }),
          ) +
          "</section>"
        );
      })
      .join("")
  );
}
export function inspect(w, id, request, mode) {
  const s = w.speakers[id],
    clients = w.clients.filter((p) => p.speaker === id);
  const keys = new Set(
    [...clients.map((p) => address(w.config.policy, p)), s.desired.key].filter(
      Boolean,
    ),
  );
  const data = {
    speaker: s,
    clients,
    controllers: [...keys].map((key) => ({
      namespace: "Radio",
      key: key.slice(6),
      storage: key,
      location: w.config.place,
      ...w.owners[key],
    })),
  };
  const events =
    mode === "Request"
      ? w.events.filter((e) => e.request === request)
      : w.events;
  return (
    "<h2>Inspect · " +
    id +
    " " +
    s.room +
    '</h2><label>Follow speaker <select id="entity">' +
    options(Object.keys(w.speakers), id) +
    '</select></label> <label>View <select id="mode">' +
    options(["Request", "All events", "State", "Outstanding"], mode) +
    "</select></label> " +
    (mode === "Request"
      ? '<label>Journey <select id="request">' +
        options([...new Set(w.events.map((e) => e.request))], request) +
        "</select></label>"
      : "") +
    (mode === "State"
      ? json(data)
      : mode === "Outstanding"
        ? json({
            queue: w.queue,
            offline: Object.keys(w.speakers).filter(
              (k) => !w.speakers[k].online,
            ),
            pending: Object.entries(w.speakers)
              .filter(([, s]) => s.desired.revision !== s.reported.revision)
              .map(([id, s]) => ({ id, target: s.desired })),
            mission: w.job,
            tickets: w.tickets,
            restricted: w.clients.filter((p) => !p.connected || !p.write),
          })
        : "<p>Simulation · " +
          w.id +
          " · ordered across the house. Expand a step for inputs and state changes.</p>" +
          events
            .map(
              (e) =>
                "<details><summary>" +
                e.id +
                " · t" +
                e.time +
                " · " +
                e.request +
                " · " +
                e.source +
                " → " +
                e.destination +
                " · <b>" +
                e.operation +
                "</b> " +
                (e.reason ?? "") +
                "</summary>" +
                json(e) +
                "</details>",
            )
            .join("")) +
    "<details><summary>Run record · commands and evidence</summary>" +
    json(w) +
    "</details>"
  );
}
