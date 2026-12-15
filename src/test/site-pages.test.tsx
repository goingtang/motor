import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { ARTICLES, getArticle, parseBody } from "@/content/articles";
import { FOOTER_LINKS } from "@/content/site";
import { routeTree } from "@/routeTree.gen";

describe("頁尾頁面", () => {
  const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

  it.each(FOOTER_LINKS.map((l) => [l.label, l.to]))("%s（%s）有對應路由", (_label, to) => {
    expect(router.matchRoutes(to).at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("每篇專欄文章都有對應路由", () => {
    for (const a of ARTICLES) {
      expect(router.matchRoutes(`/articles/${a.slug}`).at(-1)?.routeId).toBe("/articles/$slug");
    }
  });
});

describe("專欄文章", () => {
  it("slug 不重複", () => {
    const slugs = ARTICLES.map((a) => a.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("找不到的 slug 回傳 undefined", () => {
    expect(getArticle("no-such-article")).toBeUndefined();
  });

  it("解析小標、清單、分隔線與註記段落", () => {
    const blocks = parseBody("開頭\n\n## 小標\n\n1. 一\n2. 二\n\n- 甲\n- 乙\n\n---\n\n聲明");
    expect(blocks).toEqual([
      { type: "p", text: "開頭", note: false },
      { type: "h2", text: "小標" },
      { type: "ol", items: ["一", "二"] },
      { type: "ul", items: ["甲", "乙"] },
      { type: "hr" },
      { type: "p", text: "聲明", note: true },
    ]);
  });
});
