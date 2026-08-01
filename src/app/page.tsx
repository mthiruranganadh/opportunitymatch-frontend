import { SignOutButton, UserButton } from "@clerk/nextjs";
import { currentUser } from "@clerk/nextjs/server";

import ChatInterface from "@/components/ChatInterface";

export default async function HomePage() {
  const user = await currentUser();

  return (
    <main className="mx-auto max-w-3xl p-6">
      <header className="mb-4 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">
          Welcome, {user?.firstName ?? "Student"}
        </h1>
        {user ? (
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
        ) : null}
      </header>
      <ChatInterface userId={user?.id ?? "student"} />
    </main>
  );
}
