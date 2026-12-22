import { SignOutButton, UserButton } from "@clerk/nextjs";
import { currentUser } from "@clerk/nextjs/server";
import Link from "next/link";
import ChatInterface from "@/components/ChatInterface";

export default async function DashboardPage() {
  const user = await currentUser();
  const firstName = user?.firstName ?? "Student";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Navigation Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link className="flex items-center gap-2" href="/">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 font-bold text-white shadow-sm">
              OM
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900">
                OpportunityMatch
              </span>
              <span className="ml-1 rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-700 uppercase">
                AI
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <UserButton />
              <span className="hidden sm:inline font-semibold text-slate-700">
                {user?.fullName ?? firstName}
              </span>
            </div>
            <SignOutButton redirectUrl="/">
              <button
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
                type="button"
              >
                Log out
              </button>
            </SignOutButton>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-8">
        <div className="mb-2">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
            Student Dashboard
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
            Welcome back, {firstName} 👋
          </h1>
          <p className="text-sm text-slate-600">
            Discover verified scholarships, explore active internships, and build tailored skill-gap roadmaps.
          </p>
        </div>

        <ChatInterface />
      </main>
    </div>
  );
}
