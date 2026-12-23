import "./globals.css";
import { AuthProvider } from "@/lib/auth";
import AdminShell from "@/components/AdminShell";

export const metadata = {
  title: "RPM Sports — Admin",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <AdminShell>{children}</AdminShell>
        </AuthProvider>
      </body>
    </html>
  );
}
