// Homepage content, taken word for word from the approved design
// (Figma file 1YpskL6fOPIhPfwJ5xjvcv, frame 1:2 / "Home Page.png").
// Edit the text here, not inside the section components.
//
// Placeholders still to confirm with the client are marked PLACEHOLDER.

export const hero = {
  headline: ["The Details", "That Make", "The Product"] as const,
  intro:
    "We supply high quality fasteners, textiles and trimmings to manufacturers, designers and brands. With dependable stock and expert service, we help you finish every product with confidence.",
  primary: { label: "Request a Quote", href: "/contact?topic=quote" },
  secondary: { label: "View Products", href: "/products" },
  // Background photos of the cover hero, in order (Figma 4013:32 shows three
  // slide dots). `position` is the CSS object-position: the part of the
  // photo kept in view when the screen crops it.
  // PLACEHOLDER: the site has only two hero-sized photos, so the third slide
  // is the denim photo again, cropped to the stitching. Replace all three
  // with the client's own wide photos (2560 x 1440 or larger, dark enough
  // for white text on the left).
  slides: [
    { src: "/images/home/hero-denim.webp", alt: "Antique brass YKK metal zip on dark denim", position: "15% 50%" },
    { src: "/images/home/story-sea.webp", alt: "A YKK zip running out to sea towards an island", position: "50% 60%" },
    { src: "/images/home/hero-denim.webp", alt: "Gold topstitching on dark denim", position: "88% 50%" },
  ],
  // PLACEHOLDER: "500+" needs the client's confirmation before launch
  trust: {
    text: "Trusted by 500+ manufacturers",
    avatars: ["/images/home/avatar-1.webp", "/images/home/avatar-2.webp", "/images/home/avatar-3.webp"],
  },
};

// Cards in the hero carousel ("NEW" announcements). The first is from the
// design; the image is cropped from the design file at 1x until the client
// supplies the original.
export const news = [
  {
    tag: "New",
    text: "“FAQ” page release. This page features frequently asked questions related to YKK zips, Coats threads and VELCRO® Brand.",
    href: "/faqs",
    image: { src: "/images/home/news-faq.webp", alt: "" },
  },
  {
    tag: "New",
    text: "“Exhibitions” page release. See the trade shows and events where you can meet the A&N team this year.",
    href: "/exhibitions",
    image: { src: "/images/home/sector-canvas-events.webp", alt: "" },
  },
  {
    tag: "New",
    text: "Made to order. Configure a YKK zip by chain, slider and tape colour, cut to your length.",
    href: "/made-to-order",
    image: { src: "/images/home/range-metal.webp", alt: "" },
  },
];

export const legacy = {
  // [text, emphasis]: emphasised words are black, the rest light grey
  lines: [
    [["A legacy of ", false], ["excellence", true], [",", false]],
    [["built on ", false], ["quality", true], [" ", false], ["trust", true]],
    [["and ", false], ["reliability", true], [" since ", false], ["1968", true], [".", false]],
  ] as [string, boolean][][],
};

export const productsSection = {
  eyebrow: "Shop by Product",
  title: "Explore our Products",
  intro: "Find the right finish for your next creation.",
  items: [
    { name: "YKK Zips", link: "Shop zips", href: "/collections/ykk-zips", art: "ykk-zips", w: 112 },
    { name: "Coats Threads", link: "Shop threads", href: "/collections/coats-threads", art: "coats-threads", w: 144 },
    { name: "VELCRO® Brand Fasteners", link: "Shop hook and loop", href: "/collections/velcro", art: "velcro", w: 160 },
    { name: "Ribbons", link: "Shop ribbons", href: "/collections/ribbons", art: "ribbons", w: 160 },
    { name: "Metal Fasteners", link: "Trade enquiry", href: "/contact?topic=trade&product=metal-fasteners", art: "metal-fasteners", w: 160 },
    { name: "Plastic Fasteners", link: "Trade enquiry", href: "/contact?topic=trade&product=plastic-fasteners", art: "plastic-fasteners", w: 176 },
    { name: "Cords, Elastics & Notions", link: "Trade enquiry", href: "/contact?topic=trade&product=cords-elastics-notions", art: "cords", w: 160 },
    { name: "Master Colour Cards", link: "Shop colour cards", href: "/collections/master-colour-cards", art: "colour-cards", w: 176 },
  ],
};

export const industrySection = {
  eyebrow: "Shop by Industry",
  title: "Explore our Industry",
  aside: "Precision components & technical fabrics by industrial sector",
};

export const madeToOrder = {
  title: "Made to order",
  intro: "Tell us your specification. We cut, match and pack it to order.",
  items: [
    { name: "YKK zips", text: "Chain, slider and tape colour, cut to length.", link: "Configure your zip", href: "/made-to-order/zips", art: "ykk-zips", w: 115 },
    { name: "Coats threads", text: "Colour-matched threads in the quantity you need.", link: "Order your threads", href: "/made-to-order/threads", art: "coats-threads", w: 147 },
    { name: "VELCRO® Brand", text: "Hook and loop cut to your width, length and colour.", link: "Order your VELCRO®", href: "/made-to-order/velcro", art: "velcro", w: 164 },
    { name: "Ribbons", text: "Widths, colours and lengths cut to order.", link: "Order your ribbons", href: "/made-to-order/ribbons", art: "ribbons", w: 164 },
  ],
};

