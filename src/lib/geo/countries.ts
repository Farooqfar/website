import type { Zone } from "@/lib/store/types";

// Countries for address forms and the shipping zone each falls in. Names
// come from the browser's and Node's built-in region names (en-GB), so the
// list only keeps the ISO 3166-1 alpha-2 codes.

const CODES =
  "AD AE AF AG AI AL AM AO AR AT AU AW AZ BA BB BD BE BF BG BH BI BJ BM BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FO FR GA GB GD GE GG GH GI GL GM GN GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IQ IR IS IT JE JM JO JP KE KG KH KM KN KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MK ML MM MN MO MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NZ OM PA PE PG PH PK PL PR PS PT PY QA RO RS RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TW TZ UA UG US UY UZ VA VC VE VG VN VU WS XK YE ZA ZM ZW".split(
    " ",
  );

// EU member states (shipping zone "eu")
const EU = new Set("AT BE BG CY CZ DE DK EE ES FI FR GR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK".split(" "));

export function zoneFor(country: string): Zone {
  if (country === "GB") return "uk";
  if (EU.has(country)) return "eu";
  return "world";
}

const names = new Intl.DisplayNames(["en-GB"], { type: "region" });
export const countryName = (code: string) => {
  try {
    return names.of(code) ?? code;
  } catch {
    return code;
  }
};

// United Kingdom first, then A–Z
export const countries = [
  { code: "GB", name: countryName("GB") },
  ...CODES.filter((c) => c !== "GB")
    .map((code) => ({ code, name: countryName(code) }))
    .sort((a, b) => a.name.localeCompare(b.name, "en-GB")),
];

export const isCountry = (code: string) => CODES.includes(code);
