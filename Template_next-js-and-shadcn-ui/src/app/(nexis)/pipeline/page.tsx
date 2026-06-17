import { redirect } from "next/navigation";

/** Pipeline removed from V1 nav — send to Inbox. */
export default function PipelinePage() {
  redirect("/inbox");
}
