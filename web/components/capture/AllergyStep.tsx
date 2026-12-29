"use client";

import { SetupWizard } from "@/components/setup/SetupWizard";
import { runAnalysis } from "@/lib/capture/runAnalysis";
import { useCaptureStore } from "@/lib/store/useCaptureStore";

const STEPS = ["allergy", "religion", "diet", "nutrition", "notes"] as const;

/** First-time-only settings between ConfirmStep and AI analysis
 *  (docs/requirements-settings.md): the setup screens without the name.
 *  Finishing starts the analysis and hands back to ConfirmStep, which shows
 *  its progress. */
export function AllergyStep() {
  const croppedImage = useCaptureStore((state) => state.croppedImage);
  const finalImage = useCaptureStore((state) => state.finalImage);
  const goToStep = useCaptureStore((state) => state.goToStep);

  const finish = () => {
    const image = finalImage ?? croppedImage;
    if (!image) return;

    goToStep("confirm");
    void runAnalysis(image);
  };

  return <SetupWizard steps={STEPS} onFinish={finish} onExit={() => goToStep("confirm")} />;
}
