import type { ReactNode } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

type Props = {
  id: string;
  children: ReactNode;
};

/** 保存済みリンクの1スポット分のカード。左の ⠿ をつかんで並び替える */
export const SortableSpot = ({ id, children }: Props) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  return (
    <div
      ref={setNodeRef}
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: "8px",
        marginBottom: "16px",
        padding: "12px",
        border: "1px solid #ccc",
        borderRadius: "8px",
        backgroundColor: "#ffffff",
        position: "relative",
        zIndex: isDragging ? 1 : undefined,
        opacity: isDragging ? 0.7 : 1,
        boxShadow: isDragging
          ? "0 4px 12px rgba(0, 0, 0, 0.15)"
          : undefined,
        transform: CSS.Translate.toString(transform),
        transition,
      }}
    >
      {/* button 要素だとスマホ用CSSで横幅いっぱいになるため span にしている */}
      <span
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`${id} をドラッグして並び替え`}
        title="ドラッグして並び替え"
        style={{
          cursor: isDragging ? "grabbing" : "grab",
          touchAction: "none",
          userSelect: "none",
          padding: "4px 8px",
          fontSize: "20px",
          lineHeight: 1.2,
          color: "#666",
        }}
      >
        ⠿
      </span>

      <div style={{ flex: 1, minWidth: 0 }}>
        {children}
      </div>
    </div>
  );
};
