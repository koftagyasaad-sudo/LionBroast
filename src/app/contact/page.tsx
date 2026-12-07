import { redirect } from "next/navigation";

// "تواصل معنا" lives at the bottom of every page (the den), so this address just jumps there.
export default function ContactPage() {
  redirect("/#contact");
}
