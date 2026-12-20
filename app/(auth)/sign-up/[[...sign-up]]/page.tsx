import { Metadata } from "next";
import SignupComponent from "@/components/ui/SignupComponent";

export const metadata: Metadata = {
  title: "Sign Up – Stanect AI",
  description:
    "Create a new account for Stanect AI and start building AI voice companions.",
  robots: { index: false, follow: true },
};

export default function SignUpPage() {
  return (
    <main className="flex w-full items-center justify-center min-h-screen py-10 px-4 md:py-12 overflow-y-auto">
      <SignupComponent />
    </main>
  );
}
