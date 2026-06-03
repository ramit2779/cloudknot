import { Sidebar, DashboardNav } from "@/components/layout";
import { SessionProvider } from "@/components/providers/SessionProvider";
import { ToastProvider } from "@/components/ui/toast";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-[#0B0B18]">
      <SessionProvider>
        <Sidebar />
        <div className="md:pl-60 min-h-screen flex flex-col">
          <ToastProvider>
            <DashboardNav />
            <main className="flex-1 min-h-[calc(100vh-4rem)] bg-[#0B0B18] p-6 lg:p-8">
              {children}
            </main>
          </ToastProvider>
        </div>
      </SessionProvider>
    </div>
  );
}
