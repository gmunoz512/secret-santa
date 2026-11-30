// The hand-picked Amazon gift catalog behind the Gift Guide (/gifts).
//
// Every product is a real Amazon.com listing, checked by ASIN on 30 Nov 2026.
// Prices are approximate (what the listing showed when it was picked) and are
// always shown with "~" and "price may change".
// Photos: Amazon's affiliate image links for the ASIN, hotlinked, never copied
// (see productImages() in amazon.ts). Where Amazon's image for an ASIN is
// missing or wrong, `brandImage` points at the brand's own product photo
// (checked 30 Nov 2026), also hotlinked.
// When Amazon's Creators API / PA-API is connected, a live ProductSource
// replaces this list (see productSource.ts) and prices come from Amazon.

export type CategoryId =
  | "trending"
  | "new"
  | "wish-of-the-week"
  | "stocking"
  | "her"
  | "him"
  | "kids"
  | "home"
  | "tech"
  | "treats"
  | "games"
  | "fitness"
  | "cozy"
  | "hometech"
  | "kitchen"
  | "outdoors"
  | "selfcare";

export type TierId = "under25" | "25to50" | "50to100" | "over100";

export type Product = {
  asin: string;
  name: string;
  brand: string;
  /** Approximate US price in dollars; null when the buyer picks the amount. */
  price: number | null;
  categories: Exclude<CategoryId, "wish-of-the-week">[];
  /** Extra search words (what it is, who it's for). */
  keywords: string;
  /** One line used when the product is the Wish of the Week. */
  pitch?: string;
  /** The brand's official product photo, used when Amazon's image for this ASIN doesn't work. */
  brandImage?: string;
};

export const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: "trending", label: "Trending Gifts" },
  { id: "new", label: "New Arrivals" },
  { id: "wish-of-the-week", label: "Wish of the Week" },
  { id: "stocking", label: "Stocking Stuffers" },
  { id: "her", label: "For Her" },
  { id: "him", label: "For Him" },
  { id: "kids", label: "Kids" },
  { id: "home", label: "Home & Kitchen" },
  { id: "tech", label: "Tech" },
  { id: "treats", label: "Treats & Game Night" },
  { id: "games", label: "Games" },
  { id: "fitness", label: "Fitness" },
  { id: "cozy", label: "Candles & Cozy" },
  { id: "hometech", label: "Home Tech" },
  { id: "kitchen", label: "Kitchen & Coffee" },
  { id: "outdoors", label: "Outdoors" },
  { id: "selfcare", label: "Self-Care" },
];

export const GUIDES: { id: TierId; label: string; image: string; blurb: string }[] = [
  { id: "under25", label: "$25 & Under", image: "/img/guide-under25.webp", blurb: "Small, useful, a little personal" },
  { id: "25to50", label: "$25 to $50", image: "/img/guide-25to50.webp", blurb: "The office-exchange sweet spot" },
  { id: "50to100", label: "$50 to $100", image: "/img/guide-50to100.webp", blurb: "Something they'd love but wouldn't buy" },
  { id: "over100", label: "$100 & Over", image: "/img/guide-over100.webp", blurb: "Go big for the people closest to you" },
];

/** Which budget guide a price falls in. Edges belong to the cheaper guide ($25 is "$25 & Under"). */
export function tierOf(price: number | null): TierId | null {
  if (price === null) return null;
  if (price <= 25) return "under25";
  if (price <= 50) return "25to50";
  if (price < 100) return "50to100";
  return "over100";
}

