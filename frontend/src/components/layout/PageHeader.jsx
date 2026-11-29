
export default function PageHeader({ title, subtitle, children }) {
    return (
        <section className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
                <h1 className="break-words text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                    {title}
                </h1>

                {subtitle && (
                    <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500 sm:text-base">
                        {subtitle}
                    </p>
                )}
            </div>

            {children && (
                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end">
                    {children}
                </div>
            )}
        </section>
    );
}
