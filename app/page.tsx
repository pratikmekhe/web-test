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

export default async function Home() {
  const contact = await getContent<ContactDetails>("contact");
  return (
    <>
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
    </>
  );
}
