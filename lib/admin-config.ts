// cinematic-web: what the client can edit. Add only words, prices and pictures that really change; the design stays yours.
// No secrets here: this file is also sent to the browser. `defaults` is what the site shows until the client saves something.

export type Field = {
  key: string; label: string; help?: string; required?: boolean;
} & (
  | { type: "text" | "long"; max: number }
  | { type: "number"; min: number; max: number }
  | { type: "yesno" }
  | { type: "choice"; options: string[] }
  | { type: "date" } // 2027-01-26
  | { type: "link" } // https://, mailto:, tel: or a page of this site: /menu
  | { type: "image" } // { src, alt, width, height }
);
export type Picture = { src: string; alt: string; width: number; height: number };
export type Item = Record<string, string | number | boolean | Picture | null>;
export type Part = { key: string; label: string; help?: string; fields: Field[] } & (
  | { kind: "list"; one: string; title: string; max: number; defaults: Item[] } // title = the field that names an item
  | { kind: "single"; defaults: Item }
);

export const admin = {
  siteName: "Ember Coffee Roasters",
  enquiries: true, // show the messages from the contact form (table `leads`)
  parts: [
    {
      key: "coffees", label: "Coffees and prices", kind: "list", one: "coffee", title: "name", max: 6,
      help: "Three or six look best, because they sit in rows of three.",
      fields: [
        { key: "name", label: "Name", type: "text", max: 24, required: true, help: "Also printed on the drawn bag, so keep it short." },
        { key: "note", label: "Tasting note", type: "text", max: 80, required: true },
        { key: "price", label: "Price in rupees", type: "number", min: 1, max: 99999, help: "For a 250 g bag, including shipping in India." },
        { key: "soldOut", label: "Sold out for now", type: "yesno" },
        { key: "photo", label: "Photo (optional)", type: "image", help: "Upright photos fit best. Without one, the drawn bag is shown." },
      ],
      defaults: [
        { name: "Monsoon Malabar", note: "Low acidity, earthy, a hint of spice", price: 650, soldOut: false, photo: null },
        { name: "Chikmagalur Estate", note: "Chocolate, toasted nuts, a clean finish", price: 720, soldOut: false, photo: null },
        { name: "Araku Valley", note: "Bright, floral, ripe stone fruit", price: 780, soldOut: false, photo: null },
      ],
    },
    {
      key: "faq", label: "Questions and answers", kind: "list", one: "question", title: "question", max: 12,
      fields: [
        { key: "question", label: "Question", type: "text", max: 100, required: true },
        { key: "answer", label: "Answer", type: "long", max: 600, required: true },
      ],
      defaults: [
        { question: "How fresh is the coffee when it arrives?", answer: "We roast on Mondays and Thursdays and ship the next day, so every bag reaches you within seven days of roasting." },
        { question: "Whole bean or ground?", answer: "Whole bean keeps longest. If you choose ground, tell us your brewer - French press, pour-over, moka pot or espresso - and we grind to suit it." },
        { question: "Where do you deliver?", answer: "Anywhere in India. Metro cities usually get their order in two to three days." },
        { question: "How should I store it?", answer: "In the resealable bag, squeezed of air, away from heat and light. Not in the fridge." },
        { question: "Do you supply cafes or offices?", answer: "Yes. Send an enquiry with roughly how much you use each month and we'll suggest a blend and a price." },
      ],
    },
    {
      key: "reviews", label: "Customer reviews", kind: "list", one: "review", title: "name", max: 5,
      help: "The first one is shown large. Only use words your customers really wrote.",
      fields: [
        { key: "quote", label: "What they said", type: "long", max: 220, required: true },
        { key: "name", label: "Name", type: "text", max: 40, required: true },
        { key: "coffee", label: "Which coffee", type: "text", max: 40, required: true },
      ],
      defaults: [
        { quote: "The Araku tastes like it was roasted yesterday - because it was. I've stopped buying supermarket coffee.", name: "Priya N.", coffee: "Araku Valley" },
        { quote: "Monsoon Malabar in my moka pot every morning. Smooth, never bitter.", name: "Rahul S.", coffee: "Monsoon Malabar" },
        { quote: "They answered my grind question within an hour. Lovely people.", name: "Ananya K.", coffee: "Chikmagalur Estate" },
      ],
    },
    {
      key: "contact", label: "Contact details", kind: "single",
      fields: [
        { key: "email", label: "Email shown on the site", type: "text", max: 80, required: true },
        { key: "place", label: "Where you are", type: "text", max: 60, required: true },
        { key: "reply", label: "How fast you reply", type: "text", max: 60, required: true, help: "Finishes the sentence: We reply ..." },
      ],
      defaults: { email: "hello@ember-coffee.example", place: "Indiranagar, Bengaluru", reply: "within one working day" },
    },
  ] as Part[],
};

// The same shapes for the public sections.
export type Coffee = { name: string; note: string; price: number; soldOut: boolean; photo: Picture | null };
export type Question = { question: string; answer: string };
export type Review = { quote: string; name: string; coffee: string };
export type ContactDetails = { email: string; place: string; reply: string };
