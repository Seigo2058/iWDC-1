import { DeveloperModeToggle } from "@/components/home/DeveloperModeToggle";
import { MyRulesCard } from "@/components/home/MyRulesCard";
import { RecentScans } from "@/components/home/RecentScans";
import { StartScanningCard } from "@/components/home/StartScanningCard";

/** Figma: Home 1595:12204 (phone); md (768px) and up widens the same layout.
 *  The design is light-only, so the colors don't follow dark mode. */
export default function HomePage() {
  return (
    <div className="flex flex-1 flex-col gap-[33px] bg-[#f0f0f0] pt-[27px] font-brand md:gap-16 md:pt-14">
      <div className="px-gutter">
        <StartScanningCard />
      </div>
      <div className="px-gutter">
        <MyRulesCard />
      </div>
      <RecentScans />
      {/* Last on the page, out of the way of everyday use (dev-mode.md 2). */}
      <div className="px-gutter pb-10 md:pb-16">
        <DeveloperModeToggle />
      </div>
    </div>
  );
}
