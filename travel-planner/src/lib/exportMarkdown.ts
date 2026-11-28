import TurndownService from "turndown";
import type { LinkType, Trip, TripPage } from "../types/Trip";

const turndown = new TurndownService({
  headingStyle: "atx",
  bulletListMarker: "-",
  codeBlockStyle: "fenced",
  emDelimiter: "*",
});

// Tiptap の取り消し線（<s>）と下線（<u>）も書き出す
turndown.addRule("strikethrough", {
  filter: ["s", "del"],
  replacement: (content) => `~~${content}~~`,
});
turndown.addRule("underline", {
  filter: ["u"],
  replacement: (content) => content,
});

// Tiptap は箇条書きの項目を <p> で包むので、空行の入らない詰まったリストにする
turndown.addRule("paragraphInListItem", {
  filter: (node) =>
    node.nodeName === "P" &&
    node.parentNode?.nodeName === "LI",
  replacement: (content, node) =>
    content + (node.nextSibling ? "\n" : ""),
});
turndown.addRule("listItem", {
  filter: "li",
  replacement: (content, node, options) => {
    const parent = node.parentNode as HTMLElement;
    let prefix = `${options.bulletListMarker} `;

    if (parent.nodeName === "OL") {
      const start = Number(parent.getAttribute("start") ?? 1);
      const index = Array.prototype.indexOf.call(
        parent.children,
        node
      );
      prefix = `${start + index}. `;
    }

    const body = content
      .replace(/^\n+/, "")
      .replace(/\n+$/, "")
      .replace(/\n/g, `\n${" ".repeat(prefix.length)}`);

    return prefix + body + (node.nextSibling ? "\n" : "");
  },
});

const LINK_LABEL: Record<LinkType, string> = {
  place: "📍 場所",
  route: "🚗 経路",
  website: "🌐 HP",
};

/** メモの HTML を Markdown に。空のメモは空文字 */
const memoToMarkdown = (memo: string) => {
  if (memo.replace(/<[^>]*>/g, "").trim() === "") return "";

  // メモ内の見出し（#）がページ見出し（##）より上にならないよう2段下げる
  return turndown
    .turndown(memo)
    .replace(/^(#{1,4}) /gm, "$1## ");
};

/** Markdown のリンク文字列の中で問題になる記号を逃がす */
const escapeText = (text: string) =>
  text.replace(/([\\[\]*_`])/g, "\\$1");

const linksToMarkdown = (page: TripPage) => {
  const links = page.links ?? [];
  if (links.length === 0) return "";

  // 画面と同じく、名称ごとにまとめて最初に出てくる順に並べる
  const groups: { name: string; lines: string[] }[] = [];
  for (const link of links) {
    let group = groups.find((g) => g.name === link.name);
    if (!group) {
      group = { name: link.name, lines: [] };
      groups.push(group);
    }
    group.lines.push(
      `  - [${LINK_LABEL[link.type]}](<${link.url}>)`
    );
  }

  return [
    "### リンク",
    "",
    ...groups.flatMap((g) => [
      `- **${escapeText(g.name)}**`,
      ...g.lines,
    ]),
  ].join("\n");
};

const pageToMarkdown = (page: TripPage) => {
  const memo = memoToMarkdown(page.memo);
  const links = linksToMarkdown(page);

  return [
    `## ${page.title}`,
    memo || "（メモなし）",
    links,
  ]
    .filter(Boolean)
    .join("\n\n");
};

const tripHeader = (trip: Trip) =>
  [
    `# ${trip.title}`,
    trip.startDate || trip.endDate
      ? `期間：${trip.startDate} ～ ${trip.endDate}`
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");

/** 旅行全体、または pageId で指定した1ページを Markdown にする */
export const tripToMarkdown = (
  trip: Trip,
  pageId?: string
) => {
  const pages = pageId
    ? trip.pages.filter((page) => page.id === pageId)
    : trip.pages;

  return (
    [tripHeader(trip), ...pages.map(pageToMarkdown)].join(
      "\n\n"
    ) + "\n"
  );
};

/** ファイル名に使えない文字を置き換える */
const safeFileName = (name: string) =>
  name.replace(/[\\/:*?"<>|]/g, "_").trim() || "travel-memo";

export const downloadTripMarkdown = (
  trip: Trip,
  page?: TripPage
) => {
  const markdown = tripToMarkdown(trip, page?.id);
  const fileName = safeFileName(
    page ? `${trip.title}_${page.title}` : trip.title
  );

  const blob = new Blob([markdown], {
    type: "text/markdown;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = `${fileName}.md`;
  document.body.appendChild(a);
  a.click();
  a.remove();

  // ダウンロード開始前に URL を消さないよう少し待つ
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
