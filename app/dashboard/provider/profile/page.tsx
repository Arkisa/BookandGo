import { redirect } from "next/navigation";

export default function ProviderProfileRedirect() {
  redirect("/dashboard/provider");
}