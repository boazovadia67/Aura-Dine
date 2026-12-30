/** Shown the moment a restaurant is clicked, while its page loads. */
export default function Loading() {
  return (
    <main className="pb-16">
      <div className="h-64 w-full animate-pulse bg-brand-soft sm:h-80" />
      <div className="mx-auto max-w-3xl px-4">
        <section className="relative -mt-14 rounded-3xl bg-white p-6 shadow-xl shadow-brand/15 ring-1 ring-sand sm:p-8">
          <p role="status" className="flex items-center gap-3 text-lg font-semibold text-brand">
            <span aria-hidden className="h-5 w-5 animate-spin rounded-full border-2 border-brand border-t-transparent" />
            טוענים את המסעדה…
          </p>
        </section>
      </div>
    </main>
  );
}
