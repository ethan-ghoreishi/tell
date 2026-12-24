export const key = "tell-decisions-v1";
export const day = (d = new Date()) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export const normal = (text) =>
  text
    .toLowerCase()
    .replace(/[?!.]+$/, "")
    .trim()
    .replace(/\s+/g, " ");
export const current = (item) => item.steps.at(-1);
export const ready = (step, today = day()) =>
  step.kind === "open" ||
  (step.kind === "wait" && step.date && step.date <= today);

export function read(raw) {
  const data = JSON.parse(raw);
  const ids = new Set();
  const valid =
    data?.version === 1 &&
    Array.isArray(data.items) &&
    data.items.every((item) => {
      if (
        !item ||
        !/^[a-f0-9-]{36}$/i.test(String(item.id)) ||
        typeof item.id !== "string" ||
        ids.has(item.id)
      )
        return false;
      ids.add(item.id);
      return (
        typeof item.title === "string" &&
        item.title.trim() &&
        Array.isArray(item.steps) &&
        item.steps.length &&
        item.steps.every(
          (s) =>
            s &&
            ["open", "wait", "done", "drop"].includes(s.kind) &&
            Number.isSafeInteger(s.at) &&
            Math.abs(s.at) < 8.64e15 &&
            typeof s.text === "string" &&
            typeof s.condition === "string" &&
            typeof s.date === "string" &&
            (!s.date ||
              (/^\d{4}-\d\d-\d\d$/.test(s.date) &&
                day(new Date(s.date + "T12:00")) === s.date)) &&
            (s.kind !== "wait" || s.condition.trim() || s.date) &&
            (s.kind !== "done" || s.text.trim()),
        )
      );
    });
  if (!valid) throw Error("This is not a Tell 8 backup.");
  return data;
}

export function update(
  data,
  item,
  kind,
  { text = "", condition = "", date = "" } = {},
) {
  const step = {
    kind,
    text: text.trim(),
    condition: condition.trim(),
    date,
    at: Date.now(),
  };
  const next = { ...item, steps: [...item.steps, step] };
  return {
    ...data,
    items: [next, ...data.items.filter((x) => x.id !== item.id)],
  };
}
