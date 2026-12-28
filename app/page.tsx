import type { Metadata } from "next";
import { Gate } from "@/components/gate";

export const metadata: Metadata = { title: { absolute: "SurePath" } };

export default function Home() {
  return <Gate />;
}
