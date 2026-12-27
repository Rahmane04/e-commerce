import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "sonner";
import { AdminSidebar } from "@/components/admin/layout/admin-sidebar";
import { AdminHeader } from "@/components/admin/layout/admin-header";
import { AdminAuthGate } from "@/components/admin/layout/admin-auth-gate";
import "../globals.css";

const inter = Inter({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "Administration — Lingère Bi By Dié Dié",
    template: "%s — Admin",
  },
  // Admin installable sur l'écran d'accueil (Android : menu ⋮ → « Installer l'application »)
  manifest: "/admin-app/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Admin LB", statusBarStyle: "default" },
  robots: {
    index: false,
    follow: false,
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" dir="ltr" className={`${inter.variable} h-full antialiased`}>
      <body className="h-full font-sans">
        <AdminAuthGate>
          <div className="flex h-full">
            {/* Sidebar — desktop uniquement (mobile = drawer dans AdminHeader) */}
            <div className="hidden lg:flex lg:flex-shrink-0">
              <AdminSidebar />
            </div>

            {/* Zone principale */}
            <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
              <AdminHeader />
              <main
                id="admin-main"
                tabIndex={-1}
                className="flex-1 overflow-y-auto bg-slate-50 p-4 md:p-6"
              >
                {children}
              </main>
            </div>
          </div>
        </AdminAuthGate>
        <Toaster position="top-right" richColors />
      </body>
    </html>
  );
}
