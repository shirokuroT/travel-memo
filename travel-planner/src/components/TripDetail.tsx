import { useRef, useState } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import type { SpotLink, Trip } from "../types/Trip";
import type { SaveStatus } from "../hooks/useTrips";
import { TiptapEditor } from "./TiptapEditor";
import { SortableSpot } from "./SortableSpot";
import { downloadTripMarkdown } from "../lib/exportMarkdown";

type Props = {
  trip: Trip;
  onUpdate: (trip: Trip) => void;
  saveStatus: SaveStatus;
  onSaveNow: () => Promise<void>;
};

const SAVE_STATUS_LABEL: Record<
  SaveStatus,
  { text: string; color: string }
> = {
  saved: { text: "保存済み ✅", color: "#16a34a" },
  pending: { text: "編集中...", color: "#d97706" },
  saving: { text: "保存中...", color: "#2563eb" },
  error: {
    text: "保存に失敗しました。「保存」を押して再試行してください",
    color: "#dc2626",
  },
};

export const TripDetail = ({
  trip,
  onUpdate,
  saveStatus,
  onSaveNow,
}: Props) => {
  const [selectedPageId, setSelectedPageId] =
    useState(trip.pages[0]?.id ?? "");

  const [isLinkFormOpen, setIsLinkFormOpen] =
  useState(false);

  const linkFormRef = useRef<HTMLDivElement>(null);

const [linkName, setLinkName] =
  useState("");

const [linkUrl, setLinkUrl] =
  useState("");

const [linkType, setLinkType] =
  useState<"place" | "route" | "website">(
    "place"
  );

const [openedSpot, setOpenedSpot] =
  useState<string | null>(null);

  const [editingLinkId, setEditingLinkId] =
  useState<string | null>(null);

  const currentPage =
    trip.pages.find(
      (page) => page.id === selectedPageId
    ) ?? trip.pages[0];


const links = currentPage.links ?? [];

// 名称ごとにまとめる。並び順は links 配列で最初に出てくる順
const spotGroups: { name: string; links: SpotLink[] }[] = [];
for (const link of links) {
  const group = spotGroups.find(
    (g) => g.name === link.name
  );
  if (group) {
    group.links.push(link);
  } else {
    spotGroups.push({ name: link.name, links: [link] });
  }
}

const sensors = useSensors(
  // 5px 以上動かしたらドラッグ開始（タップやクリックと区別する）
  useSensor(PointerSensor, {
    activationConstraint: { distance: 5 },
  }),
  useSensor(KeyboardSensor, {
    coordinateGetter: sortableKeyboardCoordinates,
  })
);

const handleSpotDragEnd = ({ active, over }: DragEndEvent) => {
  if (!over || active.id === over.id) return;

  const oldIndex = spotGroups.findIndex(
    (g) => g.name === active.id
  );
  const newIndex = spotGroups.findIndex(
    (g) => g.name === over.id
  );
  if (oldIndex < 0 || newIndex < 0) return;

  const reorderedLinks = arrayMove(
    spotGroups,
    oldIndex,
    newIndex
  ).flatMap((g) => g.links);

  onUpdate({
    ...trip,
    pages: trip.pages.map((page) =>
      page.id === currentPage.id
        ? { ...page, links: reorderedLinks }
        : page
    ),
  });
};

const deleteLink = (linkId: string) => {
  const updatedTrip: Trip = {
    ...trip,
    pages: trip.pages.map((page) =>
      page.id === currentPage.id
        ? {
            ...page,
            links: page.links.filter(
              (link) => link.id !== linkId
            ),
          }
        : page
    ),
  };

  onUpdate(updatedTrip);
};

const startEditLink = (
  link: {
    id: string;
    name: string;
    type: "place" | "route" | "website";
    url: string;
  }
) => {
  setEditingLinkId(link.id);

  setLinkName(link.name);

  setLinkType(link.type);

  setLinkUrl(link.url);

  // 閉じていてもフォームを開き、見える位置までスクロールする
  setIsLinkFormOpen(true);
  linkFormRef.current?.scrollIntoView({
    behavior: "smooth",
    block: "center",
  });
};

const cancelEditLink = () => {
  setEditingLinkId(null);
  setLinkName("");
  setLinkUrl("");
  setLinkType("place");
};

const selectPage = (pageId: string) => {
  // 別ページのリンクを編集中のまま切り替えないよう、編集は取り消す
  if (editingLinkId) cancelEditLink();
  setSelectedPageId(pageId);
};

const addLink = () => {
  if (!linkName || !linkUrl) {
    return;
  }

  const newLink = {
  id: editingLinkId ?? crypto.randomUUID(),
  name: linkName,
  type: linkType,
  url: linkUrl,
};


  const updatedTrip: Trip = {
    ...trip,
    pages: trip.pages.map((page) =>
      page.id === currentPage.id
        ? {
            ...page,
            links: editingLinkId
  ? page.links.map((link) =>
      link.id === editingLinkId
        ? newLink
        : link
    )
  : [
      ...(page.links ?? []),
      newLink,
    ],
          }
        : page
    ),
  };

  onUpdate(updatedTrip);

  cancelEditLink();
};

  const updateMemo = (
    pageId: string,
    memo: string
  ) => {
    const updatedTrip: Trip = {
      ...trip,
      pages: trip.pages.map((page) =>
        page.id === pageId
          ? { ...page, memo }
          : page
      ),
    };

    onUpdate(updatedTrip);
  };

  const statusLabel = SAVE_STATUS_LABEL[saveStatus];


  return (
    <div>
      <h2>{trip.title}</h2>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "8px",
          marginBottom: "16px",
        }}
      >
        <button
          onClick={() => downloadTripMarkdown(trip)}
        >
          📄 旅行全体をダウンロード
        </button>
        <button
          onClick={() =>
            downloadTripMarkdown(trip, currentPage)
          }
        >
          📄 「{currentPage.title}」だけダウンロード
        </button>
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "8px",
          marginBottom: "16px",
        }}
      >
        {trip.pages.map((page) => (
          <button
            key={page.id}
            onClick={() =>
            selectPage(page.id)
        }
        style={{
            backgroundColor:
            currentPage.id === page.id
                ? "#2563eb"
                : "#ffffff",

        color:
            currentPage.id === page.id
                ? "white"
                : "black",

        border: "1px solid #ccc",
        borderRadius: "6px",
        padding: "8px 12px",
        cursor: "pointer",
    }}
>
  {page.title}
</button>
        ))}
      </div>

      <TiptapEditor
  content={currentPage?.memo ?? ""}
  onChange={(content) =>
    updateMemo(
      currentPage.id,
      content
    )
  }
