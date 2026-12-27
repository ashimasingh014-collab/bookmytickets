
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import BookingForm from "./components/BookingForm";

export const instant = false;

export default async function BookingPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  return <BookingForm />;
}
