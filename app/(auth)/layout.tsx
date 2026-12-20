import React, { ReactNode } from "react";

// ONLY metadata if needed; DO NOT include viewport or themeColor
export const metadata = {
  title: " Stanect",
  description: "Sign in to your Stanect account",
};

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-y-auto">
      {/* Background */}
      <div className="fixed inset-0 -z-10 pointer-events-none">
        <div className="absolute inset-0 bg-linear-to-br from-backdrop-from via-backdrop-via to-backdrop-to" />
        <div className="absolute inset-0 bg-linear-to-t from-black/40 via-transparent to-transparent" />
      </div>
      {children}
    </div>
  );
}
