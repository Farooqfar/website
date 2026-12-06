// Site-wide settings: name, description, navigation and contact details.
// Change the text here instead of hard-coding it inside components.
//
// Shop links go to built pages (/collections/..., /products). Others (about,
// contact, trade account, industries...) are planned routes that 404 until
// those pages are built.
export const siteConfig = {
  name: process.env.NEXT_PUBLIC_SITE_NAME ?? "A&N Trimmings",
  title: "A&N Trimmings | YKK zips, Coats threads, VELCRO® Brand and ribbons",
  description:
    "High quality fasteners, textiles and trimmings for manufacturers, designers and brands. Stockist of YKK, Coats and VELCRO® Brand since 1968.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",

  // Main navigation, left side of the header
  // `menu` names the drop-down panel that opens on hover: a catalogue
  // category slug (its collections come from the catalogue) or "about".
  nav: [
    { label: "YKK Zips", href: "/collections/ykk-zips", menu: "ykk-zips" },
    { label: "Ribbons", href: "/collections/ribbons", menu: "ribbons" },
    { label: "VELCRO®", href: "/collections/velcro", menu: "velcro" },
    { label: "COATS Threads", href: "/collections/coats-threads", menu: "coats-threads" },
    { label: "About us", href: "/about", menu: "about" },
    { label: "Contact", href: "/contact" },
  ],

  // The "About us" drop-down
  aboutMenu: {
    title: "A&N Trimmings",
    text: "A UK supplier of fasteners, textiles and trimmings since 1968, with stock and logistics across Europe.",
    links: [
      { label: "About us", href: "/about", text: "Who we are and who we supply", icon: "building" },
      { label: "Our story", href: "/about#story", text: "From 1968 to today", icon: "history" },
      { label: "Made to order", href: "/made-to-order", text: "Zips, threads and tapes to your spec", icon: "scissors" },
      { label: "Logo development", href: "/logo-development", text: "Your logo on pullers and sliders", icon: "pen" },
      { label: "Trade account", href: "/trade-account", text: "Trade prices and 30-day terms", icon: "briefcase" },
      { label: "Contact us", href: "/contact", text: "Quotes, samples and questions", icon: "chat" },
    ],
    feature: {
      image: "/images/home/story-sea.webp",
      title: "Since 1968",
      text: "Main UK supplier of YKK, Coats and VELCRO® Brand.",
      link: { label: "Read our story", href: "/about#story" },
    },
  },

  // Contact page. PLACEHOLDER: the email, hours and office location need the
  // client's real details before launch (no phone number until supplied).
  contact: {
    email: "sales@an-trimmings.example",
    tradeEmail: "trade@an-trimmings.example",
    hours: [
      { days: "Monday to Friday", time: "9:00 to 17:00" },
      { days: "Saturday and Sunday", time: "Closed" },
    ],
    office: "United Kingdom",
    replyTime: "We reply within one working day.",
  },

  // Live search in the header: shown before anything is typed
  popularSearches: ["Metal zips", "Invisible zips", "Coats Epic", "Hook and loop", "Satin ribbon"],

  // Announcement bar
  announcement: {
    brands: "Stockist of YKK, Coats and VELCRO® Brand",
    // The arrows cycle through these. The first one is from the approved
    // design. Its "30-day terms" still needs the client to confirm.
    messages: [
      {
        text: "Trade accounts get trade pricing and 30-day terms",
        link: { label: "Apply now", href: "/trade-account" },
      },
      {
        text: "Zips cut to length and threads matched to your colour card",
        link: { label: "Made to order", href: "/made-to-order" },
      },
    ],
    helpLinks: [
      { label: "Delivery and returns", href: "/delivery-and-returns" },
      { label: "FAQs", href: "/faqs" },
    ],
  },

  // Customer actions, right side of the header
  account: {
    trade: { label: "B2B", href: "/trade/login" },
    login: { label: "Log in", href: "/account/login" },
    cart: { label: "Basket", href: "/basket" },
    search: { action: "/products", placeholder: "Search products" },
  },

  // Footer, from the homepage design (Figma node 2109:2)
  footer: {
    about:
      "Established since 1968, with the explicit goal of excellence in service, quality and reliability to our customers.",
    social: [
      { label: "LinkedIn", href: "https://www.linkedin.com/", icon: "/icons/linkedin.svg" },
      { label: "Facebook", href: "https://www.facebook.com/", icon: "/icons/facebook.svg" },
      { label: "Instagram", href: "https://www.instagram.com/", icon: "/icons/instagram.svg" },
      { label: "Email", href: "mailto:sales@example.com", icon: "/icons/gmail.svg" },
    ],
    columns: [
      {
        title: "Shop",
        links: [
          { label: "YKK Zips", href: "/collections/ykk-zips" },
          { label: "Coats Threads", href: "/collections/coats-threads" },
          { label: "VELCRO® Brand", href: "/collections/velcro" },
          { label: "Ribbons", href: "/collections/ribbons" },
          { label: "Master Colour Cards", href: "/collections/master-colour-cards" },
        ],
      },
      {
        title: "Industries",
        links: [
          { label: "Fashion & Apparel", href: "/industries/fashion-and-apparel" },
          { label: "Workwear & PPE", href: "/industries/workwear-and-ppe" },
          { label: "Sports & Outdoor", href: "/industries/sports-and-outdoor" },
          { label: "Automotive & Transport", href: "/industries/automotive-and-transport" },
          { label: "View all industries", href: "/industries" },
        ],
      },
      {
        title: "Company",
        links: [
          { label: "About us", href: "/about" },
          { label: "Our story", href: "/about#story" },
          { label: "Exhibitions", href: "/exhibitions" },
          { label: "FAQ", href: "/faqs" },
          { label: "Contact us", href: "/contact" },
        ],
      },
    ],
  },

  // Shop sidebar (category and product list pages)
  shopMenu: {
    selection: [{ label: "All Products", href: "/products" }],
    discover: [
      { label: "New In", href: "/products?view=new" },
      { label: "Featured Products", href: "/products?view=featured" },
    ],
    // Black Friday is on the product list design only. Placeholder route:
    // the offer itself still needs the client's details.
    offers: [{ label: "Black Friday offers", href: "/offers/black-friday" }],
  },
} as const;

export type SiteConfig = typeof siteConfig;
export type NavLink = { label: string; href: string; menu?: string };
