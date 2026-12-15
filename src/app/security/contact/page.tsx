import type { Metadata } from "next";
import { ContactSection } from "@/components/sections/contact";

const title = "Discuss a Security or Cloud Engagement";
const description =
  "Contact AKXOST about security, compliance workflows, data safety, or cloud engineering.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/security/contact" },
  openGraph: { title, description, url: "/security/contact", type: "website" },
};

export default function SecurityContactPage() {
  return <ContactSection portfolio security />;
}
