import { Metadata } from "next";
import CustomerSupportView from "@/components/support/CustomerSupportView";
import Footer from "@/components/sections/footer";

export const metadata: Metadata = {
  title: "Customer Support | The Groome",
  description:
    "Get 24/7 help with your orders, services, payments, and account inquiries on The Groome.",
};

export default function SupportPage() {
  return (
    <main className="min-h-screen flex flex-col justify-between">
      <CustomerSupportView source="standalone" />
      <Footer />
    </main>
  );
}
