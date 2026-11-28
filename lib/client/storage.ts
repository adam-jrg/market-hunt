"use client";

function get(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function set(key: string, value: string | null) {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* private mode etc. */
  }
}

export const hostToken = {
  get: (code: string) => get(`mh:host:${code}`),
  set: (code: string, t: string) => set(`mh:host:${code}`, t),
};

export const playerToken = {
  get: (code: string) => get(`mh:player:${code}`),
  set: (code: string, t: string | null) => set(`mh:player:${code}`, t),
};

export interface Profile {
  name: string;
  avatar: string;
  color: string;
}
export const profile = {
  get: (): Partial<Profile> => {
    try {
      return JSON.parse(get("mh:profile") ?? "{}");
    } catch {
      return {};
    }
  },
  set: (p: Profile) => set("mh:profile", JSON.stringify(p)),
};

export const muted = {
  get: () => get("mh:muted") === "1",
  set: (m: boolean) => set("mh:muted", m ? "1" : "0"),
};