export const bestSellers = {
  eyebrow: "Best sellers",
  title: "Explore our Range",
  items: [
    {
      name: "Metal Zippers",
      price: "From £0.85",
      series: "Series 01 · Heavy duty",
      text: "Durable brass-toothed zip with reinforced tape, ideal for selvedge denim, leatherwear, and workwear.",
      tags: ["Brass finish", "In stock", "MOQ 500"],
      cta: { label: "View range", href: "/collections/ykk-zips/metal-zippers" },
      image: { src: "/images/home/range-metal.webp", alt: "Antique brass metal zip on selvedge denim" },
    },
    {
      name: "Vislon Plastic Moulded",
      price: "From £0.62",
      series: "Series 02 · Technical",
      text: "High-tensile polyacetal resin teeth molded onto polyester tape, corrosion-free for marine, sport, and outdoor gear.",
      tags: ["Weatherproof", "Custom lengths", "MOQ 250"],
      cta: { label: "Request quote", href: "/contact?topic=quote&product=vislon-zippers" },
      image: { src: "/images/home/range-vislon.webp", alt: "Black Vislon moulded zip on technical fabric" },
    },
    {
      name: "Coil Zippers",
      price: "From £0.45",
      series: "Series 03 · Precision",
      text: "Continuous spiral nylon monofilament offering ultra-smooth glide, lightweight flexibility, and a neat finish.",
      tags: ["Nylon monofilament", "50+ shades", "MOQ 1000"],
      cta: { label: "View range", href: "/collections/ykk-zips/coil-zippers" },
      image: { src: "/images/home/range-coil.webp", alt: "Blue nylon coil zip on chambray" },
    },
  ],
  assurances: ["ISO 9001 Certified", "Oeko-Tex® Standard 100", "Next-day UK dispatch"],
  // PLACEHOLDER: there's no PDF yet, so this asks for the catalogue through
  // the contact form. When the client sends it, put it in public/downloads,
  // set href to its path and download: true (the link then downloads it).
  catalogue: { label: "Request the technical catalogue", href: "/contact?topic=samples&product=Technical%20catalogue", download: false },
};

export const expertise = {
  eyebrow: "Who we supply",
  title: "Our Expertise",
  aside: "Zips, threads and VELCRO® Brand for every sector we supply",
  sectors: [
    { name: "Major store groups", text: "Spec, supply chain and global logistics for buyers.", image: "/images/home/sector-store-groups.webp", alt: "Supply chain team watching a world map of live shipments" },
    { name: "Fashion houses", text: "Working with designers across every colour.", image: "/images/home/sector-fashion-houses.webp", alt: "Workbench with thread cones, ribbons and trims" },
    { name: "Manufacturing", text: "Quality trims for production lines worldwide.", image: "/images/home/sector-manufacturing.webp", alt: "Garment factory floor with sewing lines" },
    { name: "Corporate and workwear", text: "MOD, flame-retardant and anti-static trims.", image: "/images/home/sector-workwear.webp", alt: "Two engineers in high-visibility workwear" },
    { name: "Sports and performance", text: "Water-repellent, stretch and rubber trims.", image: "/images/home/sector-sports.webp", alt: "Outdoor jackets and a rucksack laid out on a table" },
    { name: "Canvas and events", text: "Heavy-duty zips, threads and VELCRO® Brand.", image: "/images/home/sector-canvas-events.webp", alt: "Canvas marquees at an outdoor event" },
  ],
  service: {
    eyebrow: "Special services",
    title: "Customer logo development",
    text: "Your logo on zip pullers and sliders, developed with your designers from first sample to production.",
    link: { label: "Ask about logo development", href: "/logo-development" },
    image: { src: "/images/home/logo-development.webp", alt: "Designers reviewing a branded zip puller on screen" },
    list: [
      { name: "Colour matching", text: "Trims matched to your colour card.", icon: "/images/home/icons/svc-c.svg" },
      { name: "Cut to order", text: "Zips, hook and loop and ribbons cut to length.", icon: "/images/home/icons/svc-b.svg" },
      { name: "Global logistics", text: "Supply chain support from order to delivery.", icon: "/images/home/icons/svc-a.svg" },
    ],
  },
  standards:
    "Oeko-Tex® Standard, ISO Standards, OSHMS and ISO/TS. Nickel-free and lead initiatives in the UK, EU and USA. Eco-friendly GRS certificate.",
};

