import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { Sidebar } from "@/components/layout/sidebar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  // Get user's first org (simplified — add org switching later)
  const membership = await db.organizationMember.findFirst({
    where: { userId: session.user.id },
    include: { organization: true },
    orderBy: { createdAt: "asc" },
  });

  if (!membership) redirect("/onboarding");

  return (
    <div className="flex min-h-screen">
      <Sidebar
        orgName={membership.organization.name}
        userName={session.user.name}
      />
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}
