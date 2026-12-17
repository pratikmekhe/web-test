import BeanStage from "@/components/BeanStage";

// Demo brand: this story is invented for the practice site.
export default function Story() {
  return (
    <section id="story" className="bg-[#EDE4D7] py-24 md:py-32">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 md:grid-cols-2 md:px-8">
        <div className="flex justify-center md:order-2">
          <BeanStage />
        </div>
        <div className="reveal md:order-1">
          <h2 className="font-display text-3xl font-semibold md:text-5xl">Roasted by two people who missed good coffee</h2>
          <p className="mt-6 text-lg text-muted">
            Ember started in 2021 in a garage in Indiranagar, with a 2 kg roaster and a lot of burnt batches. We wanted the
            coffee we had tasted on estate visits in Chikmagalur - and couldn&apos;t find it fresh in any shop.
          </p>
          <p className="mt-4 text-lg text-muted">
            Today we buy directly from four family estates, pay above the market price, and roast only what we can ship
            that week. Nothing sits on a warehouse shelf.
          </p>
        </div>
      </div>
    </section>
  );
}
