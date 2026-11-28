import type { Metadata } from "next";
import { geistSans, instrumentSerif } from "@/shared/design-system/fonts";
import { AuthQueryProvider } from "@/modules/auth/client";
import { DemoProvider, DemoToolbar } from "@/modules/demo/client";
import { serverEnv } from "@/shared/server/env";
import "./globals.css";

const metadata: Metadata = {
  title: "Dental Clinic | Patient Portal",
  description: "Your dental care, appointments, and health profile in one place.",
};

const RootLayout = ({ children }: LayoutProps<"/">) => (
  <html lang="en" className={`${geistSans.variable} ${instrumentSerif.variable} h-full antialiased`}>
    <body className="flex min-h-full flex-col"><DemoProvider enabled={serverEnv.MODE_DEMO}><AuthQueryProvider>{children}<DemoToolbar /></AuthQueryProvider></DemoProvider></body>
  </html>
);

export { metadata };
export default RootLayout;
