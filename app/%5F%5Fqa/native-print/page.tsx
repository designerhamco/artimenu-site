import { notFound } from "next/navigation";
import NativePrintFixture from "./NativePrintFixture";

export const metadata = { title: "Native print fixture", robots: { index: false, follow: false } };

/** Local only: lets the ArtiMenu Android app's print bridge be tried without signing in. */
export default function NativePrintFixturePage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <NativePrintFixture />;
}
