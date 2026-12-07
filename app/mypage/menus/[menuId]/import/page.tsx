import { redirect } from "next/navigation";

type PageProps = { params: Promise<{ menuId: string }> };

/**
 * 메뉴 가져오기 (2026-12-07): the separate import page became one dialog in the menu editor
 * (`MenuImportDialogHost`). Old links land on the editor, which opens the dialog from `?import=1`.
 */
export default async function ImportMenuContentPage({ params }: PageProps) {
  const { menuId } = await params;
  redirect(`/mypage/menus/${encodeURIComponent(menuId)}/edit?import=1`);
}
