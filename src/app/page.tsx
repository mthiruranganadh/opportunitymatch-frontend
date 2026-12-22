import { SignOutButton, UserButton } from "@clerk/nextjs";
import { currentUser } from "@clerk/nextjs/server";
import Link from "next/link";
import ChatInterface from "@/components/ChatInterface";

export default async function HomePage() {
  const user = await currentUser();
  const isSignedIn = !!user;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Navigation Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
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
          </div>

          <div className="flex items-center gap-3">
            {isSignedIn ? (
              <div className="flex items-center gap-3">
                <Link
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition"
                  href="/dashboard"
                >
                  Go to Dashboard
                </Link>
                <div className="flex items-center gap-2 pl-2">
                  <UserButton />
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
            ) : (
              <div className="flex items-center gap-3">
                <Link
                  className="text-sm font-semibold text-slate-700 hover:text-blue-600 transition"
                  href="/sign-in"
                >
                  Sign In
                </Link>
                <Link
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition"
                  href="/sign-up"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section or Authenticated View */}
      {!isSignedIn ? (
        <main className="mx-auto max-w-5xl px-6 py-16">
          <div className="text-center">
            <div className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 mb-6">
              Empowering Indian College Students & Recent Graduates
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Discover Scholarships & Internships <br />
              <span className="text-blue-600">Tailored to Your Academic Profile</span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base text-slate-600">
              OpportunityMatch AI evaluates documented eligibility, matches you with verified opportunities,
              explains why you fit, and generates step-by-step skill-gap learning roadmaps.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link
                className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-md hover:bg-blue-700 transition"
                href="/sign-up"
              >
                Create Free Account
              </Link>
              <Link
                className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-100 transition"
                href="/sign-in"
              >
                Student Sign In
              </Link>
            </div>
          </div>

          {/* Core Feature Pillars */}
          <div className="mt-20 grid gap-6 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700 font-bold text-lg mb-4">
                🎓
              </div>
              <h2 className="text-base font-bold text-slate-900">Scholarship Discovery</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Explore government, merit, and means scholarships tailored for Indian undergraduate and postgraduate degrees.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-purple-700 font-bold text-lg mb-4">
                💼
              </div>
              <h2 className="text-base font-bold text-slate-900">Verified Internships</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Match with real technology and research internships across India with verified stipends, locations, and deadlines.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 font-bold text-lg mb-4">
                🗺️
              </div>
              <h2 className="text-base font-bold text-slate-900">Skill-Gap Roadmaps</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Select any internship or role to generate prioritized skill development milestones and recommended resources.
              </p>
            </div>
          </div>
        </main>
      ) : (
        <main className="mx-auto max-w-4xl px-6 py-10">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-slate-900">
              Welcome, {user?.firstName ?? "Student"}!
            </h1>
            <p className="text-sm text-slate-600">
              Your personalized OpportunityMatch AI dashboard is active.
            </p>
          </div>
          <ChatInterface />
        </main>
      )}
    </div>
  );
}
