import { SignIn } from "@clerk/nextjs";
import Link from "next/link";

export default function SignInPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-slate-50 px-6 py-16">
      <SignIn forceRedirectUrl="/dashboard" signUpForceRedirectUrl="/dashboard" />
      <Link
        className="text-sm font-medium text-blue-600 hover:text-blue-700 hover:underline"
        href="/"
      >
        Continue without signing up
      </Link>
    </main>
  );
}
