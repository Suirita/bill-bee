import HeroSection from "@/features/marketing/components/hero-section";
import HorizontalStory from "@/features/marketing/components/horizontal-story";
import LandingFooter from "@/features/marketing/components/landing-footer";
import LandingNavbar from "@/features/marketing/components/landing-navbar";
import PricingSection from "@/features/marketing/components/pricing-section";

export default function Home() {
  return (
    <main className="min-h-screen overflow-x-clip bg-[#f8f3e8] text-[#1d1d1b] transition-colors duration-(--motion-standard) dark:bg-[#121210] dark:text-[#f7f3e9]">
      <LandingNavbar />
      <HeroSection />
      <HorizontalStory />
      <PricingSection />
      <LandingFooter />
    </main>
  );
}
