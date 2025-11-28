export function parseHotkey(hotkey: string) {
  const parts = hotkey.toLowerCase().split("+").map((p) => p.trim()).filter(Boolean);
  const key = parts.pop();
  const modifiers = new Set(parts);
  return {
    key,
    alt: modifiers.has("alt"),
    ctrl: modifiers.has("ctrl") || modifiers.has("control"),
    shift: modifiers.has("shift"),
    meta: modifiers.has("cmd") || modifiers.has("meta"),
  };
}

export function matchHotkey(ev: KeyboardEvent, hotkey: string) {
  const parsed = parseHotkey(hotkey);
  if (!parsed.key) return false;
  const keyMatch = ev.key.toLowerCase() === parsed.key;
  return (
    keyMatch &&
    ev.altKey === parsed.alt &&
    ev.ctrlKey === parsed.ctrl &&
    ev.shiftKey === parsed.shift &&
    ev.metaKey === parsed.meta
  );
}
