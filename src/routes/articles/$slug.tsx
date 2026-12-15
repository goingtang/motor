import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { SiteShell } from "@/components/site-layout";
import { getArticle, parseBody, type Block } from "@/content/articles";
import { formatTwDate } from "@/content/site";

export const Route = createFileRoute("/articles/$slug")({
  loader: ({ params }) => {
    const article = getArticle(params.slug);
    if (!article) throw notFound();
    return article;
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.title}｜機車保養提醒` },
          { name: "description", content: loaderData.description },
          { property: "og:title", content: loaderData.title },
          { property: "og:description", content: loaderData.description },
          { property: "og:type", content: "article" },
        ]
      : [],
  }),
  component: ArticlePage,
});

function ArticlePage() {
  const article = Route.useLoaderData();
  const blocks = parseBody(article.body);

  return (
    <SiteShell>
      <main className="mx-auto max-w-2xl px-4 pt-6">
        <Link
          to="/articles"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="size-4" aria-hidden />
          專欄
        </Link>
        <article className="mt-4">
          <p className="text-xs text-muted-foreground">
            <span className="text-primary">{article.category}</span>・
            <time dateTime={article.date}>{formatTwDate(article.date)}</time>
          </p>
          <h1 className="mt-2 text-2xl leading-snug font-black sm:text-3xl">{article.title}</h1>
          <div className="doc mt-6">
            {blocks.map((b, i) => (
              <BlockView key={i} block={b} />
            ))}
          </div>
        </article>
        <Link
          to="/"
          className="mt-10 flex h-14 w-full items-center justify-center rounded-xl bg-primary text-lg font-bold text-primary-foreground"
        >
          馬上試算我的機車
        </Link>
      </main>
    </SiteShell>
  );
}

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case "h2":
      return <h2>{block.text}</h2>;
    case "hr":
      return <hr className="my-8 border-border" />;
    case "ol":
      return (
        <ol>
          {block.items.map((t, i) => (
            <li key={i}>{t}</li>
          ))}
        </ol>
      );
    case "ul":
      return (
        <ul>
          {block.items.map((t, i) => (
            <li key={i}>{t}</li>
          ))}
        </ul>
      );
    case "p":
      return block.note ? (
        <p className="text-sm text-muted-foreground">{block.text}</p>
      ) : (
        <p>{block.text}</p>
      );
  }
}
