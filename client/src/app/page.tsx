export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 py-16 text-slate-900">
      <section className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <span
            aria-hidden="true"
            className="inline-block h-3 w-3 rounded-full bg-[#006972]"
          />
          <span className="text-xs font-semibold uppercase tracking-widest text-[#006972]">
            Version 0.1.0
          </span>
        </div>

        <h1 className="text-3xl font-semibold tracking-tight text-[#032448]">
          Sifara Overseas
        </h1>
        <p className="mt-2 text-base font-medium text-[#006972]">
          Operations &amp; Ledger System
        </p>

        <div className="mt-8 border-t border-slate-100 pt-5">
          <p className="text-sm text-slate-600">
            Frontend Foundation Initialized
          </p>
        </div>
      </section>
    </main>
  );
}
