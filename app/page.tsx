import type { Metadata } from "next";
import HashJump from "@/components/HashJump";
import Nav from "@/components/Nav";
import Reveal from "@/components/Reveal";
import Hero from "@/components/sections/Hero";
import SocialProof from "@/components/sections/SocialProof";
import Products from "@/components/sections/Products";
import Story from "@/components/sections/Story";
import BeanToCup from "@/components/sections/BeanToCup";
import Testimonials from "@/components/sections/Testimonials";
import Faq from "@/components/sections/Faq";
import Contact from "@/components/sections/Contact";
import Footer from "@/components/sections/Footer";
import type { ContactDetails } from "@/lib/admin-config";
import { getContent } from "@/lib/content";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = { alternates: { canonical: "/" } };

// Who runs the site, for search engines. Fixed text only, never content from /admin.
// Demo brand: no address, phone or ratings here, because they would be invented.
const about = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "Ember Coffee Roasters",
      url: SITE_URL,
      logo: `${SITE_URL}/icon.svg`,
      image: `${SITE_URL}/images/share.webp`,
      description: "Small-batch Indian coffee, roasted in Bengaluru. A demo brand.",
    },
    { "@type": "WebSite", name: "Ember Coffee Roasters", url: SITE_URL, publisher: { "@id": `${SITE_URL}/#organization` } },
  ],
}).replace(/</g, "\\u003c");

export default async function Home() {
  const contact = await getContent<ContactDetails>("contact");
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: about }} />
      <Nav />
      <main>
        <Hero />
        <SocialProof />
        <Products />
        <Story />
        <BeanToCup />
        <Testimonials />
        <Faq />
        <Contact email={contact.email} reply={contact.reply} />
      </main>
      <Footer />
      <Reveal />
      <HashJump />
    </>
  );
}
