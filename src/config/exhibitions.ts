// Trade shows and events where customers can meet the A&N team, shown on
// /exhibitions in this order. While the list is empty the page says the
// dates are being confirmed and offers a form to arrange a meeting.
//
// PLACEHOLDER: the client hasn't sent the show dates yet. Add each one as
// { name, dates, venue, stand?, href? }, for example
// { name: "Show name", dates: "3 to 5 March 2027", venue: "Hall, City", stand: "Stand B12", href: "https://..." }

export type Exhibition = {
  name: string;
  dates: string;
  venue: string;
  stand?: string;
  href?: string;
};

export const exhibitions: Exhibition[] = [];