export const PRODUCTS: Product[] = [
  // Tech
  { asin: "B0D1XD1ZV3", name: "AirPods Pro 2 with noise cancellation", brand: "Apple", price: 249, categories: ["tech", "trending"], keywords: "earbuds headphones wireless music noise cancelling", pitch: "The upgrade everyone mentions and nobody buys for themselves." },
  { asin: "B0DGHMNQ5Z", name: "AirPods 4", brand: "Apple", price: 129, categories: ["tech", "new"], keywords: "earbuds headphones wireless music" },
  { asin: "B0D54JZTHY", name: "AirTag, 4 pack", brand: "Apple", price: 95, categories: ["tech", "new"], keywords: "tracker keys luggage travel" },
  { asin: "B0CCZ26B5V", name: "QuietComfort noise cancelling headphones", brand: "Bose", price: 349, categories: ["tech", "him"], keywords: "headphones over-ear wireless travel music" },
  { asin: "B09XS7JWHH", name: "WH-1000XM5 noise cancelling headphones", brand: "Sony", price: 399, categories: ["tech"], keywords: "headphones over-ear wireless travel music" },
  { asin: "B09GJVTRNZ", name: "Flip 6 portable waterproof speaker", brand: "JBL", price: 90, categories: ["tech", "him"], keywords: "bluetooth speaker music outdoors" },
  { asin: "B0CFPJYX7P", name: "Kindle Paperwhite (16 GB, 2024)", brand: "Amazon Kindle", price: 160, categories: ["tech", "her", "new"], keywords: "ereader books reading" },
  { asin: "B0CNV9F72P", name: "Kindle (16 GB, 2024)", brand: "Amazon Kindle", price: 110, categories: ["tech", "new"], keywords: "ereader books reading" },
  { asin: "B09B8V1LZ3", name: "Echo Dot (5th gen) smart speaker", brand: "Amazon Echo", price: 50, categories: ["tech", "home", "hometech"], keywords: "alexa smart speaker music" },
  { asin: "B0BP9SNVH9", name: "Fire TV Stick 4K Max", brand: "Amazon Fire TV", price: 45, categories: ["tech", "hometech"], keywords: "streaming tv movies" },
  { asin: "B0BWP15J1P", name: "Instax Mini 12 instant camera, Blossom Pink", brand: "Fujifilm Instax", price: 80, categories: ["tech", "her", "kids"], keywords: "camera instant photos polaroid" },
  { asin: "B00EB4ADQW", name: "Instax Mini film, twin pack (20 photos)", brand: "Fujifilm Instax", price: 16, categories: ["stocking"], keywords: "camera film instant photos" },
  { asin: "B07NQRM6ML", name: "Ember Mug 2, temperature control smart mug (10 oz)", brand: "Ember", price: 130, categories: ["tech", "home", "kitchen"], keywords: "coffee tea mug heated", brandImage: "https://ember.com/cdn/shop/files/Ember_Ortho_F_Black.png?v=1788104822&width=600" },
  { asin: "B0DV7JN7ZD", name: "Theragun Mini (3rd gen) massage gun", brand: "Therabody", price: 155, categories: ["tech", "new", "him", "fitness"], keywords: "massage recovery fitness wellness", brandImage: "https://www.therabody.com/cdn/shop/files/Mini-Gen-3-Black-PLP-Thumbnail-1.png?v=1741752124&width=600" },
  { asin: "B06ZXWVZ3X", name: "Rocketbook Core reusable smart notebook, Executive", brand: "Rocketbook", price: 26, categories: ["tech", "him"], keywords: "notebook reusable office" },

  // Home & kitchen
  { asin: "B00FLYWNYQ", name: "Instant Pot Duo 7-in-1 pressure cooker (6 qt)", brand: "Instant Pot", price: 60, categories: ["home", "trending", "kitchen"], keywords: "kitchen cooking pressure cooker" },
  { asin: "B07FDJMC9Q", name: "Ninja Air Fryer AF101 (4 qt)", brand: "Ninja", price: 80, categories: ["home", "trending", "kitchen"], keywords: "kitchen cooking air fryer" },
  { asin: "B00006JSUA", name: "Lodge cast iron skillet (10.25 in)", brand: "Lodge", price: 20, categories: ["home", "him", "kitchen"], keywords: "kitchen cooking pan cast iron" },
  { asin: "B005ABX0NS", name: "CozyChic throw blanket, Cream", brand: "Barefoot Dreams", price: 125, categories: ["home", "her", "cozy"], keywords: "blanket throw cozy soft", brandImage: "https://cdn.shopify.com/s/files/1/0270/6977/5965/files/B503_Cream_1_W.jpg?v=1752173628&width=600" },
  { asin: "B0F3DPXQP1", name: "Balsam & Cedar large jar candle (22 oz)", brand: "Yankee Candle", price: 25, categories: ["home", "her", "new", "cozy"], keywords: "candle scented christmas pine" },
  { asin: "B08HW1L75J", name: "LEGO Botanicals Flower Bouquet (10280)", brand: "LEGO", price: 60, categories: ["home", "her", "trending"], keywords: "lego flowers building adults", pitch: "Flowers that never wilt, and two relaxing evenings of building." },

  // Drinkware & everyday carry
  { asin: "B0CJZMP7L1", name: "Quencher H2.0 tumbler (30 oz)", brand: "Stanley", price: 35, categories: ["her", "trending"], keywords: "tumbler water bottle cup" },
  { asin: "B085DTZQNZ", name: "FreeSip insulated water bottle (24 oz)", brand: "Owala", price: 28, categories: ["her", "kids", "trending"], keywords: "water bottle insulated" },
  { asin: "B073WJMKHN", name: "Rambler tumbler with MagSlider lid (20 oz)", brand: "YETI", price: 35, categories: ["him"], keywords: "tumbler coffee travel mug", brandImage: "https://cdn.shopify.com/s/files/1/0236/0328/2000/products/Drinkware_Tumbler_20oz_Black_Studio_PrimaryB.png?v=1690516364&width=600" },
  { asin: "B002G9UDYG", name: "Knit cuffed beanie (A18)", brand: "Carhartt", price: 20, categories: ["him", "stocking", "trending"], keywords: "hat beanie winter" },
  { asin: "B00004YVB2", name: "Classic SD Swiss Army pocket knife", brand: "Victorinox", price: 23, categories: ["him", "stocking"], keywords: "pocket knife tool keychain", brandImage: "https://imageengine.victorinox.com/transform/d391e6ed-e58b-4081-896e-046d554293a4/SAK_0-6223_S1?imgeng=/w_600" },
  { asin: "B006QF3TW4", name: "LifeStraw personal water filter", brand: "LifeStraw", price: 15, categories: ["him", "stocking", "outdoors"], keywords: "camping hiking outdoors travel" },
  { asin: "8883701127", name: "Classic notebook, large, ruled, hard cover", brand: "Moleskine", price: 22, categories: ["her", "stocking"], keywords: "notebook journal writing" },

  // Beauty & self-care
  { asin: "B07XXPHQZK", name: "Lip Sleeping Mask", brand: "LANEIGE", price: 24, categories: ["her", "stocking", "trending", "selfcare"], keywords: "lip balm beauty skincare" },
  { asin: "B00VK5SG46", name: "Classics gift set, 6 products in a tin", brand: "Burt's Bees", price: 18, categories: ["her", "stocking", "selfcare"], keywords: "lip balm hand cream beauty gift set" },
  { asin: "B08MC67CSY", name: "Timeless Minis travel-size gift set", brand: "Burt's Bees", price: 14, categories: ["stocking", "selfcare"], keywords: "lip balm beauty travel gift set" },

  // Books
  { asin: "0735211299", name: "Atomic Habits by James Clear (hardcover)", brand: "Books", price: 18, categories: ["him", "her", "stocking"], keywords: "book reading self improvement" },
  { asin: "0399226907", name: "The Very Hungry Caterpillar by Eric Carle (board book)", brand: "Books", price: 7, categories: ["kids", "stocking"], keywords: "book baby toddler reading" },

  // Kids
  { asin: "B000CBSNKQ", name: "Magna-Tiles Classic 32-piece set", brand: "Magna-Tiles", price: 50, categories: ["kids", "trending"], keywords: "toy building magnetic tiles" },
  { asin: "B00NHQFA1I", name: "LEGO Classic Medium Creative Brick Box (10696)", brand: "LEGO", price: 21, categories: ["kids"], keywords: "lego toy building bricks" },
  { asin: "B00008BFZH", name: "Snap Circuits Jr. SC-100 electronics kit", brand: "Snap Circuits", price: 30, categories: ["kids"], keywords: "stem science electronics toy" },
  { asin: "B00CI6J5JQ", name: "Inspiration Art Case, 140 pieces", brand: "Crayola", price: 25, categories: ["kids"], keywords: "art crayons markers drawing" },
  { asin: "B00JM5GW10", name: "Play-Doh modeling compound, 10 pack", brand: "Play-Doh", price: 10, categories: ["kids", "stocking"], keywords: "toy clay toddler" },

  // Treats & game night
  { asin: "B00U26V4VQ", name: "CATAN board game", brand: "CATAN", price: 45, categories: ["treats", "him", "games"], keywords: "board game family strategy" },
  { asin: "B014Q1XX9S", name: "Codenames party game", brand: "Czech Games", price: 20, categories: ["treats", "trending", "games"], keywords: "board game party word game" },
  { asin: "B010TQY7A8", name: "Exploding Kittens card game", brand: "Exploding Kittens", price: 20, categories: ["treats", "kids", "stocking", "games"], keywords: "card game party family" },
  { asin: "B004S8F7QM", name: "Cards Against Humanity", brand: "Cards Against Humanity", price: 29, categories: ["treats", "games"], keywords: "card game party adults" },
  { asin: "B01MRG7T0D", name: "What Do You Meme? party game", brand: "What Do You Meme", price: 30, categories: ["treats", "games"], keywords: "card game party adults" },
  { asin: "B00004TZY8", name: "UNO card game", brand: "Mattel Games", price: 7, categories: ["treats", "kids", "stocking", "games"], keywords: "card game family classic" },
  { asin: "B015OBXFMO", name: "LINDOR assorted chocolate truffles (21.2 oz)", brand: "Lindt", price: 22, categories: ["treats", "stocking"], keywords: "chocolate candy sweets" },
  { asin: "B06WVJG2SR", name: "Premium assorted chocolate squares (4.85 oz)", brand: "Ghirardelli", price: 8, categories: ["treats", "stocking"], keywords: "chocolate candy sweets" },
  { asin: "B0091JKW4A", name: "Amazon.com gift card in a holiday gift box", brand: "Amazon", price: null, categories: ["treats"], keywords: "gift card voucher any amount" },

  // Games (added 30 Nov 2026)
  { asin: "B0F8PKN4B7", name: "Ticket to Ride board game (2025 edition)", brand: "Days of Wonder", price: 24.98, categories: ["games", "treats"], keywords: "board game family strategy trains" },
  { asin: "B00IZEUFIA", name: "Splendor board game", brand: "Space Cowboys", price: 24.99, categories: ["games", "treats"], keywords: "board game strategy family gems" },
  { asin: "B01F46RPS4", name: "King of Tokyo board game (new edition)", brand: "IELLO", price: 44.99, categories: ["games", "kids"], keywords: "board game dice monsters family" },
  { asin: "B001SN8GF4", name: "Telestrations party game, 8 players", brand: "USAOPOLY", price: 31.99, categories: ["games", "treats"], keywords: "party game drawing telephone family" },
  { asin: "B084D2XQ9F", name: "Hues and Cues color guessing game", brand: "USAOPOLY", price: 24.97, categories: ["games", "treats"], keywords: "party game colors family guessing" },
  { asin: "B0FB6MQ3WB", name: "Just One cooperative word game", brand: "Asmodee", price: 24.99, categories: ["games", "treats"], keywords: "party game word cooperative family" },
  { asin: "B000GBA60W", name: "Jenga classic wooden block game", brand: "Hasbro Gaming", price: 19.99, categories: ["games", "kids", "stocking"], keywords: "stacking tower party game family" },
  { asin: "B09D44JH4S", name: "Scrabble classic board game", brand: "Hasbro Gaming", price: 21.92, categories: ["games"], keywords: "board game word crossword family" },
  { asin: "B07XPSBCPD", name: "Azul: Summer Pavilion board game", brand: "Asmodee", price: 35.99, categories: ["games"], keywords: "board game tile strategy family" },
  { asin: "B0FWR6GJ46", name: "Taco vs Burrito card game, collector's tin", brand: "Taco vs Burrito", price: 23.26, categories: ["games", "kids", "stocking"], keywords: "card game family kids strategy" },
  { asin: "B0F66GQLHH", name: "Mario Kart World (Nintendo Switch 2)", brand: "Nintendo", price: 79, categories: ["games", "kids", "new"], keywords: "video game switch racing family" },
  { asin: "B06XY881H4", name: "Connect 4 classic game", brand: "Hasbro Gaming", price: 11.24, categories: ["games", "kids", "stocking"], keywords: "board game kids classic family" },

  // Fitness & working out (added 30 Nov 2026)
  { asin: "B0CC62ZG1M", name: "Fitbit Charge 6 fitness and health tracker", brand: "Fitbit", price: 99.95, categories: ["fitness", "tech"], keywords: "fitness tracker watch heart rate workout running" },
  { asin: "B0B5F9SZW7", name: "Fitbit Inspire 3 fitness tracker", brand: "Fitbit", price: 68.95, categories: ["fitness"], keywords: "fitness tracker steps sleep workout" },
  { asin: "B0FRNG2N5H", name: "SelectTech 552 adjustable dumbbells (pair)", brand: "Bowflex", price: 328.98, categories: ["fitness", "him"], keywords: "dumbbells weights strength home gym workout" },
  { asin: "B07XYYBHFK", name: "Yoga Essentials block", brand: "Gaiam", price: 11.04, categories: ["fitness", "stocking"], keywords: "yoga block stretching pilates workout" },
  { asin: "B081SNT8JL", name: "Radian insulated stainless shaker bottle (26 oz)", brand: "BlenderBottle", price: 27.99, categories: ["fitness"], keywords: "protein shaker bottle gym workout" },
  { asin: "B01LP0U5X0", name: "Extra thick exercise yoga mat with strap", brand: "Amazon Basics", price: 19.09, categories: ["fitness", "stocking"], keywords: "yoga mat exercise pilates workout" },
  { asin: "B07H9P7QYC", name: "Thick yoga mat with carrying strap", brand: "Gaiam", price: 21.23, categories: ["fitness", "her"], keywords: "yoga mat pilates exercise workout" },
  { asin: "B0040EGNIU", name: "GRID 1.0 foam roller (13 in)", brand: "TriggerPoint", price: 20.87, categories: ["fitness"], keywords: "foam roller recovery massage running workout" },
  { asin: "B0BS1T9J4Y", name: "Forerunner 265 GPS running smartwatch", brand: "Garmin", price: 299.99, categories: ["fitness", "tech", "him"], keywords: "running watch gps fitness smartwatch" },
  { asin: "B07YXM6XTF", name: "Wide Mouth insulated water bottle (40 oz)", brand: "Hydro Flask", price: 24.72, categories: ["fitness"], keywords: "water bottle gym hiking insulated" },

  // Candles & cozy (added 30 Nov 2026)
  { asin: "B000KOHG9Y", name: "Fireside crackling-wick candle (9.7 oz)", brand: "WoodWick", price: 16.87, categories: ["cozy", "stocking"], keywords: "candle scented crackling wood wick cozy" },
  { asin: "B09RVLXDFN", name: "Amethyst & Amber crackling-wick candle (21.5 oz)", brand: "WoodWick", price: 29.95, categories: ["cozy", "her"], keywords: "candle scented crackling wood wick cozy" },
  { asin: "B088S88SD4", name: "State-inspired soy candle (13.75 oz)", brand: "Homesick", price: 29.95, categories: ["cozy", "her"], keywords: "candle scented soy home state cozy" },
  { asin: "B007PKLYW6", name: "Moso Bamboo large jar candle", brand: "Voluspa", price: 38.0, categories: ["cozy", "her"], keywords: "candle scented luxury cozy" },
  { asin: "B0BXPVGKN9", name: "Silver Birch Peppercorn candle (18 oz)", brand: "Voluspa", price: 35.08, categories: ["cozy"], keywords: "candle scented coconut wax luxury cozy" },
  { asin: "B0F3DRYY1N", name: "Sparkling Cinnamon large jar candle (22 oz)", brand: "Yankee Candle", price: 14.99, categories: ["cozy", "stocking"], keywords: "candle scented holiday cinnamon cozy" },
  { asin: "B00BG5UWJ2", name: "2-in-1 candle and wax melt warmer", brand: "Candle Warmers Etc", price: 17.95, categories: ["cozy", "home"], keywords: "candle warmer wax melts flameless cozy" },
  { asin: "B0G3KSZQNJ", name: "Women's Scuffette II slippers", brand: "UGG", price: 99.95, categories: ["cozy", "her"], keywords: "slippers sheepskin cozy women" },
  { asin: "B0DZKWLQB5", name: "Royal Luxe heated blanket (twin)", brand: "Sunbeam", price: 38.94, categories: ["cozy", "home"], keywords: "electric heated blanket warm cozy" },
  { asin: "B00Y2CQRZY", name: "Essential oil diffuser with color lights (100 ml)", brand: "URPOWER", price: 11.19, categories: ["cozy", "home"], keywords: "aromatherapy diffuser humidifier relaxing" },

  // Home tech & smart home (added 30 Nov 2026)
  { asin: "B09B2SBHQK", name: "Echo Show 5 smart display", brand: "Amazon", price: 54.99, categories: ["hometech", "tech"], keywords: "alexa smart display smart home clock" },
  { asin: "B08R59YH7W", name: "Cam v3 indoor/outdoor security camera", brand: "WYZE", price: 24.68, categories: ["hometech", "tech"], keywords: "security camera smart home night vision" },
  { asin: "B0B14C719T", name: "Kasa smart plug slim with energy monitoring, 4 pack", brand: "TP-Link", price: 28.49, categories: ["hometech"], keywords: "smart plug alexa google home automation" },
  { asin: "B0FNC2ZKDT", name: "Hue White & Color Ambiance A19 smart bulb", brand: "Philips Hue", price: 34.97, categories: ["hometech", "stocking"], keywords: "smart bulb color light alexa" },
  { asin: "B0FMGR8TGB", name: "Hue Essential starter kit (bridge + 4 bulbs)", brand: "Philips Hue", price: 97.99, categories: ["hometech"], keywords: "smart lights bulbs color home automation" },
  { asin: "B0F3BC8661", name: "Blink Mini 2K+ indoor security camera", brand: "Blink", price: 15.99, categories: ["hometech", "stocking"], keywords: "security camera pet camera smart home" },
  { asin: "B0G2D1R15Q", name: "Battery Doorbell 2K video doorbell", brand: "Ring", price: 38.99, categories: ["hometech"], keywords: "video doorbell security smart home" },
  { asin: "B0DXY833HV", name: "Streaming Stick Plus 4K with voice remote", brand: "Roku", price: 34.0, categories: ["hometech", "tech"], keywords: "streaming tv 4k roku" },
  { asin: "B0CF54FWFL", name: "MagGo foldable 3-in-1 wireless charging station", brand: "Anker", price: 65.99, categories: ["hometech", "tech"], keywords: "wireless charger magsafe iphone airpods watch" },
  { asin: "B0CTNTFBNX", name: "Go 4 portable Bluetooth speaker", brand: "JBL", price: 31.95, categories: ["hometech", "stocking"], keywords: "bluetooth speaker portable music" },
  { asin: "B0DMQ1QMVV", name: "Echo Studio smart speaker with Dolby Atmos", brand: "Amazon", price: 159.99, categories: ["hometech", "tech"], keywords: "alexa smart speaker music home" },

  // Kitchen & coffee (added 30 Nov 2026)
  { asin: "B0D972RLJP", name: "AeroPress Clear coffee press, Pink", brand: "AeroPress", price: 37.46, categories: ["kitchen", "her"], keywords: "coffee maker espresso travel" },
  { asin: "B0DVD67F76", name: "Vertuo Pop+ coffee and espresso maker", brand: "Nespresso", price: 76.49, categories: ["kitchen", "home"], keywords: "coffee machine espresso pods" },
  { asin: "B0CKTYP1JT", name: "Professional Blender 2.0 (72 oz)", brand: "Ninja", price: 79.99, categories: ["kitchen", "home"], keywords: "blender smoothies kitchen" },

  // Outdoors (added 30 Nov 2026)
  { asin: "B0CLZ2R1WK", name: "Legendary Classic bottle (1 qt), Hammertone Green", brand: "Stanley", price: 29.25, categories: ["outdoors", "him"], keywords: "thermos insulated bottle coffee camping" },
  { asin: "B0D7QHY574", name: "Sundome 4-person camping tent", brand: "Coleman", price: 81.67, categories: ["outdoors"], keywords: "tent camping family outdoors" },
  { asin: "B0B4KK73NB", name: "Rechargeable wide-beam headlamp, 2 pack", brand: "Biat", price: 24.99, categories: ["outdoors", "stocking"], keywords: "headlamp camping running hiking flashlight" },
  { asin: "B08JX32JHP", name: "Stainless King insulated beverage bottle (40 oz)", brand: "Thermos", price: 31.63, categories: ["outdoors"], keywords: "thermos insulated bottle coffee camping" },
  { asin: "B084BWXN5N", name: "Comfort Quad folding camping chair", brand: "GCI Outdoor", price: 36.0, categories: ["outdoors", "him"], keywords: "camping chair folding tailgate beach" },

  // Self-care (added 30 Nov 2026)
  { asin: "B074PVTPBW", name: "Mighty Patch Original acne patches (36 ct)", brand: "Hero Cosmetics", price: 10.11, categories: ["selfcare", "stocking"], keywords: "pimple patch skincare beauty" },
  { asin: "B01LSUQSB0", name: "One-Step Volumizer blow-dryer brush", brand: "Revlon", price: 34.97, categories: ["selfcare", "her"], keywords: "hair dryer brush styling beauty" },
  { asin: "B0GHSXYY3Z", name: "No.3 Plus hair repair treatment (100 ml)", brand: "Olaplex", price: 23.8, categories: ["selfcare", "her"], keywords: "hair treatment repair beauty" },
  { asin: "B09BGFLBVM", name: "Facial spray with aloe and coconut water", brand: "Mario Badescu", price: 10.5, categories: ["selfcare", "stocking"], keywords: "face mist skincare beauty" },
  { asin: "B07SM61FCT", name: "Eyeris 1 heated eye massager", brand: "RENPHO", price: 59.99, categories: ["selfcare", "tech"], keywords: "eye massager heat relaxation spa" },
];

/** Products that take turns as Wish of the Week (one per ISO week). */
const WISH_OF_THE_WEEK = ["B08HW1L75J", "B0D1XD1ZV3"];

/** The product featured this week; rotates through the shortlist by week number. */
export function wishOfTheWeek(date: Date = new Date(), products: Product[] = PRODUCTS): Product | null {
  const shortlist = WISH_OF_THE_WEEK.map((a) => products.find((p) => p.asin === a)).filter((p): p is Product => !!p);
  if (!shortlist.length) return null;
  const week = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000 + 3) / 7);
  return shortlist[week % shortlist.length];
}

/** Brands shown in the "Shop by Brand" row, in display order. */
export const FEATURED_BRANDS = ["Apple", "LEGO", "Stanley", "YETI", "Amazon Kindle", "Lindt", "Burt's Bees", "Fujifilm Instax", "Bose", "Crayola", "Instant Pot", "Carhartt"];

/** The budget guide for an exchange's free-text budget ("$25", "25 USD", "$30-50"); null if there's no number. */
export function tierForBudget(budget: string | null | undefined): TierId | null {
  const m = budget?.replace(/,/g, "").match(/\d+(\.\d+)?/);
  return m ? tierOf(Number(m[0])) : null;
}
