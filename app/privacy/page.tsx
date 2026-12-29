import type { Metadata } from "next";
import Link from "next/link";
import Nav from "@/components/Nav";
import Footer from "@/components/sections/Footer";

export const metadata: Metadata = {
  title: "Privacy | Ember Coffee Roasters",
  description: "What this website keeps when you send us a message, where it is stored, and how to have it deleted.",
  alternates: { canonical: "/privacy" },
};

// Every line here describes what the site really does. Change the form, the database or the host? Change this page too.
const heading = "font-display text-2xl font-semibold md:text-3xl";

export default function Privacy() {
  return (
    <>
      <Nav solid />
      <main className="mx-auto max-w-6xl px-5 pb-24 pt-32 md:px-8 md:pb-32 md:pt-40">
        <div className="max-w-2xl">
          <h1 className="font-display text-4xl font-semibold md:text-6xl">Privacy</h1>
          <p className="mt-6 text-lg">
            Ember is a demo brand, made to practise building websites. Please don&apos;t send anything private through the form.
          </p>
          <p className="mt-2 text-sm text-muted">Last changed: 29 December 2026</p>

          <div className="mt-16 space-y-12">
            <section>
              <h2 className={heading}>What we keep</h2>
              <p className="mt-3">
                Only what you type into the contact form: your name, your email address and your message, with the time you sent it.
                We use it to answer you, and for nothing else.
              </p>
            </section>
            <section>
              <h2 className={heading}>Where it is</h2>
              <p className="mt-3">
                Messages are stored in a database run by Supabase in Mumbai, India. The website itself runs on Vercel, which
                handles technical details such as your IP address to deliver the pages. Some of these companies&apos; staff and
                servers are outside India. We don&apos;t sell or share your details with anyone else.
              </p>
            </section>
            <section>
              <h2 className={heading}>Cookies and tracking</h2>
              <p className="mt-3">None. This site sets no cookies for visitors and doesn&apos;t count or follow them.</p>
            </section>
            <section>
              <h2 className={heading}>See, correct or delete it</h2>
              <p className="mt-3">
                Messages stay until we delete them. To see, correct or remove yours, write to us with the{" "}
                <Link href="/#contact" className="text-ember underline underline-offset-4">contact form</Link>, using the same email
                address as before.
              </p>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
