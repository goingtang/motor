import { Link, createFileRoute } from "@tanstack/react-router";

import { SiteShell } from "@/components/site-layout";
import { ARTICLES } from "@/content/articles";
import { formatTwDate } from "@/content/site";

export const Route = createFileRoute("/articles/")({
  head: () => ({
    meta: [
      { title: "專欄｜機車保養提醒" },
      {
        name: "description",
        content: "機車保養知識與工具使用說明，幫你看懂保養週期、少走冤枉路。",
      },
      { property: "og:title", content: "專欄｜機車保養提醒" },
      { property: "og:description", content: "機車保養知識與工具使用說明。" },
    ],
  }),
  component: ArticlesIndex,
});

function ArticlesIndex() {
  const articles = [...ARTICLES].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <SiteShell>
      <main className="mx-auto max-w-2xl px-4 pt-8">
        <h1 className="text-3xl font-black">專欄</h1>
        <p className="mt-2 text-muted-foreground">機車保養知識與工具使用說明。</p>
        <ul className="mt-6 space-y-3">
          {articles.map((a) => (
            <li key={a.slug}>
              <Link
                to="/articles/$slug"
                params={{ slug: a.slug }}
                className="block rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/60"
              >
                <p className="text-xs text-muted-foreground">
                  <span className="text-primary">{a.category}</span>・
                  <time dateTime={a.date}>{formatTwDate(a.date)}</time>
                </p>
                <h2 className="mt-1 text-lg leading-snug font-bold">{a.title}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{a.description}</p>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </SiteShell>
  );
}
