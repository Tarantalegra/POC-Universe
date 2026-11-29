import { NoteScreen } from "@/components/screens/note";

// Приклад генерується заздалегідь, щоб відкривався миттєво.
export function generateStaticParams() {
  return [{ id: "demo" }];
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <NoteScreen id={id} />;
}
