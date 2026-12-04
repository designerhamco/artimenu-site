import { redirect } from "next/navigation";

/*
 * The service chooser is retired (2026-12-04, Apply canvas): a purchase starts from a chosen template,
 * so every "start" entry goes to the template list.
 */
export default function ApplyPage() {
  redirect("/templates");
}
