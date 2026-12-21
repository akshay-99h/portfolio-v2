export type Entry = { id: string; label: string; address: string };
export type Profile = {
  name: string;
  bio: string;
  dark: boolean;
  links: Entry[];
};
export const limit = 10;
export const sample: Profile = {
  name: "Mira Rao",
  bio: "Illustrator in Bengaluru. Sketchbooks, small editions and field notes.",
  dark: false,
  links: [
    { id: "work", label: "Portfolio", address: "https://example.org/work" },
    {
      id: "news",
      label: "Newsletter",
      address: "https://example.org/newsletter",
    },
    { id: "contact", label: "Contact", address: "mailto:mira@example.org" },
  ],
};

export function validAddress(value: string) {
  const raw = value.trim();
  if (raw.length > 300 || /\s/.test(raw)) return false;
  if (/^mailto:[^@/?#]+@[^@/?#]+\.[^@/?#]+$/i.test(raw)) return true;
  if (!/^https?:\/\//i.test(raw)) return false;
  try {
    const url = new URL(raw);
    return !!url.hostname && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function restoreProfile(text: string | null): Profile | null {
  if (!text || text.length > 30000) return null;
  try {
    const profile = JSON.parse(text);
    if (
      !profile ||
      typeof profile.name !== "string" ||
      profile.name.length > 56 ||
      typeof profile.bio !== "string" ||
      profile.bio.length > 160 ||
      typeof profile.dark !== "boolean" ||
      !Array.isArray(profile.links) ||
      profile.links.length > limit
    )
      return null;
    const seen = new Set<string>();
    for (const item of profile.links) {
      if (
        !item ||
        typeof item.id !== "string" ||
        !item.id ||
        item.id.length > 50 ||
        seen.has(item.id) ||
        typeof item.label !== "string" ||
        !item.label.trim() ||
        item.label.length > 56 ||
        typeof item.address !== "string" ||
        !validAddress(item.address)
      )
        return null;
      seen.add(item.id);
    }
    return profile;
  } catch {
    return null;
  }
}

export function reorder(links: Entry[], index: number, offset: 1 | -1) {
  const to = index + offset;
  if (!links[index] || !links[to]) return links;
  const next = links.slice();
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}
