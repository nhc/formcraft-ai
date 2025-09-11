import Link from "next/link";
import { SignedOut } from "@clerk/nextjs";

const Home = () => {
  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-8">
      <div className="max-w-2xl text-center space-y-2">
        <h1 className="text-4xl sm:text-5xl font-semibold">FormCraft AI</h1>
        <p className="text-base sm:text-lg text-muted-foreground mt-4 font-medium">
          Describe your form in plain English.
        </p>
        <p className="text-base sm:text-lg text-muted-foreground mb-6">
          Get a working, shareable form in seconds. Monitor responses with
          analytics.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link
            href="/dashboard"
            className="px-5 py-2.5 border rounded-md bg-blue-500 text-white font-semibold"
          >
            Get started
          </Link>
          <SignedOut>
            <Link
              href="/auth/sign-in"
              className="px-5 py-2.5 border rounded-md"
            >
              Sign in
            </Link>
          </SignedOut>
        </div>
      </div>
    </div>
  );
};

export default Home;
