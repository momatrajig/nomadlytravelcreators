/**
 * 11. Collections and the year calendar. A collection is a reason to travel that several destinations share, each
 * destination with its own months (both hemispheres). A collection shows on the homepage in a month when 3 or more
 * of its destinations are in season. Months are 1 to 12. Event dates change every year: occasions carry exact dates.
 */
export interface CollectionCity { city: string; country: string; months: number[]; anchor: string }
export interface Collection { id: string; name: string; hotelRule: string; compare: string[]; cities: CollectionCity[] }

const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const c = (city: string, country: string, months: number[], anchor: string): CollectionCity => ({ city, country, months, anchor });

export const COLLECTIONS: Collection[] = [
  { id: "christmas_markets", name: "Christmas markets", hotelRule: "Main market within 15 min walk", compare: ["market dates", "walk to market", "average high", "total", "saving"], cities: [
    c("Vienna", "AT", [11, 12], "Rathausplatz market"), c("Prague", "CZ", [11, 12], "Old Town Square market"), c("Strasbourg", "FR", [11, 12], "Place Broglie market"),
    c("Nuremberg", "DE", [11, 12], "Christkindlesmarkt"), c("Cologne", "DE", [11, 12], "Cathedral market"), c("Budapest", "HU", [11, 12], "Vörösmarty Square market"),
    c("Tallinn", "EE", [11, 12], "Town Hall Square market"), c("Copenhagen", "DK", [11, 12], "Tivoli Gardens")] },
  { id: "summer_markets", name: "Summer festivals and markets", hotelRule: "Festival area within 15 min walk or transit", compare: ["festival dates", "beach minutes", "average high", "total"], cities: [
    c("Lisbon", "PT", [6], "Alfama (Santo António)"), c("Barcelona", "ES", [6, 7, 8], "Barceloneta"), c("Edinburgh", "GB", [8], "Royal Mile (Fringe)"),
    c("Copenhagen", "DK", [6, 7, 8], "Nyhavn"), c("Kraków", "PL", [6, 7, 8], "Main Square"), c("Split", "HR", [6, 7, 8], "Riva promenade")] },
  { id: "vineyards", name: "Vineyard weekends", hotelRule: "Winery within 30 min drive, or a stay on the estate", compare: ["harvest dates", "drive to wineries", "estate stay yes or no", "total"], cities: [
    c("Napa", "US", [8, 9, 10], "Downtown Napa"), c("Bordeaux", "FR", [9, 10], "Saint-Émilion"), c("Tuscany (Montalcino)", "IT", [9, 10], "Montalcino"),
    c("Douro Valley", "PT", [9, 10], "Pinhão"), c("Barossa Valley", "AU", [2, 3, 4], "Tanunda"), c("Franschhoek", "ZA", [2, 3, 4], "Wine Tram terminal"),
    c("Mendoza", "AR", [2, 3, 4], "Uco Valley"), c("Bekaa Valley", "LB", [9, 10], "Château Ksara"), c("Batroun", "LB", [5, 6, 9, 10], "IXSIR estate")] },
  { id: "food_trips", name: "Food weekends", hotelRule: "Food market or restaurant street within 15 min walk", compare: ["walk to market", "late dinner area", "total"], cities: [
    c("Mexico City", "MX", ALL, "Coyoacán market"), c("Bologna", "IT", ALL, "Quadrilatero"), c("Lyon", "FR", ALL, "Les Halles Paul Bocuse"),
    c("San Sebastián", "ES", ALL, "Parte Vieja"), c("Tokyo", "JP", ALL, "Tsukiji outer market"), c("Bangkok", "TH", [11, 12, 1, 2, 3], "Yaowarat (Chinatown)"),
    c("Istanbul", "TR", [4, 5, 6, 9, 10, 11], "Kadıköy market"), c("Lima", "PE", ALL, "Miraflores")] },
  { id: "hiking", name: "Hiking", hotelRule: "Trailhead or lift within 15 min", compare: ["trail access minutes", "rain days", "half board", "total"], cities: [
    c("Dolomites", "IT", [6, 7, 8, 9], "Ortisei"), c("Interlaken", "CH", [6, 7, 8, 9], "Grindelwald lifts"), c("Chamonix", "FR", [6, 7, 8, 9], "Aiguille du Midi lift"),
    c("Madeira", "PT", [4, 5, 6, 7, 8, 9, 10], "Pico do Arieiro"), c("High Tatras", "SK", [6, 7, 8, 9], "Štrbské Pleso"), c("Banff", "CA", [6, 7, 8, 9], "Lake Louise"),
    c("El Chaltén (Patagonia)", "AR", [11, 12, 1, 2, 3], "Fitz Roy trailhead"), c("Queenstown", "NZ", [11, 12, 1, 2, 3], "Routeburn Track")] },
  { id: "ski", name: "Ski", hotelRule: "Lift within 10 min", compare: ["snow season dates", "lift minutes", "half board", "total"], cities: [
    c("Zermatt", "CH", [12, 1, 2, 3, 4], "Matterhorn Express"), c("Val Thorens", "FR", [12, 1, 2, 3, 4], "Péclet lift"), c("St. Anton", "AT", [12, 1, 2, 3, 4], "Galzigbahn"),
    c("Niseko", "JP", [12, 1, 2, 3], "Grand Hirafu gondola"), c("Gudauri", "GE", [12, 1, 2, 3], "Gudauri lifts"), c("Faraya", "LB", [12, 1, 2, 3], "Mzaar lifts"),
    c("Bariloche", "AR", [6, 7, 8, 9], "Cerro Catedral"), c("Queenstown", "NZ", [6, 7, 8, 9], "Coronet Peak"), c("Valle Nevado", "CL", [6, 7, 8, 9], "Valle Nevado lifts")] },
  { id: "wellness", name: "Wellness and spa", hotelRule: "Spa on site", compare: ["spa score from reviews", "adults only", "total"], cities: [
    c("Budapest", "HU", ALL, "Széchenyi baths"), c("Baden-Baden", "DE", ALL, "Friedrichsbad"), c("Bali (Ubud)", "ID", [4, 5, 6, 7, 8, 9, 10], "Ubud center"),
    c("Tuscany (Saturnia)", "IT", ALL, "Saturnia hot springs"), c("Dead Sea", "JO", [3, 4, 5, 10, 11], "Dead Sea beach"), c("Pamukkale", "TR", [4, 5, 6, 9, 10], "Travertines")] },
  { id: "tropical", name: "Tropical adventures", hotelRule: "Beachfront or beach under 10 min walk", compare: ["dry season for the dates", "meal plan", "total", "saving"], cities: [
    c("Bali", "ID", [4, 5, 6, 7, 8, 9, 10], "Seminyak beach"), c("Phuket", "TH", [11, 12, 1, 2, 3, 4], "Kata beach"), c("Zanzibar", "TZ", [6, 7, 8, 9, 10, 12, 1, 2], "Nungwi beach"),
    c("Costa Rica (Guanacaste)", "CR", [12, 1, 2, 3, 4], "Tamarindo beach"), c("Maldives", "MV", [11, 12, 1, 2, 3, 4], "Resort island"), c("Mauritius", "MU", [5, 6, 7, 8, 9, 10, 11], "Flic en Flac beach")] },
  { id: "nomad_hubs", name: "Nomad hubs", hotelRule: "Nomad trip type rules", compare: ["price per week", "coworking minutes", "wifi", "time zone"], cities: [
    c("Lisbon", "PT", ALL, "Cais do Sodré"), c("Madeira", "PT", ALL, "Ponta do Sol"), c("Bali (Canggu)", "ID", ALL, "Canggu"),
    c("Mexico City", "MX", ALL, "Roma Norte"), c("Tbilisi", "GE", ALL, "Vake"), c("Bangkok", "TH", ALL, "Ari")] },
];

