import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-16">
      <SignUp forceRedirectUrl="/dashboard" signInForceRedirectUrl="/dashboard" />
    </main>
  );
}