// "Our Story": a scroll timeline. While the section is pinned, the year runs
// from 1968 to 2027 and the chapters below change in turn, left and right.
// The text is A&N's own copy. PLACEHOLDER: each chapter's `year` is where it
// sits on the timeline, not a confirmed date; ask the client for the real
// milestone years.
export const story = {
  title: ["Our", "Story"] as const,
  from: 1968,
  to: 2027,
  chapters: [
    {
      year: 1968,
      label: "Foundation & Heritage",
      text: "Established since 1968, with the explicit goal of excellence in service, quality and reliability to our customers. A & N Trimmings Ltd is one of the largest and most respected distributors in the United Kingdom and Europe with an established global supply and logistics network. Suppliers of a wide range of quality fasteners, textiles and trimmings.",
      aside: "Founded as a specialist distributor of zips and garment trimmings, with service, quality and reliability at its core.",
      image: { src: "/images/home/story-sea.webp", alt: "A zip running out across a calm sea towards an island" },
    },
    {
      year: 1978,
      label: "YKK zip fasteners",
      text: "The main suppliers of YKK zip fasteners, supplying the complete range of coil zippers, metal zippers and plastic moulded zippers. As well as our exclusive polished metal zipper range.",
      aside: "Coil, metal and plastic moulded zips, plus our exclusive polished metal range.",
      image: { src: "/images/home/range-metal.webp", alt: "Brass YKK metal zip on dark denim" },
    },
    {
      year: 1990,
      label: "Coats sewing threads",
      text: "The main suppliers of Coats sewing threads, our range of thread covers every possible end use, from conventional fashion apparel and flame retardant protective wear to highly technical automotive airbags and surgical sutures.",
      aside: "Threads for every end use, from fashion and protective wear to airbags and sutures.",
      image: { src: "/images/home/sector-manufacturing.webp", alt: "Garment factory floor with sewing lines" },
    },
    {
      year: 2002,
      label: "VELCRO® Brand",
      text: "The main suppliers of VELCRO® Brand Hook and Loop fastening tapes, offering a wide range fastening solutions for a variety of applications and industries from fashion to furnishings, DIY to education, retail to leisure, industrial to medical and sport to military.",
      aside: "Hook and loop for fashion, furnishings, medical, sport and military use.",
      image: { src: "/images/home/sector-workwear.webp", alt: "Workers in high-visibility workwear" },
    },
    {
      year: 2014,
      label: "A complete trims range",
      text: "The main suppliers of a broad range of products that includes polyester double satin, polyester grosgrain, plastic notions, cord stoppers, buckles, cords, sewing foot for invisible zips, elastics and other miscellaneous items.",
      aside: "Ribbons, notions, buckles, cords and elastics alongside the brands we supply.",
      image: { src: "/images/home/sector-fashion-houses.webp", alt: "Designers working with fabrics in a studio" },
    },
    {
      year: 2027,
      label: "Towards net zero",
      text: "We are making a big transition towards eco-friendly products from recycled PET bottles and other post-consumer materials. We are dedicated to partnering with suppliers and customers to achieve net-zero greenhouse gas emissions across our value chain by 2050 while focusing on sustainable products that utilise advanced technology to minimise plastic waste and pollution.",
      aside: "Recycled PET and post-consumer materials, working to net zero across our value chain by 2050.",
      image: { src: "/images/home/sector-canvas-events.webp", alt: "Canvas event tents outdoors" },
    },
  ],
};

// The first quote is from the design. PLACEHOLDER: the other four are
// sample quotes (written by Claude, not real customers) so the selector
// works. Replace them, and every portrait (stock photos from the design),
// with real customer reviews before launch.
export const testimonials = {
  title: ["What Our Customers", "Really", "Say"] as const,
  items: [
    {
      name: "Tania Formoso",
      quote:
        "I have used this company twice. The customer service is exceptional. The range and quality of product is great and they were able to colour match perfectly.",
      image: "/images/home/customer-1.webp",
    },
    {
      name: "Buyer, outerwear brand",
      quote: "Fast dispatch, and the zips arrived cut to the exact lengths we asked for. Ordering repeats on our trade account takes a couple of minutes.",
      image: "/images/home/customer-2.webp",
    },
    {
      name: "Production manager, workwear maker",
      quote: "Helpful advice on which Vislon zip suited our hi-vis range, and the samples arrived the next day.",
      image: "/images/home/customer-3.webp",
    },
    {
      name: "Designer, fashion studio",
      quote: "They matched our threads to the colour card first time, which saved us a full sampling round.",
      image: "/images/home/customer-4.webp",
    },
    {
      name: "Owner, upholstery workshop",
      quote: "Continuous chain by the metre and sliders in the same order. Good prices for the quantities we buy.",
      image: "/images/home/customer-5.webp",
    },
  ],
};

// PLACEHOLDER: the design's heading calls these clients, but YKK, VELCRO®
// and Coats are the brands A&N stocks. Confirm the wording with the client.
export const clients = {
  tag: "our clients",
  title: "Trusted by high-growth startups across industries",
  rows: [
    ["ykk", "velcro", "coats", "ykk", "velcro", "coats"],
    ["velcro", "coats", "ykk", "velcro", "coats"],
  ] as ("ykk" | "velcro" | "coats")[][],
};

export const follow = {
  title: "Follow A&N Trimmings",
  text: "News, new colours and product updates.",
};
