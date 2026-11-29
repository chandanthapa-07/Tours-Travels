export type Destination = {
  name: string;
  region: string;
  image: string;
  desc: string;
};

export const destinations: Destination[] = [
  {
    name: "Pokhara",
    region: "Nepal",
    image: "/images/pokhara.jpg",
    desc: "Phewa Lake, lakeside calm and sweeping Annapurna views.",
  },
  {
    name: "Kathmandu",
    region: "Nepal",
    image: "/images/kathmandu.jpg",
    desc: "Ancient temples, grand stupas and living heritage.",
  },
  {
    name: "Chitwan",
    region: "Nepal",
    image: "/images/chitwan.jpg",
    desc: "Wildlife safaris through lush, untamed jungle.",
  },
  {
    name: "Lumbini",
    region: "Nepal",
    image: "/images/lumbini.jpg",
    desc: "The sacred birthplace of Lord Buddha.",
  },
  {
    name: "Everest Region",
    region: "Nepal",
    image: "/images/everest.jpg",
    desc: "Home of the world's highest Himalayan peaks.",
  },
  {
    name: "International",
    region: "Worldwide",
    image: "/images/international.jpg",
    desc: "Curated holidays across the globe.",
  },
];

export type TourPackage = {
  title: string;
  destination: string;
  duration: string;
  image: string;
  desc: string;
  tag?: string;
};

export const packages: TourPackage[] = [
  {
    title: "Kathmandu Valley Heritage",
    destination: "Kathmandu",
    duration: "5 Days",
    image: "/images/pkg-kathmandu.jpg",
    desc: "Durbar squares, ancient stupas and Newari culture.",
    tag: "Culture",
  },
  {
    title: "Pokhara Lakeside Escape",
    destination: "Pokhara",
    duration: "6 Days",
    image: "/images/pkg-pokhara.jpg",
    desc: "Boating on Phewa Lake with sunrise over the Annapurnas.",
    tag: "Nature",
  },
  {
    title: "Everest Base Camp Trek",
    destination: "Everest Region",
    duration: "14 Days",
    image: "/images/pkg-everest.jpg",
    desc: "The iconic trek to the foot of the world's highest peak.",
    tag: "Adventure",
  },
  {
    title: "Chitwan Jungle Safari",
    destination: "Chitwan",
    duration: "4 Days",
    image: "/images/pkg-chitwan.jpg",
    desc: "Rhino spotting, canoeing and Tharu village visits.",
    tag: "Wildlife",
  },
  {
    title: "Lumbini Spiritual Journey",
    destination: "Lumbini",
    duration: "4 Days",
    image: "/images/pkg-lumbini.jpg",
    desc: "Peaceful monasteries and the Maya Devi Temple gardens.",
    tag: "Spiritual",
  },
  {
    title: "Bali Island Holiday",
    destination: "Indonesia",
    duration: "7 Days",
    image: "/images/pkg-international.jpg",
    desc: "Temples, rice terraces and tropical beaches.",
    tag: "International",
  },
];

export type Service = {
  title: string;
  desc: string;
  icon:
    | "plane"
    | "hotel"
    | "visa"
    | "car"
    | "guide"
    | "shield";
};

export const services: Service[] = [
  { title: "Flight Booking", desc: "Domestic and international air tickets at competitive fares.", icon: "plane" },
  { title: "Hotel Reservations", desc: "Handpicked stays from budget to luxury worldwide.", icon: "hotel" },
  { title: "Visa Assistance", desc: "Guidance and documentation support for your travel visa.", icon: "visa" },
  { title: "Transport", desc: "Airport transfers, private cars and group transport.", icon: "car" },
  { title: "Tour Guides", desc: "Knowledgeable local guides for a richer experience.", icon: "guide" },
  { title: "Travel Insurance", desc: "Stay protected with comprehensive travel coverage.", icon: "shield" },
];

export const testimonials = [
  {
    name: "Anita Sharma",
    location: "Kathmandu",
    quote:
      "Bookingnear planned our Pokhara trip flawlessly. Every detail, from the hotel to the sunrise hike, was perfect.",
    initials: "AS",
  },
  {
    name: "Ramesh Thapa",
    location: "Pokhara",
    quote:
      "The Everest Base Camp trek was the experience of a lifetime. Our guide was incredible and the support was constant.",
    initials: "RT",
  },
  {
    name: "Sophie Martin",
    location: "France",
    quote:
      "As an international traveller, I felt completely looked after. The team made my Nepal holiday effortless.",
    initials: "SM",
  },
];