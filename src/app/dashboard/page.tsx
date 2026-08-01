import { SignOutButton, UserButton } from "@clerk/nextjs";
import { currentUser } from "@clerk/nextjs/server";

import { ChatInterface } from "@/components/ChatInterface";

export default async function DashboardPage() {
  const user = await currentUser();
  const firstName = user?.firstName ?? "there";

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-16">
      <section className="mx-auto max-w-4xl rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200 sm:p-12">
        <header className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">
              Dashboard
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
              Welcome, {firstName}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <UserButton afterSignOutUrl="/" />
              <span className="hidden sm:inline">Change account</span>
            </div>
            <SignOutButton redirectUrl="/">
              <button
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                type="button"
              >
                Log out
              </button>
            </SignOutButton>
          </div>
        </header>
        <ChatInterface userId={user?.id ?? "student"} />
      </section>
    </main>
  );
}
