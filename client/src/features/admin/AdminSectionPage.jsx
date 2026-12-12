function AdminSectionPage({ title }) {
  return (
    <section className="rounded-xl border border-soft bg-white p-6 shadow-sm sm:p-8">
      <p className="text-sm font-medium uppercase tracking-[0.18em] text-gold">
        Administración
      </p>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-navy">{title}</h1>
      <div className="mt-8 rounded-lg border border-dashed border-primary/25 bg-ivory px-5 py-10 text-center">
        <p className="text-navy/70">Esta sección aún está vacía.</p>
      </div>
    </section>
  );
}

export default AdminSectionPage;
