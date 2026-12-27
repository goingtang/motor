import { Link } from "@tanstack/react-router";
import { Wrench } from "lucide-react";
import type { ReactNode } from "react";

import { InstallButton } from "@/components/install-button";
import { FOOTER_LINKS, SITE_NAME, formatTwDate } from "@/content/site";

export function SiteHeader() {
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-3">
        <Link to="/" className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Wrench className="size-5" aria-hidden />
          </span>
          <span className="text-lg font-bold tracking-wide">{SITE_NAME}</span>
        </Link>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-border">
      <div className="mx-auto max-w-2xl px-4 py-8 text-sm">
        <InstallButton />
        <nav aria-label="網站資訊" className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
          {FOOTER_LINKS.map((l) => (
            <Link key={l.to} to={l.to} className="text-muted-foreground hover:text-primary">
              {l.label}
            </Link>
          ))}
        </nav>
        <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
          試算使用通用參考間隔，實際保養週期依車款、騎乘習慣與原廠車主手冊而定，結果僅供參考。
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          © 2026 {SITE_NAME}・未經授權禁止轉載、複製或改作
        </p>
      </div>
    </footer>
  );
}

export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <div className="flex-1">{children}</div>
      <SiteFooter />
    </div>
  );
}

/** 說明類頁面（使用手冊、條款、聲明）共用版型 */
export function DocPage({
  title,
  updated,
  intro,
  children,
}: {
  title: string;
  updated?: string;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <SiteShell>
      <main className="mx-auto max-w-2xl px-4 pt-8">
        <h1 className="text-3xl font-black">{title}</h1>
        {updated && (
          <p className="mt-2 text-sm text-muted-foreground">最後更新：{formatTwDate(updated)}</p>
        )}
        {intro && <div className="mt-4 text-muted-foreground">{intro}</div>}
        <div className="doc mt-6">{children}</div>
      </main>
    </SiteShell>
  );
}
