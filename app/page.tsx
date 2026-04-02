"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Dashboard from "@/components/Dashboard";

export default function Home() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  if (status === "loading") {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />
        <p>Loading ShoulderTap...</p>
      </div>
    );
  }

  if (!session) return null;

  return <Dashboard session={session} />;
}
