import { redirect } from "next/navigation";

/** Templates & Replies removed from V1 nav — send to Inbox. */
export default function TemplatesPage() {
  redirect("/inbox");
}