/>

  <div
  ref={linkFormRef}
  style={{
    marginTop: "24px",
    border: "1px solid #ccc",
    borderRadius: "8px",
  }}
>
  <h3
    onClick={() =>
      setIsLinkFormOpen(
        !isLinkFormOpen
      )
    }
    style={{
      cursor: "pointer",
      padding: "16px",
      margin: 0,
    }}
  >
    {isLinkFormOpen
      ? "▼ "
      : "▶ "}
    {editingLinkId ? "リンクを編集" : "リンク追加"}
  </h3>
{isLinkFormOpen && (
  <>
  <input
    type="text"
    placeholder="名称"
    value={linkName}
    onChange={(e) =>
      setLinkName(e.target.value)
    }
  />

  <br />
  <br />

  <select
    value={linkType}
    onChange={(e) =>
      setLinkType(
        e.target.value as
          | "place"
          | "route"
          | "website"
      )
    }
  >
    <option value="place">
      場所
    </option>

    <option value="route">
      経路
    </option>

    <option value="website">
      HP等
    </option>
  </select>

  <br />
  <br />

  <input
    type="text"
    placeholder="URL"
    value={linkUrl}
    onChange={(e) =>
      setLinkUrl(e.target.value)
    }
  />

  <br />
  <br />

  <button onClick={addLink}>
  {editingLinkId ? "更新" : "追加"}
</button>

  {editingLinkId && (
    <button
      onClick={cancelEditLink}
      style={{ marginLeft: "8px" }}
    >
      キャンセル
    </button>
  )}
</>
)}
</div>

<div
  style={{
    marginTop: "20px",
  }}
>
  <h3>保存済みリンク</h3>

  {spotGroups.length > 1 && (
    <p style={{ color: "#666", fontSize: "14px", marginTop: 0 }}>
      左の ⠿ をドラッグすると並び替えられます
    </p>
  )}

  <DndContext
    sensors={sensors}
    collisionDetection={closestCenter}
    onDragEnd={handleSpotDragEnd}
  >
  <SortableContext
    items={spotGroups.map((g) => g.name)}
    strategy={verticalListSortingStrategy}
  >
  {spotGroups.map(
    ({ name, links: spotLinks }) => (
      <SortableSpot key={name} id={name}>
        <h4
  onClick={() =>
    setOpenedSpot(
      openedSpot === name
        ? null
        : name
    )
  }
  style={{
    cursor: "pointer",
    margin: "4px 0",
  }}
>
  {openedSpot === name
    ? "▼ "
    : "▶ "}
  {name}
</h4>

        {openedSpot === name &&
  spotLinks.map((link) => (
          <div
            key={link.id}
            style={{
              marginBottom: "8px",
            }}
          >
           <a
  href={link.url}
  target="_blank"
  rel="noreferrer"
  style={{
    display: "inline-block",
    padding: "8px 12px",
    border: "1px solid #ccc",
    borderRadius: "6px",
    textDecoration: "none",
  }}
>
  {link.type === "place" &&
    "📍 場所を開く"}

  {link.type === "route" &&
    "🚗 経路を開く"}

  {link.type === "website" &&
    "🌐 HPを開く"}
</a>

       <button
  onClick={() =>
    startEditLink(link)
  }
  style={{
    marginLeft: "8px",
  }}
>
  ✏️
</button>     
  <button
    onClick={() =>
      deleteLink(link.id)
    }
    style={{
      marginLeft: "8px",
    }}
  >
    🗑️
  </button>

</div>

        ))}
      </SortableSpot>
    )
  )}
  </SortableContext>
  </DndContext>
</div>

      <p
        style={{
          color: statusLabel.color,
          fontWeight: "bold",
        }}
      >
        {statusLabel.text}
      </p>

      <div
        style={{
          marginTop: "12px",
        }}
      >
        <button
          onClick={() => void onSaveNow()}
          disabled={saveStatus === "saved"}
        >
          保存
        </button>
      </div>
    </div>
  );
};