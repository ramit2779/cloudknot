import Link from "next/link";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

export function Header({ className }: { className?: string }) {
  return (
    <header
      className={cn(
        "flex h-16 items-center justify-between border-b border-border bg-background px-6 shadow-soft",
        className
      )}
    >
      <Link
        href="/"
        className="text-lg font-semibold text-foreground tracking-tight"
      >
        {siteConfig.name}
      </Link>
      <nav className="flex items-center gap-8">
        <Link
          href={siteConfig.links.dashboard}
          className="text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          Dashboard
        </Link>
        <Link
          href={siteConfig.links.login}
          className="text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          Sign in
        </Link>
      </nav>
    </header>
  );
}
