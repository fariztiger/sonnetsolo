import { useEffect, useState, type AnchorHTMLAttributes } from "react";

export type Route =
  | { name: "dashboard" }
  | { name: "projects" }
  | { name: "project"; id: string }
  | { name: "inbox" }
  | { name: "time" }
  | { name: "checklists" }
  | { name: "settings" };

export function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, "").split("?")[0].replace(/\/+$/, "") || "/";
  const parts = path.split("/").filter(Boolean);
  switch (parts[0]) {
    case "projects":
      return parts[1] ? { name: "project", id: decodeURIComponent(parts[1]) } : { name: "projects" };
    case "inbox":
      return { name: "inbox" };
    case "time":
      return { name: "time" };
    case "checklists":
      return { name: "checklists" };
    case "settings":
      return { name: "settings" };
    default:
      return { name: "dashboard" };
  }
}

export function useRoute(): Route {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const on = () => setHash(window.location.hash);
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return parseHash(hash);
}

export function navigate(path: string) {
  window.location.hash = path;
}

export function Link({ to, ...props }: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a href={`#${to}`} {...props} />;
}
