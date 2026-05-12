import { redirect } from "next/navigation";

export default function Home() {
  redirect("/today");
  return null;
}
