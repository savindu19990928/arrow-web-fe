/**
 * Home hero carousel — Tenways-style: light lead line, bold model line, offer line, bike thumbnail switcher.
 * A slide with `video` plays muted to completion before advancing, using `image` as the poster while it loads.
 */
export type HeroSlide = {
  id: string;
  lead: string;
  title: string;
  offer: string;
  cta: {label: string;to: string;};
  image: string;
  video?: string;
  thumb: string;
  alt: string;
  focus: string;
};

export const heroSlides: HeroSlide[] = [
{
  id: 'ride',
  lead: 'Made for Sri Lankan Streets',
  title: 'Electric, Everyday',
  offer: 'Free islandwide delivery on orders over LKR 100,000',
  cta: { label: 'Explore More', to: '/shop' },
  image: "/photos/01-home-hero-01-sigiriya.webp",
  video: 'https://cdn.shopify.com/videos/c/o/v/6e16fb1725b643cca37124c99aa20af4.mp4',
  thumb: "/photos/thumb-bike-black.webp",
  alt: "Two cyclists ride past a lake at sunrise with Sigiriya Rock in the distance.",
  focus: '70% center'
},
{
  id: 'city',
  lead: 'The Lightweight Champion',
  title: 'City E-Bikes',
  offer: 'Free islandwide delivery on orders over LKR 100,000',
  cta: { label: 'Explore More', to: '/shop' },
  image: "/photos/01-home-hero-01-sigiriya.webp",
  thumb: "/photos/thumb-bike-olive.webp",
  alt: "Two cyclists ride past a lake at sunrise with Sigiriya Rock in the distance.",
  focus: '65% center'
},
{
  id: 'cruiser',
  lead: 'Easygoing, Every Day',
  title: 'Cruiser E-Bikes',
  offer: 'Pay securely online with PayHere or direct bank transfer',
  cta: { label: 'Explore More', to: '/shop?ordering=-average_rating' },
  image: "/photos/02-home-hero-02-colombo.webp",
  thumb: "/photos/thumb-bike-grey.webp",
  alt: "A woman rides a grey e-bike beside Beira Lake with Colombo Lotus Tower behind her.",
  focus: '70% center'
},
{
  id: 'hybrid',
  lead: 'Go Further, Off the Map',
  title: 'Hybrid E-Bikes',
  offer: 'Book a test ride or service with our Sri Lankan technicians',
  cta: { label: 'Explore More', to: '/shop?in_stock=true' },
  image: "/photos/03-home-hero-03-tangalle.webp",
  thumb: "/photos/thumb-bike-turquoise.webp",
  alt: "A cyclist rides a turquoise e-bike along the coast near Tangalle.",
  focus: '70% center'
}];