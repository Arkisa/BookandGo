import Link from "next/link";

const steps = [
  {
    number: "01",
    title: "Find a provider",
    body: "Search by service — haircuts, repairs, tutoring, consulting — and see real open slots, not just a contact form.",
  },
  {
    number: "02",
    title: "Pick a time",
    body: "Every slot on the page is one the provider has actually opened up. No back-and-forth to confirm availability.",
  },
  {
    number: "03",
    title: "Get confirmed",
    body: "The provider accepts or declines from their dashboard, and your booking status updates immediately.",
  },
];

export default function HomePage() {
  return (
    <main>
      <header className="border-b border-ink/10">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
          <span className="font-serif text-lg tracking-tight">BookandGo</span>
          <nav className="flex items-center gap-6 text-sm text-slate">
            <Link href="#how-it-works" className="hover:text-ink">
              How it works
            </Link>
            <Link
              href="/login"
              className="rounded-sm border border-ink/20 px-4 py-1.5 hover:border-ink hover:text-ink"
            >
              Sign in
            </Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto grid max-w-5xl gap-12 px-6 py-20 md:grid-cols-[1.1fr_0.9fr] md:items-center">
        <div className="animate-fade-up">
          <h1 className="max-w-md font-serif text-5xl leading-[1.1] text-ink">
            Every appointment, kept in one open book.
          </h1>
          <p className="mt-6 max-w-sm text-[15px] leading-relaxed text-slate">
            BookandGo connects customers with local service providers through
            a shared, always-current schedule — so nobody is waiting on a
            reply to know if a time works.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href="/register?role=customer"
              className="rounded-sm bg-forest px-5 py-2.5 text-sm text-paper hover:-translate-y-0.5 hover:bg-forestDark"
            >
              Find a provider
            </Link>
            <Link
              href="/register?role=provider"
              className="rounded-sm border border-ink/20 px-5 py-2.5 text-sm text-ink hover:border-ink"
            >
              List your services
            </Link>
          </div>
        </div>

        <div className="animate-fade-up [animation-delay:200ms]">
          <div className="relative mx-auto w-full max-w-xs rotate-1 border border-ink/15 bg-white p-6 shadow-[6px_6px_0_0_rgba(31,61,52,0.15)] transition-transform duration-300 hover:-translate-y-1 hover:rotate-0">
            <p className="font-serif text-sm text-slate">Booking slip</p>
            <div className="mt-4 space-y-3 text-sm text-ink">
              <div className="flex justify-between border-b border-dashed border-ink/15 pb-2">
                <span className="text-slate">Service</span>
                <span>Home consultation</span>
              </div>
              <div className="flex justify-between border-b border-dashed border-ink/15 pb-2">
                <span className="text-slate">Date</span>
                <span>Thu, Sep 10</span>
              </div>
              <div className="flex justify-between border-b border-dashed border-ink/15 pb-2">
                <span className="text-slate">Time</span>
                <span>2:30 PM</span>
              </div>
            </div>
            <span className="absolute -right-3 -top-3 animate-stamp rounded-sm border-2 border-stamp px-3 py-1 text-xs font-semibold uppercase tracking-wide text-stamp">
              Confirmed
            </span>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="border-t border-ink/10 bg-white">
        <div className="mx-auto max-w-5xl px-6 py-20">
          <h2 className="max-w-sm font-serif text-3xl text-ink">
            How a booking moves through the book
          </h2>
          <div className="mt-12 grid gap-10 md:grid-cols-3">
            {steps.map((step) => (
              <div
                key={step.number}
                className="-m-4 rounded-sm p-4 transition duration-300 hover:-translate-y-1 hover:bg-paper"
              >
                <span className="font-serif text-sm text-stamp">
                  {step.number}
                </span>
                <h3 className="mt-2 font-serif text-xl text-ink">
                  {step.title}
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-slate">
                  {step.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-ink/10">
        <div className="mx-auto max-w-5xl px-6 py-8 text-sm text-slate">
          BookandGo
        </div>
      </footer>
    </main>
  );
}