import { key, day, normal, current, ready, read, update } from "./model.js";

const $ = (s) => document.querySelector(s);
const root = $("#root");
const esc = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const stamp = (at) =>
  new Date(at).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const names = {
  open: "Open",
  wait: "Waiting",
  done: "Decided",
  drop: "Let go",
};
let raw,
  data,
  legacy,
  blocked = false;
try {
  raw = localStorage.getItem(key);
  legacy = localStorage.getItem("tell");
  data = raw === null ? { version: 1, items: [] } : read(raw);
} catch {
  blocked = true;
}
const find = (id) => data.items.find((i) => i.id === id);
const act = (action, label, cls = "") =>
  '<button type="button" class="' +
  cls +
  '" data-action="' +
  action +
  '">' +
  label +
  "</button>";
const link = (url, label, cls = "") =>
  '<a class="' + cls + '" href="#' + url + '">' + label + "</a>";
const heading = (title) => '<h1 tabindex="-1">' + esc(title) + "</h1>";
const drafts = new Map();
let page,
  undo,
  message = "";
const draftKey = "tell-draft:";
function recall(route) {
  try {
    return (
      drafts.get(route) ??
      JSON.parse(sessionStorage.getItem(draftKey + route)) ??
      {}
    );
  } catch {
    return {};
  }
}
function clearDraft(route) {
  drafts.delete(route);
  try {
    sessionStorage.removeItem(draftKey + route);
  } catch {}
}
function warn(text) {
  $("#error").textContent = text;
  $("#error").focus();
}
function save(next, notice, destination = "", canUndo = true) {
  try {
    if (localStorage.getItem(key) !== raw)
      return warn(
        "Tell changed in another tab. Reload before saving. Your draft stays in this tab.",
      );
    const encoded = JSON.stringify(next);
    read(encoded);
    localStorage.setItem(key, encoded);
    raw = encoded;
  } catch {
    return warn(
      "Could not save. Keep this page open and check device storage.",
    );
  }
  undo = canUndo ? data : null;
  blocked = false;
  data = next;
  clearDraft(page);
  message = notice;
  if (page === destination) render();
  else location.hash = destination;
}
function summary(s) {
  const when = s.date ? "Check on " + stamp(s.date + "T12:00") : "";
  return [
    s.text,
    s.condition &&
      (s.kind === "wait" ? "Waiting for " : "Reconsider if ") + s.condition,
    when,
  ]
    .filter(Boolean)
    .map((t) => "<p>" + esc(t) + "</p>")
    .join("");
}
function row(item) {
  const s = current(item);
  return link(
    item.id,
    "<div><strong>" +
      esc(item.title) +
      "</strong>" +
      summary(s) +
      '</div><span aria-hidden="true">›</span>',
    "row",
  );
}
function home() {
  const active = data.items
    .filter((i) => ready(current(i)))
    .sort((a, b) =>
      (current(a).date || "~").localeCompare(current(b).date || "~"),
    );
  const waiting = data.items.filter(
    (i) => current(i).kind === "wait" && !ready(current(i)),
  );
  const title = recall("").title || "";
  return (
    heading("What do you need to decide?") +
    '<form id="new"><div class="capture"><input name="title" aria-label="Decision" placeholder="Should I…" maxlength="240" required value="' +
    esc(title) +
    '"><button>Add</button></div><div id="matches"></div></form>' +
    (active.length
      ? "<section><h2>Open decisions</h2>" +
        active.map(row).join("") +
        "</section>"
      : '<section class="quiet"><div class="discs" aria-hidden="true"></div><h2>' +
        (waiting.length ? "Nothing to decide here" : "Nothing open") +
        "</h2><p>" +
        (waiting.length
          ? "You can leave these until something changes."
          : "Add a decision to make a call, wait for something specific or let it go.") +
        "</p></section>") +
    (waiting.length
      ? "<details><summary>Waiting</summary>" +
        waiting.map(row).join("") +
        "</details>"
      : "")
  );
}
function matches(q, all = false) {
  const term = normal(q);
  const items = data.items.filter(
    (i) =>
      (all || term.length >= 3) &&
      (normal(i.title).includes(term) ||
        (all &&
          i.steps.some((s) =>
            normal(s.text + " " + s.condition).includes(term),
          ))),
  );
  return (
    (all ? items : items.slice(0, 3))
      .map((i) => "<small>" + names[current(i).kind] + "</small>" + row(i))
      .join("") || (all ? "<p>No decisions found.</p>" : "")
  );
}
function detail(i) {
  const s = current(i);
  const prior = i.steps
    .slice(0, -1)
    .reverse()
    .filter((x) => x.kind !== "open");
  const last = prior.find((x) => x.kind !== "open");
  const open = ready(s);
  const more = prior.length
    ? "<details><summary>Earlier decisions</summary>" +
      prior
        .map(
          (x) =>
            "<small>" +
            names[x.kind] +
            " · " +
            stamp(x.at) +
            "</small>" +
            summary(x),
        )
        .join("") +
      "</details>"
    : "";
  return (
    "<small>" +
    names[s.kind] +
    " · " +
    stamp(s.at) +
    "</small>" +
    heading(i.title) +
    summary(s) +
    (s.kind === "open" && last
      ? "<aside>Last time" + summary(last) + "</aside>"
      : "") +
    (open
      ? "<section><h2>What can you do now?</h2>" +
        link(i.id + "/done", "Make a decision", "primary") +
        link(i.id + "/wait", "Wait for something", "secondary") +
        act("drop", "Let it go", "plain") +
        "<details><summary>Still unsure?</summary><p>What one fact would change your choice? If you can find out, wait for that. If the cost of being wrong is small, could you try a smaller step?</p></details></section>"
      : "<section><h2>Has anything changed?</h2>" +
        link("", "Leave it as it is", "primary") +
        act(
          "open",
          s.kind === "wait" ? "Decide now" : "Reopen decision",
          "secondary",
        ) +
        (s.kind === "wait"
          ? link(i.id + "/wait", "Change what I’m waiting for")
          : "") +
        "</section>") +
    more +
    "<details><summary>Manage</summary>" +
    link(i.id + "/edit", "Edit question") +
    act("delete", "Delete decision", "danger") +
    "</details>"
  );
}
function tomorrow() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return day(date);
}
function editor(i, mode) {
  const s = current(i),
    d = recall(page);
  const field = (name, label, example, value = "") =>
    "<label>" +
    label +
    '<textarea name="' +
    name +
    '" rows="2" maxlength="600" placeholder="' +
    example +
    '">' +
    esc(d[name] ?? value) +
    "</textarea></label>";
  const wait = mode === "wait",
    edit = mode === "edit";
  return (
    "<small>" +
    esc(i.title) +
    "</small>" +
    heading(
      edit
        ? "Edit question"
        : wait
          ? "What are you waiting for?"
          : "What have you decided?",
    ) +
    "<form>" +
    (edit
      ? field("title", "Question", "", i.title)
      : wait
        ? field(
            "condition",
            "What needs to change?",
            "e.g. The agent confirms the exit terms",
            s.condition,
          ) +
          '<label>Or check on a date<input type="date" name="date" min="' +
          tomorrow() +
          '" value="' +
          esc(d.date ?? (s.date >= tomorrow() ? s.date : "")) +
          '"></label><p>It returns here when you open Tell. No alerts.</p>'
        : field("text", "My decision", "e.g. Keep my current headphones") +
          field(
            "condition",
            "Reconsider only if (optional)",
            "e.g. Replacement pads are unavailable",
          )) +
    '<button class="primary">' +
    (edit ? "Save changes" : wait ? "Set aside" : "Save decision") +
    "</button>" +
    act("cancel", "Cancel", "plain") +
    "</form>"
  );
}
function settings() {
  return (
    heading("Your data") +
    "<p>Tell 8 stores decisions in this browser. Save a backup before clearing site data.</p>" +
    (raw !== null && raw !== undefined
      ? act("backup", "Download decisions", "secondary")
      : "") +
    (legacy != null
      ? act("legacy", "Download earlier Tell data", "secondary")
      : "") +
    '<label>Restore a Tell 8 backup<input type="file" accept=".json" id="restore"></label><div id="confirm"></div>'
  );
}
let renderDay;
function render() {
  renderDay = day();
  page = location.hash.slice(1);
  const [id, mode] = page.split("/");
  const i = !blocked && find(id);
  const body = blocked
    ? heading("Your data could not be opened") +
      "<p>Nothing was replaced. Check storage access or restore a backup.</p>" +
      settings()
    : !page
      ? home()
      : page === "data"
        ? settings()
        : page === "all"
          ? heading("All decisions") +
            '<input aria-label="Search" placeholder="Search decisions" id="search"><section id="matches">' +
            matches("", true) +
            "</section>"
          : !i
            ? heading("Decision unavailable")
            : mode === "edit" ||
                (mode === "wait" && current(i).kind === "wait") ||
                (ready(current(i)) && ["done", "wait"].includes(mode))
              ? editor(i, mode)
              : detail(i);
  root.innerHTML =
    "<header>" +
    link("", '<img src="./icon.svg" alt="">Tell', "brand") +
    "<nav>" +
    link("all", "All decisions") +
    link("data", "Data") +
    "</nav></header><main>" +
    (page
      ? link(i && mode ? id : "", "‹ " + (i && mode ? "Back" : "Home"), "back")
      : "") +
    '<div tabindex="-1" role="alert" id="error"></div>' +
    (message
      ? '<div class="notice" role="status">' +
        esc(message) +
        (undo ? act("undo", "Undo") : "") +
        "</div>"
      : "") +
    body +
    "</main>";
  message = "";
  if (!blocked && !page)
    $("#matches").innerHTML = matches($("#new input").value);
  $("h1").focus();
  window.scrollTo(0, 0);
}
root.oninput = (e) => {
  if (e.target.id === "search")
    $("#matches").innerHTML = matches(e.target.value, true);
  const form = e.target.form;
  if (!form) return;
  const fields = Object.fromEntries(new FormData(form));
  drafts.set(page, fields);
  try {
    sessionStorage.setItem(draftKey + page, JSON.stringify(fields));
  } catch {}
  if (form.id === "new") $("#matches").innerHTML = matches(fields.title);
};
root.onsubmit = (e) => {
  e.preventDefault();
  const fields = Object.fromEntries(new FormData(e.target));
  const [id, mode] = page.split("/");
  const title = fields.title?.trim();
  if (title !== undefined) {
    if (!title || !normal(title)) return warn("Enter a decision first.");
    const same = data.items.find(
      (i) => i.id !== id && normal(i.title) === normal(title),
    );
    if (same) {
      if (id) return warn("There is already a decision with this question.");
      clearDraft("");
      location.hash = same.id;
      return;
    }
    if (id)
      return save(
        {
          ...data,
          items: data.items.map((i) => (i.id === id ? { ...i, title } : i)),
        },
        "Question updated",
        id,
      );
    const item = { id: crypto.randomUUID(), title, steps: [] };
    return save(update(data, item, "open"), "", item.id, false);
  }
  if (mode === "done" && !fields.text.trim())
    return warn("Write your decision first.");
  if (mode === "wait" && !fields.condition.trim() && !fields.date)
    return warn("Add a date or what you’re waiting for.");
  save(
    update(data, find(id), mode, fields),
    mode === "done" ? "Decision saved" : "Set aside",
  );
};
let restore;
root.onchange = async (e) => {
  if (e.target.id !== "restore" || !e.target.files.length) return;
  const box = $("#confirm");
  box.replaceChildren();
  try {
    const next = read(await e.target.files[0].text());
    if (!box.isConnected) return;
    restore = next;
    box.innerHTML =
      "<p>Replace current decisions with the " +
      next.items.length +
      " in this file?</p>" +
      act("restore", "Replace decisions", "secondary");
  } catch {
    warn("Cannot restore this file. Your decisions are unchanged.");
  }
};
root.onclick = (e) => {
  const button = e.target.closest("[data-action]");
  if (!button) return;
  const a = button.dataset.action;
  if (a === "legacy" || a === "backup") {
    const anchor = document.createElement("a");
    anchor.href = URL.createObjectURL(
      new Blob([a === "legacy" ? legacy : raw], { type: "application/json" }),
    );
    anchor.download = "tell-" + a + "-" + day() + ".json";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(anchor.href), 10000);
    return;
  }
  if (a === "restore") {
    return save(restore, "Backup restored", "", false);
  }
  if (a === "undo" && undo) return save(undo, "Undone", "", false);
  const i = find(page.split("/")[0]);
  if (!i) return;
  if (a === "cancel") {
    clearDraft(page);
    location.hash = i.id;
  }
  if (a === "delete") {
    button.dataset.action = "confirm";
    button.textContent = "Delete this decision and its history?";
  }
  if (a === "confirm")
    save(
      { ...data, items: data.items.filter((x) => x !== i) },
      "Decision deleted",
    );
  if (a === "open" || a === "drop")
    save(
      update(data, i, a),
      a === "open" ? "Decision reopened" : "Let go",
      a === "open" ? i.id : "",
    );
};
window.onhashchange = render;
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && !page && !blocked && day() !== renderDay) render();
});
render();
