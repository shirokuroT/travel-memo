import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect } from "react";

type Props = {
  content: string;
  onChange: (content: string) => void;
};

export const TiptapEditor = ({
  content,
  onChange,
}: Props) => {
  const editor = useEditor({
    extensions: [StarterKit],

    content,

    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  useEffect(() => {
    if (
      editor &&
      editor.getHTML() !== content
    ) {
      // ページ切り替えで中身を入れ替えるだけなので、編集扱い（onUpdate）にしない
      editor.commands.setContent(content, {
        emitUpdate: false,
      });
    }
  }, [content, editor]);

  return (
    <EditorContent editor={editor} />
  );
};