import { HomeHero } from '../components/home/HomeHero';
import { CategorySections } from '../components/home/CategorySections';
import { FeatureTabs } from '../components/home/FeatureTabs';
import { ReviewsSection } from '../components/home/ReviewsSection';
import { PromoBanners } from '../components/home/PromoBanners';
import { CommunityGrid } from '../components/home/CommunityGrid';
import { BenefitsStrip } from '../components/home/BenefitsStrip';
import { useSeo } from '../hooks/useSeo';

export function Home() {
  useSeo({
    title: 'Arrow Ventures — Electric Bicycles, Batteries & Parts in Sri Lanka',
    description:
      'Shop electric bicycles, batteries, parts, and accessories with islandwide delivery across Sri Lanka. Pay securely with PayHere or direct bank transfer.',
    canonical: '/'
  });
  return (
    <>
      <HomeHero />
      <CategorySections />
      <FeatureTabs />
      <ReviewsSection />
      <PromoBanners />
      <CommunityGrid />
      <BenefitsStrip />
    </>);

}