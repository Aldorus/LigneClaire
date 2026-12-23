/**
 * Catalogue of curated RSS feeds (multilingual, multi-category) to bootstrap
 * large-scale ingestion. Created without `sourceId` → each source (publisher)
 * is discovered automatically at ingestion.
 *
 * `category` drives the polling cadence (see SCHEDULE_BY_CATEGORY in the script).
 * Some feeds may change/go down: errors are visible per flux
 * in the admin (FluxRun ERROR); just disable the stubborn ones.
 */

export type FeedCategory = 'news' | 'business' | 'tech' | 'science' | 'sports' | 'culture';

export interface FeedSeed {
  name: string;
  url: string;
  lang: string;
  category: FeedCategory;
  /** Cron overriding the category cadence (e.g. staggered Google News queries). */
  schedule?: string;
}

export const FEEDS: FeedSeed[] = [
  // --- World / general (EN) ---
  {
    name: 'BBC News — World (EN)',
    url: 'https://feeds.bbci.co.uk/news/world/rss.xml',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'The Guardian — World (EN)',
    url: 'https://www.theguardian.com/world/rss',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'Al Jazeera — English (EN)',
    url: 'https://www.aljazeera.com/xml/rss/all.xml',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'NYT — World (EN)',
    url: 'https://rss.nytimes.com/services/xml/rss/nyt/World.xml',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'CNN — World (EN)',
    url: 'http://rss.cnn.com/rss/edition_world.rss',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'NPR — News (EN)',
    url: 'https://feeds.npr.org/1001/rss.xml',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'DW — English (EN)',
    url: 'https://rss.dw.com/rdf/rss-en-all',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'Euronews — English (EN)',
    url: 'https://www.euronews.com/rss?level=theme&name=news',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'France 24 — English (EN)',
    url: 'https://www.france24.com/en/rss',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'The Independent — World (EN)',
    url: 'https://www.independent.co.uk/news/world/rss',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'Sky News — World (EN)',
    url: 'https://feeds.skynews.com/feeds/rss/world.xml',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'Time — Top Stories (EN)',
    url: 'https://feeds.feedburner.com/time/topstories',
    lang: 'en',
    category: 'news',
  },
  { name: 'Vox (EN)', url: 'https://www.vox.com/rss/index.xml', lang: 'en', category: 'news' },
  { name: 'Axios (EN)', url: 'https://api.axios.com/feed/', lang: 'en', category: 'news' },
  {
    name: 'Politico (EN)',
    url: 'https://www.politico.com/rss/politicopicks.xml',
    lang: 'en',
    category: 'news',
  },
  { name: 'The Hill (EN)', url: 'https://thehill.com/news/feed/', lang: 'en', category: 'news' },
  {
    name: 'The Conversation — Global (EN)',
    url: 'https://theconversation.com/global/articles.atom',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'ProPublica (EN)',
    url: 'https://www.propublica.org/feeds/propublica/main',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'The Atlantic (EN)',
    url: 'https://www.theatlantic.com/feed/all/',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'Rest of World (EN)',
    url: 'https://restofworld.org/feed/latest/',
    lang: 'en',
    category: 'news',
  },

  // --- France (FR) ---
  {
    name: 'France 24 — À la une (FR)',
    url: 'https://www.france24.com/fr/rss',
    lang: 'fr',
    category: 'news',
  },
  {
    name: 'Le Monde — International (FR)',
    url: 'https://www.lemonde.fr/international/rss_full.xml',
    lang: 'fr',
    category: 'news',
  },
  {
    name: 'Libération — Une (FR)',
    url: 'https://www.liberation.fr/rss/',
    lang: 'fr',
    category: 'news',
  },
  {
    name: 'Franceinfo — Titres (FR)',
    url: 'https://www.francetvinfo.fr/titres.rss',
    lang: 'fr',
    category: 'news',
  },
  {
    name: 'RFI — Monde (FR)',
    url: 'https://www.rfi.fr/fr/monde/rss',
    lang: 'fr',
    category: 'news',
  },
  {
    name: '20 Minutes — Une (FR)',
    url: 'https://www.20minutes.fr/feeds/rss-une.xml',
    lang: 'fr',
    category: 'news',
  },
  {
    name: 'Courrier International (FR)',
    url: 'https://www.courrierinternational.com/feed/all/rss.xml',
    lang: 'fr',
    category: 'news',
  },
  {
    name: "L'Express — À la une (FR)",
    url: 'https://www.lexpress.fr/rss/alaune.xml',
    lang: 'fr',
    category: 'news',
  },
  {
    name: 'Le Figaro — Actualités (FR)',
    url: 'https://www.lefigaro.fr/rss/figaro_actualites.xml',
    lang: 'fr',
    category: 'news',
  },
  {
    name: 'Les Échos — Monde (FR)',
    url: 'https://services.lesechos.fr/rss/les-echos-monde.xml',
    lang: 'fr',
    category: 'business',
  },

  // --- United States (EN) ---
  {
    name: 'NYT — US (EN)',
    url: 'https://rss.nytimes.com/services/xml/rss/nyt/US.xml',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'Washington Post — World (EN)',
    url: 'https://feeds.washingtonpost.com/rss/world',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'NPR — National (EN)',
    url: 'https://feeds.npr.org/1003/rss.xml',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'CNN — US (EN)',
    url: 'http://rss.cnn.com/rss/edition_us.rss',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'USA Today — Top (EN)',
    url: 'https://rssfeeds.usatoday.com/usatoday-newstopstories',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'ABC News — Top (EN)',
    url: 'https://feeds.abcnews.com/abcnews/topstories',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'CBS News — Main (EN)',
    url: 'https://www.cbsnews.com/latest/rss/main',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'NBC News (EN)',
    url: 'https://feeds.nbcnews.com/nbcnews/public/news',
    lang: 'en',
    category: 'news',
  },

  // --- United Kingdom (EN) ---
  {
    name: 'BBC News — UK (EN)',
    url: 'https://feeds.bbci.co.uk/news/uk/rss.xml',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'The Guardian — UK (EN)',
    url: 'https://www.theguardian.com/uk-news/rss',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'The Telegraph — News (EN)',
    url: 'https://www.telegraph.co.uk/news/rss.xml',
    lang: 'en',
    category: 'news',
  },

  // --- Europe / other languages ---
  {
    name: 'Der Spiegel — Schlagzeilen (DE)',
    url: 'https://www.spiegel.de/schlagzeilen/tops/index.rss',
    lang: 'de',
    category: 'news',
  },
  {
    name: 'Tagesschau (DE)',
    url: 'https://www.tagesschau.de/xml/rss2/',
    lang: 'de',
    category: 'news',
  },
  { name: 'Die Zeit (DE)', url: 'https://newsfeed.zeit.de/index', lang: 'de', category: 'news' },
  {
    name: 'El País — Portada (ES)',
    url: 'https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/portada',
    lang: 'es',
    category: 'news',
  },
  {
    name: 'El Mundo — Portada (ES)',
    url: 'https://e00-elmundo.uecdn.es/elmundo/rss/portada.xml',
    lang: 'es',
    category: 'news',
  },
  {
    name: 'ANSA — Ultima ora (IT)',
    url: 'https://www.ansa.it/sito/ansait_rss.xml',
    lang: 'it',
    category: 'news',
  },
  {
    name: 'Corriere della Sera (IT)',
    url: 'https://xml2.corriereobjects.it/rss/homepage.xml',
    lang: 'it',
    category: 'news',
  },
  {
    name: 'NOS Nieuws (NL)',
    url: 'https://feeds.nos.nl/nosnieuwsalgemeen',
    lang: 'nl',
    category: 'news',
  },
  {
    name: 'The Moscow Times (EN)',
    url: 'https://www.themoscowtimes.com/rss/news',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'The Kyiv Independent (EN)',
    url: 'https://kyivindependent.com/feed/',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'CBC — Top Stories (EN)',
    url: 'https://www.cbc.ca/webfeed/rss/rss-topstories',
    lang: 'en',
    category: 'news',
  },

  // --- Middle East / Asia / Africa ---
  {
    name: 'The Times of Israel (EN)',
    url: 'https://www.timesofisrael.com/feed/',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'Al Arabiya — English (EN)',
    url: 'https://english.alarabiya.net/tools/rss',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'The Times of India — Top (EN)',
    url: 'https://timesofindia.indiatimes.com/rssfeedstopstories.cms',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'The Hindu — National (EN)',
    url: 'https://www.thehindu.com/news/national/feeder/default.rss',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'South China Morning Post (EN)',
    url: 'https://www.scmp.com/rss/91/feed',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'The Japan Times (EN)',
    url: 'https://www.japantimes.co.jp/feed/',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'The Straits Times — World (EN)',
    url: 'https://www.straitstimes.com/news/world/rss.xml',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'AllAfrica — Latest (EN)',
    url: 'https://allafrica.com/tools/headlines/rdf/latest/headlines.rdf',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'Daily Maverick (EN)',
    url: 'https://www.dailymaverick.co.za/dmrss/',
    lang: 'en',
    category: 'news',
  },

  // --- Business / economy ---
  {
    name: 'BBC News — Business (EN)',
    url: 'https://feeds.bbci.co.uk/news/business/rss.xml',
    lang: 'en',
    category: 'business',
  },
  {
    name: 'The Guardian — Business (EN)',
    url: 'https://www.theguardian.com/business/rss',
    lang: 'en',
    category: 'business',
  },
  {
    name: 'NYT — Business (EN)',
    url: 'https://rss.nytimes.com/services/xml/rss/nyt/Business.xml',
    lang: 'en',
    category: 'business',
  },
  {
    name: 'MarketWatch — Top Stories (EN)',
    url: 'http://feeds.marketwatch.com/marketwatch/topstories/',
    lang: 'en',
    category: 'business',
  },
  {
    name: 'Financial Times — Home (EN)',
    url: 'https://www.ft.com/rss/home',
    lang: 'en',
    category: 'business',
  },
  {
    name: 'Forbes — Business (EN)',
    url: 'https://www.forbes.com/business/feed/',
    lang: 'en',
    category: 'business',
  },
  {
    name: 'Business Insider (EN)',
    url: 'https://www.businessinsider.com/rss',
    lang: 'en',
    category: 'business',
  },
  {
    name: 'CNBC — Top News (EN)',
    url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100003114',
    lang: 'en',
    category: 'business',
  },

  // --- Tech ---
  {
    name: 'Ars Technica (EN, tech)',
    url: 'https://feeds.arstechnica.com/arstechnica/index',
    lang: 'en',
    category: 'tech',
  },
  {
    name: 'Hacker News — Front page (EN, tech)',
    url: 'https://hnrss.org/frontpage',
    lang: 'en',
    category: 'tech',
  },
  {
    name: 'The Verge (EN, tech)',
    url: 'https://www.theverge.com/rss/index.xml',
    lang: 'en',
    category: 'tech',
  },
  { name: 'Wired (EN, tech)', url: 'https://www.wired.com/feed/rss', lang: 'en', category: 'tech' },
  {
    name: 'TechCrunch (EN, tech)',
    url: 'https://techcrunch.com/feed/',
    lang: 'en',
    category: 'tech',
  },
  {
    name: 'Engadget (EN, tech)',
    url: 'https://www.engadget.com/rss.xml',
    lang: 'en',
    category: 'tech',
  },
  {
    name: 'MIT Technology Review (EN, tech)',
    url: 'https://www.technologyreview.com/feed/',
    lang: 'en',
    category: 'tech',
  },
  { name: 'Lobsters (EN, tech)', url: 'https://lobste.rs/rss', lang: 'en', category: 'tech' },
  {
    name: 'BBC News — Technology (EN)',
    url: 'https://feeds.bbci.co.uk/news/technology/rss.xml',
    lang: 'en',
    category: 'tech',
  },
  {
    name: 'The Guardian — Technology (EN)',
    url: 'https://www.theguardian.com/technology/rss',
    lang: 'en',
    category: 'tech',
  },
  {
    name: 'Slashdot (EN, tech)',
    url: 'https://rss.slashdot.org/Slashdot/slashdotMain',
    lang: 'en',
    category: 'tech',
  },
  { name: '9to5Mac (EN, tech)', url: 'https://9to5mac.com/feed/', lang: 'en', category: 'tech' },
  {
    name: 'Android Police (EN, tech)',
    url: 'https://www.androidpolice.com/feed/',
    lang: 'en',
    category: 'tech',
  },
  {
    name: 'NYT — Technology (EN)',
    url: 'https://rss.nytimes.com/services/xml/rss/nyt/Technology.xml',
    lang: 'en',
    category: 'tech',
  },

  // --- Science / space / health / environment ---
  {
    name: 'BBC News — Science & Environment (EN)',
    url: 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml',
    lang: 'en',
    category: 'science',
  },
  {
    name: 'The Guardian — Science (EN)',
    url: 'https://www.theguardian.com/science/rss',
    lang: 'en',
    category: 'science',
  },
  {
    name: 'NYT — Science (EN)',
    url: 'https://rss.nytimes.com/services/xml/rss/nyt/Science.xml',
    lang: 'en',
    category: 'science',
  },
  {
    name: 'Nature (EN)',
    url: 'https://www.nature.com/nature.rss',
    lang: 'en',
    category: 'science',
  },
  {
    name: 'ScienceDaily (EN)',
    url: 'https://www.sciencedaily.com/rss/all.xml',
    lang: 'en',
    category: 'science',
  },
  {
    name: 'Scientific American (EN)',
    url: 'http://rss.sciam.com/ScientificAmerican-Global',
    lang: 'en',
    category: 'science',
  },
  { name: 'Phys.org (EN)', url: 'https://phys.org/rss-feed/', lang: 'en', category: 'science' },
  {
    name: 'NASA — Breaking News (EN)',
    url: 'https://www.nasa.gov/rss/dyn/breaking_news.rss',
    lang: 'en',
    category: 'science',
  },
  {
    name: 'Space.com (EN)',
    url: 'https://www.space.com/feeds/all',
    lang: 'en',
    category: 'science',
  },
  {
    name: 'The Guardian — Environment (EN)',
    url: 'https://www.theguardian.com/environment/rss',
    lang: 'en',
    category: 'science',
  },
  {
    name: 'NYT — Health (EN)',
    url: 'https://rss.nytimes.com/services/xml/rss/nyt/Health.xml',
    lang: 'en',
    category: 'science',
  },
  {
    name: 'STAT News (EN)',
    url: 'https://www.statnews.com/feed/',
    lang: 'en',
    category: 'science',
  },

  // --- Sports ---
  {
    name: 'BBC Sport (EN)',
    url: 'https://feeds.bbci.co.uk/sport/rss.xml',
    lang: 'en',
    category: 'sports',
  },
  {
    name: 'The Guardian — Football (EN)',
    url: 'https://www.theguardian.com/football/rss',
    lang: 'en',
    category: 'sports',
  },
  {
    name: 'ESPN — Top News (EN)',
    url: 'https://www.espn.com/espn/rss/news',
    lang: 'en',
    category: 'sports',
  },
  {
    name: 'Sky Sports — News (EN)',
    url: 'https://www.skysports.com/rss/12040',
    lang: 'en',
    category: 'sports',
  },
  {
    name: "L'Équipe — Actu (FR)",
    url: 'https://dwh.lequipe.fr/api/edito/rss?path=/',
    lang: 'fr',
    category: 'sports',
  },
  {
    name: 'NYT — Sports (EN)',
    url: 'https://rss.nytimes.com/services/xml/rss/nyt/Sports.xml',
    lang: 'en',
    category: 'sports',
  },

  // --- Culture / entertainment ---
  {
    name: 'BBC News — Entertainment & Arts (EN)',
    url: 'https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml',
    lang: 'en',
    category: 'culture',
  },
  {
    name: 'The Guardian — Culture (EN)',
    url: 'https://www.theguardian.com/culture/rss',
    lang: 'en',
    category: 'culture',
  },
  {
    name: 'NYT — Arts (EN)',
    url: 'https://rss.nytimes.com/services/xml/rss/nyt/Arts.xml',
    lang: 'en',
    category: 'culture',
  },
  { name: 'Variety (EN)', url: 'https://variety.com/feed/', lang: 'en', category: 'culture' },
  {
    name: 'Pitchfork — News (EN)',
    url: 'https://pitchfork.com/rss/news/',
    lang: 'en',
    category: 'culture',
  },
  {
    name: 'Rolling Stone (EN)',
    url: 'https://www.rollingstone.com/feed/',
    lang: 'en',
    category: 'culture',
  },
  // --- Canada (FR + EN equally) — refocus of 2026-10-20, enabled by the migration
  //     `20261020190000_canada_feeds` (the fluxes above are disabled there). ---
  {
    name: 'Radio-Canada — À la une',
    url: 'https://ici.radio-canada.ca/rss/4159',
    lang: 'fr',
    category: 'news',
  },
  {
    name: 'Radio-Canada — Info en continu',
    url: 'https://ici.radio-canada.ca/rss/1000524',
    lang: 'fr',
    category: 'news',
  },
  {
    name: 'Radio-Canada — Politique',
    url: 'https://ici.radio-canada.ca/rss/771',
    lang: 'fr',
    category: 'news',
  },
  {
    name: 'Radio-Canada — Économie',
    url: 'https://ici.radio-canada.ca/rss/5717',
    lang: 'fr',
    category: 'business',
  },
  {
    name: 'Radio-Canada — International',
    url: 'https://ici.radio-canada.ca/rss/96',
    lang: 'fr',
    category: 'news',
  },
  {
    name: 'Radio-Canada — Sports',
    url: 'https://ici.radio-canada.ca/rss/1000057',
    lang: 'fr',
    category: 'sports',
  },
  {
    name: 'Radio-Canada — Arts',
    url: 'https://ici.radio-canada.ca/rss/4175',
    lang: 'fr',
    category: 'culture',
  },
  {
    // La Presse / Le Devoir block datacenter IPs (403): Google News query per site/section.
    // Google News rate-limits datacenter IPs (429): these fluxes run every 2-4 h (the
    // query already covers the last 24 h) on staggered minutes, never in a burst.
    name: 'La Presse — Actualités',
    url: 'https://news.google.com/rss/search?q=site:lapresse.ca/actualites+when:1d&hl=fr-CA&gl=CA&ceid=CA:fr',
    lang: 'fr',
    category: 'news',
    schedule: '7 */2 * * *',
  },
  {
    name: 'La Presse — International',
    url: 'https://news.google.com/rss/search?q=site:lapresse.ca/international+when:1d&hl=fr-CA&gl=CA&ceid=CA:fr',
    lang: 'fr',
    category: 'news',
    schedule: '22 */2 * * *',
  },
  {
    name: 'La Presse — Affaires',
    url: 'https://news.google.com/rss/search?q=site:lapresse.ca/affaires+when:1d&hl=fr-CA&gl=CA&ceid=CA:fr',
    lang: 'fr',
    category: 'business',
    schedule: '22 1-23/2 * * *',
  },
  {
    name: 'La Presse — Sports',
    url: 'https://news.google.com/rss/search?q=site:lapresse.ca/sports+when:1d&hl=fr-CA&gl=CA&ceid=CA:fr',
    lang: 'fr',
    category: 'sports',
    schedule: '37 1-23/4 * * *',
  },
  {
    name: 'La Presse — Arts',
    url: 'https://news.google.com/rss/search?q=site:lapresse.ca/arts+when:1d&hl=fr-CA&gl=CA&ceid=CA:fr',
    lang: 'fr',
    category: 'culture',
    schedule: '52 3-23/4 * * *',
  },
  {
    name: 'Le Devoir — Manchettes',
    url: 'https://news.google.com/rss/search?q=site:ledevoir.com+when:1d&hl=fr-CA&gl=CA&ceid=CA:fr',
    lang: 'fr',
    category: 'news',
    schedule: '37 */2 * * *',
  },
  {
    name: 'Le Devoir — Politique',
    url: 'https://news.google.com/rss/search?q=site:ledevoir.com/politique+when:1d&hl=fr-CA&gl=CA&ceid=CA:fr',
    lang: 'fr',
    category: 'news',
    schedule: '52 */2 * * *',
  },
  {
    name: 'Le Journal de Montréal',
    url: 'https://www.journaldemontreal.com/rss.xml',
    lang: 'fr',
    category: 'news',
  },
  {
    name: 'Le Journal de Québec',
    url: 'https://www.journaldequebec.com/rss.xml',
    lang: 'fr',
    category: 'news',
  },
  {
    name: "L'actualité",
    url: 'https://lactualite.com/feed/',
    lang: 'fr',
    category: 'culture',
  },
  {
    name: 'CBC — Canada',
    url: 'https://www.cbc.ca/webfeed/rss/rss-canada',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'CBC — Politics',
    url: 'https://www.cbc.ca/webfeed/rss/rss-politics',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'CBC — Business',
    url: 'https://www.cbc.ca/webfeed/rss/rss-business',
    lang: 'en',
    category: 'business',
  },
  {
    name: 'CBC — World',
    url: 'https://www.cbc.ca/webfeed/rss/rss-world',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'CBC — Sports',
    url: 'https://www.cbc.ca/webfeed/rss/rss-sports',
    lang: 'en',
    category: 'sports',
  },
  {
    name: 'CBC — Technology & Science',
    url: 'https://www.cbc.ca/webfeed/rss/rss-technology',
    lang: 'en',
    category: 'tech',
  },
  {
    name: 'CBC — Arts',
    url: 'https://www.cbc.ca/webfeed/rss/rss-arts',
    lang: 'en',
    category: 'culture',
  },
  {
    name: 'CBC — Health',
    url: 'https://www.cbc.ca/webfeed/rss/rss-health',
    lang: 'en',
    category: 'science',
  },
  {
    name: 'Global News',
    url: 'https://globalnews.ca/feed/',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'Global News — Canada',
    url: 'https://globalnews.ca/canada/feed/',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'Global News — Politics',
    url: 'https://globalnews.ca/politics/feed/',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'The Globe and Mail — Canada',
    url: 'https://www.theglobeandmail.com/arc/outboundfeeds/rss/category/canada/',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'The Globe and Mail — Politics',
    url: 'https://www.theglobeandmail.com/arc/outboundfeeds/rss/category/politics/',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'The Globe and Mail — Business',
    url: 'https://www.theglobeandmail.com/arc/outboundfeeds/rss/category/business/',
    lang: 'en',
    category: 'business',
  },
  {
    name: 'The Globe and Mail — World',
    url: 'https://www.theglobeandmail.com/arc/outboundfeeds/rss/category/world/',
    lang: 'en',
    category: 'news',
  },
  {
    name: 'National Post',
    // Native RSS removed by the publisher (HTML homepage + robots.txt disallow): Google News query.
    url: 'https://news.google.com/rss/search?q=site:nationalpost.com+when:1d&hl=en-CA&gl=CA&ceid=CA:en',
    lang: 'en',
    category: 'news',
    schedule: '7 1-23/2 * * *',
  },
];

/** Polling cadence (cron) per category. */
export const SCHEDULE_BY_CATEGORY: Record<FeedCategory, string> = {
  news: '*/30 * * * *',
  business: '0 * * * *',
  tech: '0 */2 * * *',
  science: '0 */3 * * *',
  sports: '0 */2 * * *',
  culture: '0 */3 * * *',
};