/** The year at a glance: dated events that open a city in a month (dates confirmed each year before going live). */
export const YEAR_EVENTS: Array<{ month: number; event: string; city: string; country: string; access: "public" | "badge_sellout" | "trade_only" | "invite_only" }> = [
  { month: 1, event: "Winter in Lapland", city: "Rovaniemi", country: "FI", access: "public" },
  { month: 1, event: "CES", city: "Las Vegas", country: "US", access: "trade_only" },
  { month: 2, event: "Carnival", city: "Rio de Janeiro", country: "BR", access: "public" },
  { month: 3, event: "Cherry blossoms", city: "Tokyo", country: "JP", access: "public" },
  { month: 4, event: "Coachella", city: "Indio", country: "US", access: "badge_sellout" },
  { month: 4, event: "Songkran", city: "Bangkok", country: "TH", access: "public" },
  { month: 5, event: "Eurovision", city: "Host city", country: "", access: "badge_sellout" },
  { month: 6, event: "CMA Fest", city: "Nashville", country: "US", access: "public" },
  { month: 7, event: "San Diego Comic-Con", city: "San Diego", country: "US", access: "badge_sellout" },
  { month: 7, event: "July 4th concerts and fireworks", city: "Nashville", country: "US", access: "public" },
  { month: 8, event: "Lollapalooza", city: "Chicago", country: "US", access: "badge_sellout" },
  { month: 8, event: "gamescom", city: "Cologne", country: "DE", access: "public" },
  { month: 8, event: "Great Migration river crossings", city: "Maasai Mara", country: "KE", access: "public" },
  { month: 9, event: "Oktoberfest", city: "Munich", country: "DE", access: "public" },
  { month: 9, event: "Fashion weeks", city: "New York, London, Milan, Paris", country: "", access: "invite_only" },
  { month: 10, event: "Fall colors", city: "Burlington, Vermont", country: "US", access: "public" },
  { month: 11, event: "Yi Peng lanterns", city: "Chiang Mai", country: "TH", access: "public" },
  { month: 12, event: "Christmas markets", city: "Strasbourg", country: "FR", access: "public" },
  { month: 12, event: "Tomorrowland Thailand", city: "Pattaya", country: "TH", access: "badge_sellout" },
  { month: 12, event: "New Year's Eve", city: "Sydney, Dubai, London, Rio", country: "", access: "public" },
];

/** Collections that show on the homepage in this month: 3 or more of their destinations in season. */
export function collectionsForMonth(month: number, min = 3): Array<{ id: string; name: string; cities: string[] }> {
  return COLLECTIONS.map((col) => ({ id: col.id, name: col.name, cities: col.cities.filter((x) => x.months.includes(month)).map((x) => x.city) }))
    .filter((x) => x.cities.length >= min);
}
