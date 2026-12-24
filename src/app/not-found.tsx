import type { Metadata } from "next";

import { ErrorScreen } from "@/components/error-screen";

export const metadata: Metadata = { title: "Error" };

export default function NotFound() {
  return <ErrorScreen />;
}
