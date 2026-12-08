import type { ReactNode } from "react";
import Link from "./LocalizedLink";

const linkClass = "text-primary underline underline-offset-4 hover:text-primary/80";

/** Renders the owner copy's **bold** lead-ins and [label](target) links; internal targets stay in the visitor's language. */
export function RichText({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  const pattern = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)]+)\)/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > last) parts.push(text.slice(last, index));
    if (match[1]) parts.push(<strong key={index} className="text-foreground font-semibold"><RichText text={match[1]} /></strong>);
    else if (match[3].startsWith("/")) parts.push(<Link key={index} to={match[3]} className={linkClass}>{match[2]}</Link>);
    else parts.push(<a key={index} href={match[3]} dir="ltr" className={linkClass} {...(match[3].startsWith("https:") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{match[2]}</a>);
    last = index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}
