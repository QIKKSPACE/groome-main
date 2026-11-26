import { Metadata } from "next";
import CustomerSupportView from "@/components/support/CustomerSupportView";
import Footer from "@/components/sections/footer";

export const metadata: Metadata = {
  title: "Customer Support - Profile | The Groome",
  description: "Track your customer support tickets and get help with your orders and services.",
};

export default function ProfileSupportPage() {
  return (
    <main className="min-h-screen flex flex-col justify-between">
      <CustomerSupportView source="profile" />
      <Footer />
    </main>
  );
}
