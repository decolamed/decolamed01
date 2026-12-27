"use client";

import { useRouter } from "next/navigation";
import { OnboardingCarousel } from "@/components/onboarding/onboarding-carousel";

/** A mesma apresentação da primeira visita, mostrada depois do briefing. */
export function Apresentacao() {
  const router = useRouter();
  return <OnboardingCarousel onFinish={() => router.push("/aluno")} />;
}
