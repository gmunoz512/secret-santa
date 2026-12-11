// $25 to $50 expansion (Dec 9, 2026). Every ASIN was found on Amazon.com and checked
// the same day: the product page loaded with an in-stock offer between $25.50 and $49.50,
// and Amazon's /images/P/{ASIN} photo returned a real image (not the 1x1 placeholder).
// `price` is that day's observed listing price. It is used only to place the gift in a
// budget guide and for sorting; the price shown on cards comes from the daily refresh (priceData.ts).
// $50 to $100 expansion (Dec 10, 2026). Same method as the $25 to $50 batch above: each ASIN came from an
// Amazon.com search (sponsored results dropped), then its own /dp/{ASIN} page was fetched the same day with
// scripts/refresh_prices.py's reader: in-stock buy box between $50 and $99.99, and Amazon's /images/P/{ASIN}
// photo returns a real image (not the 1x1 placeholder). `price` is that day's observed price.
// $100 and up expansion (Dec 10, 2026). Same method as the batches above: each ASIN came from an Amazon.com
// search (sponsored results dropped), then its own /dp/{ASIN} page was fetched the same day with
// scripts/refresh_prices.py's reader: in-stock buy box at $100 or more, sold by Amazon.com or the brand itself
// (not a reseller), and Amazon's /images/P/{ASIN} photo returns a real image. `price` is that day's observed price.
// Under $25 expansion (Dec 10, 2026). Same method as the batches above: each ASIN came from an Amazon.com
// search (sponsored results dropped), then its own /dp/{ASIN} page was fetched the same day with
// scripts/refresh_prices.py's reader: in-stock buy box between $5 and $24.00 (a margin under $25 so small price drifts stay in this guide), sold by Amazon.com or the brand itself
// (not a reseller), and Amazon's /images/P/{ASIN} photo returns a real image. `price` is that day's observed price.
import type { Product } from "./catalog";
export const BAND_EXPANSION: Product[] = [
  {
    "asin": "B09X3HB2BR",
    "name": "Cheirosa hair and body perfume mist",
    "brand": "Sol de Janeiro",
    "price": 39.0,
    "categories": [
      "her"
    ],
    "keywords": "fragrance perfume body mist beauty"
  },
  {
    "asin": "B0DVH22M8S",
    "name": "Lip Glowy Balm",
    "brand": "LANEIGE",
    "price": 27.0,
    "categories": [
      "her",
      "stocking"
    ],
    "keywords": "lip balm beauty skincare"
  },
  {
    "asin": "B09XBT6HQK",
    "name": "Maracuja juicy lip plump gloss balm",
    "brand": "tarte",
    "price": 27.0,
    "categories": [
      "her"
    ],
    "keywords": "makeup lip gloss beauty"
  },
  {
    "asin": "B01LSUQSB0",
    "name": "One-Step Volumizer hair dryer and styler",
    "brand": "Revlon",
    "price": 34.99,
    "categories": [
      "her"
    ],
    "keywords": "hair dryer brush styling beauty"
  },
  {
    "asin": "B097BW8KN7",
    "name": "Mini mist gift set, 4 pieces",
    "brand": "Victoria's Secret",
    "price": 34,
    "categories": [
      "her"
    ],
    "keywords": "fragrance body mist perfume gift set"
  },
  {
    "asin": "B0B91YTZ97",
    "name": "White Diamonds 3-piece fragrance gift set",
    "brand": "Elizabeth Taylor",
    "price": 29.99,
    "categories": [
      "her"
    ],
    "keywords": "perfume fragrance gift set"
  },
  {
    "asin": "B07JDX9Y3Y",
    "name": "Whiskey glass and stones gift set",
    "brand": "Hediyesepeti",
    "price": 28.99,
    "categories": [
      "him"
    ],
    "keywords": "whiskey bourbon bar glasses drinks"
  },
  {
    "asin": "B005TGXZ7U",
    "name": "3-piece BBQ grilling tool set with glove",
    "brand": "Cuisinart",
    "price": 34.99,
    "categories": [
      "him",
      "home"
    ],
    "keywords": "grill bbq outdoor cooking"
  },
  {
    "asin": "B08KHX6H86",
    "name": "Suspension NXT 15-in-1 multitool",
    "brand": "Gerber",
    "price": 37.06,
    "categories": [
      "him"
    ],
    "keywords": "multitool pocket knife pliers edc tools"
  },
  {
    "asin": "B077LYXB6B",
    "name": "PowerPint compact multi-tool",
    "brand": "SOG",
    "price": 31.94,
    "categories": [
      "him"
    ],
    "keywords": "multitool pliers edc tools"
  },
  {
    "asin": "B08L8CQPPL",
    "name": "XPH30R rechargeable headlamp",
    "brand": "Coast",
    "price": 47.34,
    "categories": [
      "him"
    ],
    "keywords": "headlamp camping outdoors hiking flashlight"
  },
  {
    "asin": "B0CGLPL4PS",
    "name": "Twist 2.0 rechargeable screwdriver with bits",
    "brand": "SKIL",
    "price": 44.9,
    "categories": [
      "him"
    ],
    "keywords": "tools diy screwdriver cordless"
  },
  {
    "asin": "B0BLMQ8BXB",
    "name": "25-piece electric screwdriver kit",
    "brand": "HOTO",
    "price": 39.99,
    "categories": [
      "him",
      "tech"
    ],
    "keywords": "tools diy screwdriver cordless gadget"
  },
  {
    "asin": "B07G2MBM6L",
    "name": "Bistro gooseneck electric kettle (27 oz)",
    "brand": "Bodum",
    "price": 39.97,
    "categories": [
      "home"
    ],
    "keywords": "kettle coffee tea pour over kitchen"
  },
  {
    "asin": "B0CT43RWPQ",
    "name": "SimpleCafe milk frother",
    "brand": "Keurig",
    "price": 29.99,
    "categories": [
      "home"
    ],
    "keywords": "coffee latte milk frother kitchen"
  },
  {
    "asin": "B0916H4ZSS",
    "name": "12-piece knife block set",
    "brand": "Cuisinart",
    "price": 47.97,
    "categories": [
      "home"
    ],
    "keywords": "kitchen knives cooking"
  },
  {
    "asin": "B073Q9WV88",
    "name": "Enameled cast iron Dutch oven (4.3 qt)",
    "brand": "Amazon Basics",
    "price": 33.87,
    "categories": [
      "home"
    ],
    "keywords": "kitchen cookware dutch oven cooking pot"
  },
  {
    "asin": "B00E0J0LSI",
    "name": "Fleece and sherpa throw blanket",
    "brand": "Eddie Bauer",
    "price": 27.99,
    "categories": [
      "home",
      "her"
    ],
    "keywords": "blanket throw cozy"
  },
  {
    "asin": "B09W21XFS5",
    "name": "Cool mist humidifier and diffuser (3 L)",
    "brand": "LEVOIT",
    "price": 37.47,
    "categories": [
      "home"
    ],
    "keywords": "humidifier bedroom wellness sleep"
  },
  {
    "asin": "B091CMF24J",
    "name": "Aurora star projector and speaker",
    "brand": "Northern Lights",
    "price": 33.99,
    "categories": [
      "tech",
      "kids"
    ],
    "keywords": "night light projector speaker bedroom"
  },
  {
    "asin": "B091FXLMS8",
    "name": "Smart Plug Ultra Mini, 4 pack",
    "brand": "Kasa",
    "price": 29.88,
    "categories": [
      "tech",
      "home"
    ],
    "keywords": "smart home plug alexa wifi"
  },
  {
    "asin": "B08L5VKNWR",
    "name": "12-inch LED ring light with tripod stand",
    "brand": "UBeesize",
    "price": 32.21,
    "categories": [
      "tech"
    ],
    "keywords": "ring light tripod phone selfie video"
  },
  {
    "asin": "B07ZGDPT4M",
    "name": "Apex 3 gaming keyboard",
    "brand": "SteelSeries",
    "price": 44.99,
    "categories": [
      "tech"
    ],
    "keywords": "keyboard gaming pc computer"
  },
  {
    "asin": "B0BXGFFSL1",
    "name": "Brio 101 1080p webcam",
    "brand": "Logitech",
    "price": 32.99,
    "categories": [
      "tech"
    ],
    "keywords": "webcam camera computer video calls"
  },
  {
    "asin": "B0C6LNFHTP",
    "name": "Overhead phone tripod stand (92 in)",
    "brand": "UBeesize",
    "price": 33.15,
    "categories": [
      "tech"
    ],
    "keywords": "tripod phone stand video camera"
  },
  {
    "asin": "B08TB8Z5HF",
    "name": "Multicolor smart bulbs, 4 pack",
    "brand": "Kasa",
    "price": 29.99,
    "categories": [
      "tech",
      "home"
    ],
    "keywords": "smart home light bulb alexa wifi"
  },
  {
    "asin": "B004D9XYWU",
    "name": "Chocolate, caramel and crunch gift basket",
    "brand": "A Gift Inside",
    "price": 35.22,
    "categories": [
      "treats"
    ],
    "keywords": "chocolate snacks candy gift basket food"
  },
  {
    "asin": "B00F4WIL8C",
    "name": "Ghirardelli chocolate gift tower",
    "brand": "Wine Country Gift Baskets",
    "price": 39.95,
    "categories": [
      "treats"
    ],
    "keywords": "chocolate candy gift basket food"
  },
  {
    "asin": "B08H2TSBPX",
    "name": "LINDOR holiday deluxe truffles gift box (15.2 oz)",
    "brand": "Lindt",
    "price": 29.99,
    "categories": [
      "treats"
    ],
    "keywords": "chocolate candy sweets holiday"
  },
  {
    "asin": "B01N05APQY",
    "name": "Vertuo coffee pod variety pack, 30 count",
    "brand": "Nespresso",
    "price": 42.0,
    "categories": [
      "treats",
      "home"
    ],
    "keywords": "coffee pods nespresso espresso"
  },
  {
    "asin": "B083S1R2Z1",
    "name": "A Pirate's Life family board game",
    "brand": "Plunder",
    "price": 44.94,
    "categories": [
      "treats",
      "kids"
    ],
    "keywords": "board game family strategy"
  },
  {
    "asin": "B075CVZ4KY",
    "name": "Party game with After Dark expansion",
    "brand": "Bad People",
    "price": 29.95,
    "categories": [
      "treats"
    ],
    "keywords": "card game party adults"
  },
  {
    "asin": "B07146ZQPP",
    "name": "Card game, After Dark edition",
    "brand": "Pick Your Poison",
    "price": 29.99,
    "categories": [
      "treats"
    ],
    "keywords": "card game party adults would you rather"
  },
  {
    "asin": "B0DJ1B7BC1",
    "name": "Creator 3-in-1 Wild Animals: Panda Family",
    "brand": "LEGO",
    "price": 31.95,
    "categories": [
      "kids"
    ],
    "keywords": "lego toy building bricks"
  },
  {
    "asin": "B0DJ1D4TYS",
    "name": "Creator 3-in-1 Typewriter with Flowers (31169)",
    "brand": "LEGO",
    "price": 29.95,
    "categories": [
      "kids",
      "her"
    ],
    "keywords": "lego building bricks flowers"
  },
  {
    "asin": "B0BHXPB9XG",
    "name": "Magnetic marble run STEM set",
    "brand": "National Geographic",
    "price": 33.49,
    "categories": [
      "kids"
    ],
    "keywords": "stem toy building marble run"
  },
  {
    "asin": "B07XTKJXPT",
    "name": "Robotic mechanical hand STEM kit",
    "brand": "Smartivity",
    "price": 29.99,
    "categories": [
      "kids"
    ],
    "keywords": "stem toy building science robot"
  },
  {
    "asin": "B09NR6PR37",
    "name": "208-piece art supplies kit",
    "brand": "DLUCKY",
    "price": 27.99,
    "categories": [
      "kids"
    ],
    "keywords": "art crayons markers drawing painting"
  },
  {
    "asin": "B0GLR86J99",
    "name": "Neon and metallic art kit",
    "brand": "Crayola",
    "price": 28.52,
    "categories": [
      "kids"
    ],
    "keywords": "art crayons markers drawing"
  },
  {
    "asin": "B08V8G1FW3",
    "name": "KidiZoom Camera Pix Plus",
    "brand": "VTech",
    "price": 39.97,
    "categories": [
      "kids",
      "tech"
    ],
    "keywords": "camera kids photos toy"
  },
  {
    "asin": "B0CTKSB91T",
    "name": "Water Bank blue hyaluronic cream",
    "brand": "LANEIGE",
    "price": 27.0,
    "categories": [
      "her"
    ],
    "keywords": "skincare moisturizer face cream beauty"
  },
  {
    "asin": "B0G3W6T2HB",
    "name": "5-layer jewelry box with mirror and lock",
    "brand": "SONGMICS",
    "price": 39.99,
    "categories": [
      "her"
    ],
    "keywords": "jewelry box organizer"
  },
  {
    "asin": "B0GMNZ4YF3",
    "name": "Almond shower oil",
    "brand": "L'OCCITANE",
    "price": 45.0,
    "categories": [
      "her"
    ],
    "keywords": "body wash shower beauty body care"
  },
  {
    "asin": "B07SH1MKZ6",
    "name": "24K Gold one-step blow dryer brush",
    "brand": "Hot Tools",
    "price": 41.64,
    "categories": [
      "her"
    ],
    "keywords": "hair dryer brush styling beauty"
  },
  {
    "asin": "B008KZBAII",
    "name": "10 eaux de parfum gift box",
    "brand": "Charrier Parfums",
    "price": 39.99,
    "categories": [
      "her"
    ],
    "keywords": "perfume fragrance gift set"
  },
  {
    "asin": "B07H4G664R",
    "name": "Non-slip yoga mat with strap",
    "brand": "Gruper",
    "price": 27.99,
    "categories": [
      "her"
    ],
    "keywords": "yoga fitness exercise mat wellness"
  },
  {
    "asin": "B092XTMNCC",
    "name": "Solana extra-thick yoga mat (1 in)",
    "brand": "Retrospec",
    "price": 39.99,
    "categories": [
      "her",
      "him"
    ],
    "keywords": "yoga fitness exercise mat wellness"
  },
  {
    "asin": "B01E78U9S8",
    "name": "Large makeup train case",
    "brand": "Relavel",
    "price": 30.38,
    "categories": [
      "her"
    ],
    "keywords": "makeup bag organizer travel cosmetics"
  },
  {
    "asin": "B017LJYF5S",
    "name": "Hand cream gift tin",
    "brand": "La Chatelaine",
    "price": 31.5,
    "categories": [
      "her",
      "stocking"
    ],
    "keywords": "hand cream lotion beauty gift set"
  },
  {
    "asin": "B0G3XVV4SY",
    "name": "Shea butter hand cream",
    "brand": "L'OCCITANE",
    "price": 34.0,
    "categories": [
      "her"
    ],
    "keywords": "hand cream lotion beauty"
  },
  {
    "asin": "B00EKT4MJC",
    "name": "Ultimate Strength hand salve",
    "brand": "Kiehl's",
    "price": 28.9,
    "categories": [
      "her",
      "him"
    ],
    "keywords": "hand cream lotion skincare"
  },
  {
    "asin": "B07BB313YL",
    "name": "Groomsman rechargeable beard trimmer kit",
    "brand": "Wahl",
    "price": 29.67,
    "categories": [
      "him"
    ],
    "keywords": "beard trimmer grooming shaver"
  },
  {
    "asin": "B07763VNJF",
    "name": "Travel beard grooming kit",
    "brand": "Jack Black",
    "price": 30.6,
    "categories": [
      "him"
    ],
    "keywords": "beard grooming skincare travel"
  },
  {
    "asin": "B076DXX6VP",
    "name": "RFID leather trifold wallet",
    "brand": "Columbia",
    "price": 38.0,
    "categories": [
      "him"
    ],
    "keywords": "wallet leather rfid"
  },
  {
    "asin": "B0915FGYVT",
    "name": "RFID leather bifold wallet",
    "brand": "Calvin Klein",
    "price": 32.42,
    "categories": [
      "him"
    ],
    "keywords": "wallet leather rfid"
  },
  {
    "asin": "B09F6YKZ14",
    "name": "Transcend 1500 rechargeable headlamp",
    "brand": "NEBO",
    "price": 38.91,
    "categories": [
      "him"
    ],
    "keywords": "headlamp camping outdoors hiking flashlight"
  },
  {
    "asin": "B075LQYFNB",
    "name": "Wet/dry beard trimmer",
    "brand": "Panasonic",
    "price": 44.99,
    "categories": [
      "him"
    ],
    "keywords": "beard trimmer grooming shaver"
  },
  {
    "asin": "B00TI7HZY0",
    "name": "71-piece screwdriver bit set",
    "brand": "DEWALT",
    "price": 39.25,
    "categories": [
      "him"
    ],
    "keywords": "tools diy drill bits"
  },
  {
    "asin": "B08SHT9YDF",
    "name": "SLYDE KING rechargeable work light and flashlight",
    "brand": "NEBO",
    "price": 46.99,
    "categories": [
      "him"
    ],
    "keywords": "flashlight work light tools outdoors"
  },
  {
    "asin": "B07JW89TC3",
    "name": "Steel cocktail shaker (24 oz)",
    "brand": "OXO",
    "price": 29.95,
    "categories": [
      "him",
      "home"
    ],
    "keywords": "cocktail bar drinks shaker"
  },
  {
    "asin": "B01DAI5CF6",
    "name": "dustbuster cordless handheld car vacuum",
    "brand": "BLACK+DECKER",
    "price": 37.99,
    "categories": [
      "him",
      "home"
    ],
    "keywords": "vacuum car cleaning cordless"
  },
  {
    "asin": "B001B6CH0S",
    "name": "Par Three golf putting green (3 x 9 ft)",
    "brand": "PUTT-A-BOUT",
    "price": 37.45,
    "categories": [
      "him"
    ],
    "keywords": "golf putting practice office"
  },
  {
    "asin": "B0846L83HL",
    "name": "Zippered golf travel pouch",
    "brand": "Titleist",
    "price": 35.0,
    "categories": [
      "him"
    ],
    "keywords": "golf accessories travel pouch"
  },
  {
    "asin": "B009YKHZ96",
    "name": "Guided field knife sharpener",
    "brand": "Work Sharp",
    "price": 39.95,
    "categories": [
      "him"
    ],
    "keywords": "knife sharpener outdoors hunting fishing"
  },
  {
    "asin": "B087QWRNLV",
    "name": "Benchtop whetstone knife sharpener",
    "brand": "Work Sharp",
    "price": 39.95,
    "categories": [
      "him",
      "home"
    ],
    "keywords": "knife sharpener kitchen tools"
  },
  {
    "asin": "B007SVEE6U",
    "name": "Craft Brews Belgian beer glasses, set of 4",
    "brand": "Libbey",
    "price": 27.22,
    "categories": [
      "him"
    ],
    "keywords": "beer glasses bar drinks"
  },
  {
    "asin": "B07CGJ7K8Q",
    "name": "Insulated stainless steel beer glass",
    "brand": "Snowfox",
    "price": 29.99,
    "categories": [
      "him"
    ],
    "keywords": "beer glass bar drinks insulated"
  },
  {
    "asin": "B00HD4RFMW",
    "name": "Chalice gift set, 2 pack",
    "brand": "Stella Artois",
    "price": 29.99,
    "categories": [
      "him"
    ],
    "keywords": "beer glasses bar drinks"
  },
  {
    "asin": "B0F494ZLPF",
    "name": "Classic zippered travel kit",
    "brand": "Carhartt",
    "price": 30.29,
    "categories": [
      "him"
    ],
    "keywords": "toiletry bag travel dopp kit"
  },
  {
    "asin": "B07FNW57J7",
    "name": "Electric kettle with temperature control",
    "brand": "Chefman",
    "price": 27.94,
    "categories": [
      "home"
    ],
    "keywords": "kettle tea coffee kitchen"
  },
  {
    "asin": "B0C69WMV5N",
    "name": "Stainless steel French press (20 oz)",
    "brand": "MuellerLiving",
    "price": 44.99,
    "categories": [
      "home"
    ],
    "keywords": "coffee french press kitchen"
  },
  {
    "asin": "B007KL52IW",
    "name": "Milk frother with stand",
    "brand": "aerolatte",
    "price": 27.99,
    "categories": [
      "home",
      "stocking"
    ],
    "keywords": "coffee latte milk frother kitchen"
  },
  {
    "asin": "B07N61M2X5",
    "name": "Solution 3-piece knife set",
    "brand": "HENCKELS",
    "price": 39.99,
    "categories": [
      "home"
    ],
    "keywords": "kitchen knives cooking"
  },
  {
    "asin": "B00008GKDU",
    "name": "Cast iron Dutch oven (2 qt)",
    "brand": "Lodge",
    "price": 39.9,
    "categories": [
      "home"
    ],
    "keywords": "kitchen cookware cast iron dutch oven cooking"
  },
  {
    "asin": "B0C8C17MCT",
    "name": "Plush throw blanket (50 x 60 in)",
    "brand": "Wrangler",
    "price": 28.49,
    "categories": [
      "home"
    ],
    "keywords": "blanket throw cozy"
  },
  {
    "asin": "B0FXGK76DF",
    "name": "3 L quiet humidifier",
    "brand": "Dreo",
    "price": 29.86,
    "categories": [
      "home"
    ],
    "keywords": "humidifier bedroom wellness sleep"
  },
  {
    "asin": "B08DHTN88H",
    "name": "Bamboo cutting board set with 6 mats",
    "brand": "Cooler Kitchen",
    "price": 33.99,
    "categories": [
      "home"
    ],
    "keywords": "kitchen cutting board cooking"
  },
  {
    "asin": "B0CNQCGBZQ",
    "name": "Organic heirloom vegetable seeds, 30 pack",
    "brand": "Back to the Roots",
    "price": 28.27,
    "categories": [
      "home"
    ],
    "keywords": "garden gardening seeds plants"
  },
  {
    "asin": "B005LRKF7U",
    "name": "Stainless steel universal smoker box",
    "brand": "Weber",
    "price": 39.99,
    "categories": [
      "him",
      "home"
    ],
    "keywords": "grill bbq smoker outdoor cooking"
  },
  {
    "asin": "B0CNQ4BB67",
    "name": "Custom Grind electric coffee grinder",
    "brand": "Hamilton Beach",
    "price": 37.95,
    "categories": [
      "home"
    ],
    "keywords": "coffee grinder kitchen"
  },
  {
    "asin": "B08RQZ39WC",
    "name": "Automatic coffee grinder",
    "brand": "Mr. Coffee",
    "price": 35.99,
    "categories": [
      "home"
    ],
    "keywords": "coffee grinder kitchen"
  },
  {
    "asin": "B08P3RQ86F",
    "name": "Multi Mini waffle maker",
    "brand": "DASH",
    "price": 46.44,
    "categories": [
      "home",
      "kids"
    ],
    "keywords": "waffle maker breakfast kitchen"
  },
  {
    "asin": "B0D7FZ97T5",
    "name": "Smart plug with energy monitoring, 4 pack",
    "brand": "Tapo",
    "price": 27.99,
    "categories": [
      "tech",
      "home"
    ],
    "keywords": "smart home plug alexa wifi"
  },
  {
    "asin": "B0FMGWTYRX",
    "name": "Essential smart LED bulb, 2 pack",
    "brand": "Philips Hue",
    "price": 29.99,
    "categories": [
      "tech",
      "home"
    ],
    "keywords": "smart home light bulb hue"
  },
  {
    "asin": "B0BLRJ4R8F",
    "name": "Adjustable ergonomic laptop stand",
    "brand": "Amazon Basics",
    "price": 29.99,
    "categories": [
      "tech"
    ],
    "keywords": "laptop stand desk office"
  },
  {
    "asin": "B07N9L5934",
    "name": "Home Office Pro lap desk",
    "brand": "LapGear",
    "price": 38.99,
    "categories": [
      "tech"
    ],
    "keywords": "lap desk laptop office"
  },
  {
    "asin": "B0CH33F5P2",
    "name": "10,000 mAh magnetic power bank",
    "brand": "UGREEN",
    "price": 32.97,
    "categories": [
      "tech"
    ],
    "keywords": "power bank charger magsafe phone travel"
  },
  {
    "asin": "B0785TRSZN",
    "name": "Hot sauce roulette game, 12 bottles",
    "brand": "Pure Bred Idiot",
    "price": 28.5,
    "categories": [
      "treats",
      "him"
    ],
    "keywords": "hot sauce gourmet game party"
  },
  {
    "asin": "B0102KZ00C",
    "name": "Organic tea by mood gift set, 40 bags",
    "brand": "Numi",
    "price": 33.48,
    "categories": [
      "treats",
      "her"
    ],
    "keywords": "tea gift set gourmet"
  },
  {
    "asin": "B07DL7ZV31",
    "name": "Bamboo charcuterie board set",
    "brand": "SMIRLY",
    "price": 42.49,
    "categories": [
      "treats",
      "home"
    ],
    "keywords": "charcuterie cheese board serving entertaining"
  },
  {
    "asin": "B00004W60G",
    "name": "Trivia and brain teaser game",
    "brand": "Wit's End",
    "price": 41.99,
    "categories": [
      "treats"
    ],
    "keywords": "board game trivia family party"
  },
  {
    "asin": "B0CKGPKQ33",
    "name": "Big Rock City 1000-piece puzzle",
    "brand": "The Magic Puzzle Company",
    "price": 37.5,
    "categories": [
      "treats"
    ],
    "keywords": "puzzle jigsaw game"
  },
  {
    "asin": "B0CPFK54Q7",
    "name": "Disney Christmas snow globes 1000-piece puzzle",
    "brand": "Ravensburger",
    "price": 27.67,
    "categories": [
      "treats"
    ],
    "keywords": "puzzle jigsaw disney holiday"
  },
  {
    "asin": "B01KJENN0U",
    "name": "Architecture London (21034)",
    "brand": "LEGO",
    "price": 39.95,
    "categories": [
      "kids",
      "him"
    ],
    "keywords": "lego building architecture"
  },
  {
    "asin": "B07Z83JK7K",
    "name": "149-piece deluxe art set in wooden case",
    "brand": "Shuttle Art",
    "price": 32.39,
    "categories": [
      "kids"
    ],
    "keywords": "art crayons markers drawing painting"
  },
  {
    "asin": "B0013BL3LK",
    "name": "Snaptricity electronics kit",
    "brand": "Snap Circuits",
    "price": 29.99,
    "categories": [
      "kids"
    ],
    "keywords": "stem science electronics toy"
  },
  {
    "asin": "B0C4YDZQMS",
    "name": "First science experiments kit",
    "brand": "Doctor Jupiter",
    "price": 24.99,
    "categories": [
      "kids"
    ],
    "keywords": "stem science kit experiments"
  },
  {
    "asin": "B08H8X48X9",
    "name": "Bill Nye's VR science kit",
    "brand": "Abacus Brands",
    "price": 44.96,
    "categories": [
      "kids"
    ],
    "keywords": "stem science kit vr"
  },
  {
    "asin": "B0007ZF4PE",
    "name": "Toe warmers, long-lasting pack",
    "brand": "HotHands",
    "price": 32.45,
    "categories": [
      "stocking"
    ],
    "keywords": "hand warmers toe warmers winter outdoors"
  },
  {
    "asin": "B00PDAV8DU",
    "name": "Bright Crystal fragrance gift set",
    "brand": "Versace",
    "price": 34.94,
    "categories": [
      "her"
    ],
    "keywords": "fragrance perfume gift set eau de toilette lotion"
  },
  {
    "asin": "B000E7WHCI",
    "name": "Vera Wang eau de parfum (3.4 oz)",
    "brand": "Vera Wang",
    "price": 29.62,
    "categories": [
      "her"
    ],
    "keywords": "fragrance perfume"
  },
  {
    "asin": "B0CPTFL32R",
    "name": "Cashmere Mist discovery duo",
    "brand": "DKNY",
    "price": 35.0,
    "categories": [
      "her"
    ],
    "keywords": "fragrance perfume gift set"
  },
  {
    "asin": "B07QFHZZZL",
    "name": "Serum favorites set",
    "brand": "The Ordinary",
    "price": 29.02,
    "categories": [
      "her"
    ],
    "keywords": "skincare serum hyaluronic niacinamide beauty set"
  },
  {
    "asin": "B087V7SGTX",
    "name": "Discover Healthy Skin kit, 4 pieces",
    "brand": "Dermalogica",
    "price": 39.5,
    "categories": [
      "her"
    ],
    "keywords": "skincare travel kit beauty"
  },
  {
    "asin": "B0DHLJ6TR9",
    "name": "LEGO Botanicals Pretty Pink Flower Bouquet",
    "brand": "LEGO",
    "price": 47.99,
    "categories": [
      "her",
      "home"
    ],
    "keywords": "lego flowers building set adults"
  },
  {
    "asin": "B00YPP2LBM",
    "name": "Frasier Fir candle",
    "brand": "Thymes",
    "price": 37.0,
    "categories": [
      "her",
      "home"
    ],
    "keywords": "candle holiday pine scented"
  },
  {
    "asin": "B075SVL94Q",
    "name": "Vanilla & Sea Salt crackling candle",
    "brand": "WoodWick",
    "price": 32.99,
    "categories": [
      "her",
      "home"
    ],
    "keywords": "candle scented crackling wick"
  },
  {
    "asin": "B0BSLW5XFW",
    "name": "Silk skinny scrunchies, set of 4",
    "brand": "Slip",
    "price": 37.0,
    "categories": [
      "her",
      "stocking"
    ],
    "keywords": "silk hair ties scrunchies beauty"
  },
  {
    "asin": "B0H2BYJX1Q",
    "name": "InfinitiPro all-in-one hot air brush",
    "brand": "Conair",
    "price": 47.47,
    "categories": [
      "her"
    ],
    "keywords": "hair dryer brush blowout styling"
  },
  {
    "asin": "B078Q5J6VB",
    "name": "Men's face skin care set",
    "brand": "Jack Black",
    "price": 31.45,
    "categories": [
      "him"
    ],
    "keywords": "skincare grooming face gift set"
  },
  {
    "asin": "B07MHYTBCX",
    "name": "360 men's fragrance gift set, 4 pieces",
    "brand": "Perry Ellis",
    "price": 38.49,
    "categories": [
      "him"
    ],
    "keywords": "cologne fragrance gift set"
  },
  {
    "asin": "B08F3W312Q",
    "name": "Voyage eau de toilette (6.7 oz)",
    "brand": "Nautica",
    "price": 28.23,
    "categories": [
      "him"
    ],
    "keywords": "cologne fragrance"
  },
  {
    "asin": "B000EHV1AM",
    "name": "373 Trio folding pocket knife",
    "brand": "Buck Knives",
    "price": 27.79,
    "categories": [
      "him",
      "stocking"
    ],
    "keywords": "pocket knife edc woodgrain"
  },
  {
    "asin": "B0007QCOC4",
    "name": "Tinker Swiss Army knife",
    "brand": "Victorinox",
    "price": 39.1,
    "categories": [
      "him",
      "stocking"
    ],
    "keywords": "swiss army knife multitool pocket"
  },
  {
    "asin": "B003QX2JMA",
    "name": "Whisky glass set of 4",
    "brand": "Glencairn",
    "price": 28.71,
    "categories": [
      "him",
      "home"
    ],
    "keywords": "whiskey glasses bourbon scotch barware"
  },
  {
    "asin": "B089WFYM1Z",
    "name": "Truss 17-in-1 multitool",
    "brand": "Gerber",
    "price": 45.49,
    "categories": [
      "him"
    ],
    "keywords": "multitool pliers edc outdoors"
  },
  {
    "asin": "B01N4S7FTQ",
    "name": "RFID slim bifold wallet",
    "brand": "Columbia",
    "price": 27.99,
    "categories": [
      "him"
    ],
    "keywords": "wallet leather rfid"
  },
  {
    "asin": "B01N0993NM",
    "name": "Color Pro cordless hair clipper",
    "brand": "Wahl",
    "price": 44.99,
    "categories": [
      "him"
    ],
    "keywords": "clipper trimmer grooming haircut"
  },
  {
    "asin": "B007IVBET0",
    "name": "Manual diamond knife sharpener",
    "brand": "Chef'sChoice",
    "price": 47.96,
    "categories": [
      "him",
      "home"
    ],
    "keywords": "knife sharpener kitchen cooking"
  },
  {
    "asin": "B0CYQHVCS6",
    "name": "Autoseal West Loop travel mugs, 2-pack",
    "brand": "Contigo",
    "price": 41.5,
    "categories": [
      "home"
    ],
    "keywords": "travel mug coffee insulated commute"
  },
  {
    "asin": "B01DI9KGWQ",
    "name": "Good Grips stainless measuring cups and spoons",
    "brand": "OXO",
    "price": 37.89,
    "categories": [
      "home"
    ],
    "keywords": "baking kitchen measuring cups"
  },
  {
    "asin": "B078JTHSQN",
    "name": "Layla red wine glasses, set of 4",
    "brand": "JoyJolt",
    "price": 29.22,
    "categories": [
      "home"
    ],
    "keywords": "wine glasses barware"
  },
  {
    "asin": "B07VYMWG4C",
    "name": "Old-fashioned electric ice cream maker, 4 qt",
    "brand": "Nostalgia",
    "price": 44.99,
    "categories": [
      "home",
      "kids"
    ],
    "keywords": "ice cream maker dessert"
  },
  {
    "asin": "B0D4617CLP",
    "name": "Gooseneck electric kettle",
    "brand": "Chefman",
    "price": 27.99,
    "categories": [
      "home"
    ],
    "keywords": "kettle pour over tea coffee"
  },
  {
    "asin": "B09HCX9BTV",
    "name": "10-piece knife set with covers",
    "brand": "Cuisinart",
    "price": 37.98,
    "categories": [
      "home"
    ],
    "keywords": "kitchen knives cooking"
  },
  {
    "asin": "B0CX45LLKD",
    "name": "Enameled cast iron Dutch oven, 4.5 qt",
    "brand": "Overmont",
    "price": 42.99,
    "categories": [
      "home"
    ],
    "keywords": "dutch oven cookware cast iron cooking"
  },
  {
    "asin": "B0767QGBVD",
    "name": "Ascent tumbler and rocks glass set, 16 pieces",
    "brand": "Libbey",
    "price": 36.99,
    "categories": [
      "home"
    ],
    "keywords": "drinking glasses glassware"
  },
  {
    "asin": "B0C29CL98P",
    "name": "SRS-XB100 portable Bluetooth speaker",
    "brand": "Sony",
    "price": 43.0,
    "categories": [
      "tech"
    ],
    "keywords": "speaker bluetooth music"
  },
  {
    "asin": "B08VGJ1TK9",
    "name": "Rechargeable clip-on selfie light",
    "brand": "NEEWER",
    "price": 27.54,
    "categories": [
      "tech",
      "stocking"
    ],
    "keywords": "selfie light phone video creator"
  },
  {
    "asin": "B0H2ZR6QBW",
    "name": "Smart color LED bulbs, 4-pack",
    "brand": "Philips",
    "price": 29.99,
    "categories": [
      "tech",
      "home"
    ],
    "keywords": "smart home lighting alexa google"
  },
  {
    "asin": "B0G3WDB5XF",
    "name": "Adjustable bed and lap desk",
    "brand": "SONGMICS",
    "price": 33.99,
    "categories": [
      "tech",
      "home"
    ],
    "keywords": "laptop stand lap desk work from home"
  },
  {
    "asin": "B08141XQPP",
    "name": "Mini Christmas cookies holiday tin",
    "brand": "David's Cookies",
    "price": 29.95,
    "categories": [
      "treats"
    ],
    "keywords": "cookies holiday gift tin"
  },
  {
    "asin": "B0100S716C",
    "name": "Hot sauce challenge gift set, 12 bottles",
    "brand": "Ass Kickin'",
    "price": 28.31,
    "categories": [
      "treats",
      "him"
    ],
    "keywords": "hot sauce spicy gift set"
  },
  {
    "asin": "B01MXWTYLF",
    "name": "Othello classic strategy game",
    "brand": "Ravensburger",
    "price": 28.99,
    "categories": [
      "treats",
      "kids"
    ],
    "keywords": "board game strategy two player"
  },
  {
    "asin": "B0CX2LWHLL",
    "name": "Motorized marble run, 150 pieces",
    "brand": "National Geographic",
    "price": 37.49,
    "categories": [
      "kids"
    ],
    "keywords": "stem building toy marble run"
  },
  {
    "asin": "B0CGY4YRSJ",
    "name": "LEGO Technic Mack LR electric garbage truck",
    "brand": "LEGO",
    "price": 32.99,
    "categories": [
      "kids"
    ],
    "keywords": "lego technic building set truck"
  },
  {
    "asin": "B01LDT51ZU",
    "name": "Hawas eau de parfum for men (3.4 oz)",
    "brand": "Rasasi",
    "price": 30,
    "categories": [
      "him"
    ],
    "keywords": "cologne fragrance perfume"
  },
  {
    "asin": "B08J4H5LCV",
    "name": "Rechargeable LED headlamp",
    "brand": "Klein Tools",
    "price": 39.97,
    "categories": [
      "him",
      "stocking"
    ],
    "keywords": "headlamp flashlight tools outdoors camping"
  },
  {
    "asin": "B0B5ZS4XD9",
    "name": "Collection Précieuse eau de parfum gift box, 10 minis",
    "brand": "Charrier Parfums",
    "price": 34.99,
    "categories": [
      "her"
    ],
    "keywords": "fragrance perfume minis gift box france"
  },
  {
    "asin": "B000NGLR8A",
    "name": "Drip Dry polish drying drops",
    "brand": "OPI",
    "price": 27.1,
    "categories": [
      "her",
      "stocking"
    ],
    "keywords": "nail polish manicure beauty"
  },
  {
    "asin": "B08KFNKHRD",
    "name": "Love Your Look pretend nail care set",
    "brand": "Melissa & Doug",
    "price": 29.95,
    "categories": [
      "kids"
    ],
    "keywords": "pretend play toy nail salon kids"
  },
  {
    "asin": "B07XZT24B8",
    "name": "Smart plugs, 2-pack",
    "brand": "Wyze",
    "price": 29.98,
    "categories": [
      "tech",
      "stocking"
    ],
    "keywords": "smart home plug alexa google"
  },
  {
    "asin": "B0DN5FGZLP",
    "name": "Extra-thick yoga mat with strap",
    "brand": "Amazon Basics",
    "price": 35.97,
    "categories": [
      "her"
    ],
    "keywords": "yoga mat fitness exercise workout"
  },
  {
    "asin": "B0BZJVFFNM",
    "name": "Vertuo Barista flavored coffee pods, 30 count",
    "brand": "Nespresso",
    "price": 42.0,
    "categories": [
      "treats"
    ],
    "keywords": "coffee pods vertuo flavored caramel vanilla"
  },
  {
    "asin": "B086JQQHPK",
    "name": "Start+ 3D pen for kids",
    "brand": "3Doodler",
    "price": 58.84,
    "categories": [
      "kids",
      "tech"
    ],
    "keywords": "3d pen drawing stem creative"
  },
  {
    "asin": "B0F194QFT2",
    "name": "Ultimate 2 Bluetooth controller",
    "brand": "8BitDo",
    "price": 69.99,
    "categories": [
      "tech",
      "him"
    ],
    "keywords": "gamepad switch pc gaming controller"
  },
  {
    "asin": "B0C2JYLPBW",
    "name": "Women's VL Court 3.0 sneakers",
    "brand": "adidas",
    "price": 80.0,
    "categories": [
      "her"
    ],
    "keywords": "shoes casual sneakers womens"
  },
  {
    "asin": "B09BW4HTM9",
    "name": "DreamCamper playset with slide",
    "brand": "Barbie",
    "price": 65.0,
    "categories": [
      "kids"
    ],
    "keywords": "doll camper toy playset camping"
  },
  {
    "asin": "B0BLTC97QG",
    "name": "Eau de Parfum for women",
    "brand": "Billie Eilish",
    "price": 62.0,
    "categories": [
      "her"
    ],
    "keywords": "fragrance perfume women"
  },
  {
    "asin": "B09Q4JP1XL",
    "name": "XL House playset with lights and sounds",
    "brand": "Bluey",
    "price": 89.99,
    "categories": [
      "kids"
    ],
    "keywords": "toy playhouse dolls interactive"
  },
  {
    "asin": "B0013NDBS6",
    "name": "SD-1 Super Overdrive pedal",
    "brand": "BOSS",
    "price": 69.99,
    "categories": [
      "him",
      "tech"
    ],
    "keywords": "guitar pedal overdrive music"
  },
  {
    "asin": "B002G9UD8C",
    "name": "Men's Iconic K288 logo sweatshirt",
    "brand": "Carhartt",
    "price": 59.99,
    "categories": [
      "him"
    ],
    "keywords": "sweatshirt hoodie clothing mens"
  },
  {
    "asin": "B01C3B5UK8",
    "name": "Men's Paxton quarter-zip sweatshirt",
    "brand": "Carhartt",
    "price": 69.99,
    "categories": [
      "him"
    ],
    "keywords": "sweatshirt pullover clothing mens"
  },
  {
    "asin": "B00R790CLY",
    "name": "Vitrelle 18-piece dinnerware set",
    "brand": "Corelle",
    "price": 74.34,
    "categories": [
      "home"
    ],
    "keywords": "dishes plates bowls dinnerware kitchen"
  },
  {
    "asin": "B07T1CH2HH",
    "name": "Gooseneck electric kettle with temperature control",
    "brand": "Cosori",
    "price": 62.99,
    "categories": [
      "home"
    ],
    "keywords": "kettle tea coffee pour over"
  },
  {
    "asin": "B0C33CHG99",
    "name": "TurboBlaze 6-quart air fryer",
    "brand": "Cosori",
    "price": 89.98,
    "categories": [
      "home",
      "trending"
    ],
    "keywords": "air fryer kitchen cooking appliance"
  },
  {
    "asin": "B00IYN6Z6S",
    "name": "American Pale Ale beer making kit",
    "brand": "Craft A Brew",
    "price": 54.95,
    "categories": [
      "treats",
      "him"
    ],
    "keywords": "homebrew beer kit craft diy"
  },
  {
    "asin": "B07DFVY29X",
    "name": "Programmable 8-quart slow cooker",
    "brand": "Crock-Pot",
    "price": 69.99,
    "categories": [
      "home"
    ],
    "keywords": "slow cooker kitchen cooking family"
  },
  {
    "asin": "B09CVBQ4WN",
    "name": "Cruiser Plus record player",
    "brand": "Crosley",
    "price": 58.45,
    "categories": [
      "home",
      "her"
    ],
    "keywords": "vinyl turntable bluetooth music"
  },
  {
    "asin": "B0BWNYPCT1",
    "name": "Instax Mini 12 instant camera, Lilac Purple",
    "brand": "Fujifilm Instax",
    "price": 82.25,
    "categories": [
      "tech",
      "her",
      "kids"
    ],
    "keywords": "camera photos instant polaroid"
  },
  {
    "asin": "B07QK2SPP7",
    "name": "Flip 5 waterproof Bluetooth speaker",
    "brand": "JBL",
    "price": 79.95,
    "categories": [
      "tech",
      "him",
      "trending"
    ],
    "keywords": "speaker music portable outdoor"
  },
  {
    "asin": "B00DW10WMK",
    "name": "Viva La Juicy eau de parfum",
    "brand": "Juicy Couture",
    "price": 76.0,
    "categories": [
      "her"
    ],
    "keywords": "fragrance perfume women"
  },
  {
    "asin": "B005GUA798",
    "name": "Champagne crown sealer",
    "brand": "Le Creuset",
    "price": 51.1,
    "categories": [
      "home",
      "treats"
    ],
    "keywords": "champagne wine stopper bar"
  },
  {
    "asin": "B07PXR5J2D",
    "name": "Magic Adventures interactive globe",
    "brand": "LeapFrog",
    "price": 84.97,
    "categories": [
      "kids"
    ],
    "keywords": "globe geography learning toy"
  },
  {
    "asin": "B0DF81PBXK",
    "name": "Fortnite Battle Bus 77073",
    "brand": "LEGO",
    "price": 99.99,
    "categories": [
      "kids",
      "him"
    ],
    "keywords": "lego fortnite building set"
  },
  {
    "asin": "B01C967BQS",
    "name": "Fairy Cozy Coupe ride-on",
    "brand": "Little Tikes",
    "price": 66.95,
    "categories": [
      "kids"
    ],
    "keywords": "ride on car toy toddler"
  },
  {
    "asin": "B000LEXR0K",
    "name": "Cast iron double Dutch oven, 5 qt",
    "brand": "Lodge",
    "price": 59.9,
    "categories": [
      "home",
      "him"
    ],
    "keywords": "cast iron skillet camping cooking"
  },
  {
    "asin": "B00U1OCPWQ",
    "name": "Enamel cast iron Dutch oven, 6 qt",
    "brand": "Lodge",
    "price": 89.9,
    "categories": [
      "home",
      "her"
    ],
    "keywords": "dutch oven pot cooking baking"
  },
  {
    "asin": "B00N1YPXW2",
    "name": "Yeti USB microphone",
    "brand": "Logitech for Creators",
    "price": 69.99,
    "categories": [
      "tech"
    ],
    "keywords": "microphone podcast streaming recording"
  },
  {
    "asin": "B001BCFUBU",
    "name": "Craft beer making kit, 2 gallon",
    "brand": "Mr. Beer",
    "price": 54.95,
    "categories": [
      "treats",
      "him"
    ],
    "keywords": "homebrew beer kit diy"
  },
  {
    "asin": "B07B421VFF",
    "name": "Men's 608 v5 cross trainer",
    "brand": "New Balance",
    "price": 79.99,
    "categories": [
      "him"
    ],
    "keywords": "shoes sneakers gym mens"
  },
  {
    "asin": "B07S98411N",
    "name": "Fresh Brew 12-cup coffee maker",
    "brand": "Ninja",
    "price": 89.99,
    "categories": [
      "home"
    ],
    "keywords": "coffee maker brew kitchen"
  },
  {
    "asin": "B08QXJ31WR",
    "name": "Nutri-Blender Pro, 1100 watts",
    "brand": "Ninja",
    "price": 74.99,
    "categories": [
      "home"
    ],
    "keywords": "blender smoothie kitchen"
  },
  {
    "asin": "B0C7F58QFT",
    "name": "Joy-Con pair, pastel purple and green",
    "brand": "Nintendo",
    "price": 89.0,
    "categories": [
      "tech",
      "kids"
    ],
    "keywords": "switch controller gaming"
  },
  {
    "asin": "B01NAWKYZ0",
    "name": "Switch Pro Controller",
    "brand": "Nintendo",
    "price": 77.0,
    "categories": [
      "tech",
      "him",
      "trending"
    ],
    "keywords": "controller gaming switch"
  },
  {
    "asin": "B0DF44RTTP",
    "name": "Roku Ultra 4K streaming player",
    "brand": "Roku",
    "price": 88.5,
    "categories": [
      "tech",
      "home"
    ],
    "keywords": "streaming tv 4k device"
  },
  {
    "asin": "B09XK1KFYV",
    "name": "Annual Edition ornament 2026",
    "brand": "Swarovski",
    "price": 56.99,
    "categories": [
      "her",
      "home"
    ],
    "keywords": "crystal christmas ornament tree decoration"
  },
  {
    "asin": "B00EXLOVU2",
    "name": "Ultimate hard anodized 12-inch fry pan with lid",
    "brand": "T-fal",
    "price": 50.99,
    "categories": [
      "home"
    ],
    "keywords": "skillet pan nonstick cooking"
  },
  {
    "asin": "B0CN9S4BD6",
    "name": "Vault everyday laptop backpack",
    "brand": "The North Face",
    "price": 61.4,
    "categories": [
      "him",
      "her"
    ],
    "keywords": "backpack bag school work laptop"
  },
  {
    "asin": "B0BR5ZLMFP",
    "name": "16-inch pizza steel",
    "brand": "ThermiChef",
    "price": 83.99,
    "categories": [
      "home",
      "him"
    ],
    "keywords": "pizza baking steel oven grill"
  },
  {
    "asin": "B0DPN7QZ9R",
    "name": "Pro V1 golf balls",
    "brand": "Titleist",
    "price": 52.99,
    "categories": [
      "him"
    ],
    "keywords": "golf balls dozen sports"
  },
  {
    "asin": "B08F5FMLCQ",
    "name": "Eros eau de parfum for men",
    "brand": "Versace",
    "price": 73.37,
    "categories": [
      "him"
    ],
    "keywords": "cologne fragrance men"
  },
  {
    "asin": "B07CVVM115",
    "name": "Journey Bluetooth suitcase record player",
    "brand": "Victrola",
    "price": 65.09,
    "categories": [
      "tech",
      "home",
      "her"
    ],
    "keywords": "vinyl turntable music retro"
  },
  {
    "asin": "B000VOJOMA",
    "name": "Laila eau de parfum for women",
    "brand": "Geir Ness",
    "price": 98.0,
    "categories": [
      "her"
    ],
    "keywords": "fragrance perfume women norway"
  },
  {
    "asin": "B09YDJL8TW",
    "name": "Acne skin care set with cleanser and retinol serum",
    "brand": "CeraVe",
    "price": 76.99,
    "categories": [
      "her"
    ],
    "keywords": "skincare cleanser serum face"
  },
  {
    "asin": "B00MCSW8X0",
    "name": "S5525 PRO ceramic flat iron",
    "brand": "Remington",
    "price": 58.93,
    "categories": [
      "her"
    ],
    "keywords": "hair straightener styling"
  },
  {
    "asin": "B07PV5ZZV2",
    "name": "Illuminating warm mist facial steamer",
    "brand": "Revlon",
    "price": 55.99,
    "categories": [
      "her"
    ],
    "keywords": "facial steamer skincare spa"
  },
  {
    "asin": "B0CB94HBBB",
    "name": "Ultimate 17-piece makeup brush set with travel roll",
    "brand": "e.l.f.",
    "price": 59.0,
    "categories": [
      "her"
    ],
    "keywords": "makeup brushes beauty cosmetics"
  },
  {
    "asin": "B009BEOAGQ",
    "name": "Riley multifunction stainless steel watch",
    "brand": "Fossil",
    "price": 87.68,
    "categories": [
      "her"
    ],
    "keywords": "watch womens jewelry accessory"
  },
  {
    "asin": "B093LQZM8L",
    "name": "Maxima crossbody handbag",
    "brand": "Steve Madden",
    "price": 75.35,
    "categories": [
      "her"
    ],
    "keywords": "purse bag handbag womens"
  },
  {
    "asin": "B0D6MP75SF",
    "name": "Scented candles gift set",
    "brand": "Yankee Candle",
    "price": 53.29,
    "categories": [
      "her",
      "home"
    ],
    "keywords": "candles gift set home fragrance"
  },
  {
    "asin": "B000KVF12G",
    "name": "Body collection skin care set",
    "brand": "Jack Black",
    "price": 56.0,
    "categories": [
      "him"
    ],
    "keywords": "grooming skincare mens set"
  },
  {
    "asin": "B008Y4W6Q0",
    "name": "Escape bath salts variety pack, 4 pack",
    "brand": "Relax Spa & Bath",
    "price": 69.95,
    "categories": [
      "her"
    ],
    "keywords": "bath salts spa relax self care"
  },
  {
    "asin": "B085SPRRQ7",
    "name": "Women's 840 v4 running shoes",
    "brand": "New Balance",
    "price": 92.82,
    "categories": [
      "her"
    ],
    "keywords": "shoes running sneakers womens"
  },
  {
    "asin": "B096KP6KPZ",
    "name": "Women's Uno 2 Floating Love sneakers",
    "brand": "Skechers",
    "price": 82.87,
    "categories": [
      "her"
    ],
    "keywords": "shoes sneakers womens"
  },
  {
    "asin": "B000FIWT24",
    "name": "Men's Aristocrat scuff slippers",
    "brand": "L.B. Evans",
    "price": 79.95,
    "categories": [
      "him"
    ],
    "keywords": "slippers house shoes mens"
  },
  {
    "asin": "B08XJZ9HZV",
    "name": "Daisy Eau So Intense eau de parfum",
    "brand": "Marc Jacobs",
    "price": 68.6,
    "categories": [
      "her"
    ],
    "keywords": "fragrance perfume women"
  },
  {
    "asin": "B003D1RU6K",
    "name": "Redness Solutions regimen skin care set",
    "brand": "Clinique",
    "price": 51.85,
    "categories": [
      "her"
    ],
    "keywords": "skincare set face"
  },
  {
    "asin": "B07XHYBZ97",
    "name": "1875 Series ionic compact hair dryer",
    "brand": "CHI",
    "price": 89.95,
    "categories": [
      "her"
    ],
    "keywords": "hair dryer styling"
  },
  {
    "asin": "B015ZPKJW8",
    "name": "G2 ceramic flat iron",
    "brand": "CHI",
    "price": 90.17,
    "categories": [
      "her"
    ],
    "keywords": "hair straightener styling"
  },
  {
    "asin": "B004Q1GCFG",
    "name": "Basic eye brush set, 7 pieces",
    "brand": "Sigma Beauty",
    "price": 54.0,
    "categories": [
      "her"
    ],
    "keywords": "makeup brushes eyes beauty"
  },
  {
    "asin": "B07JPFJL8F",
    "name": "Treasure Within secret puzzle box",
    "brand": "Walnut Treasure",
    "price": 69.9,
    "categories": [
      "treats",
      "her"
    ],
    "keywords": "puzzle box jewelry gift wooden"
  },
  {
    "asin": "B0DQ5FK5T5",
    "name": "Play It Cool luxury perfume gift set for men",
    "brand": "Cristiano Ronaldo",
    "price": 60.32,
    "categories": [
      "him"
    ],
    "keywords": "cologne fragrance gift set mens"
  },
  {
    "asin": "B07RD81XJS",
    "name": "Men's Pro Diver quartz watch",
    "brand": "Invicta",
    "price": 75.95,
    "categories": [
      "him"
    ],
    "keywords": "watch mens accessory dive"
  },
  {
    "asin": "B00X0W9O0W",
    "name": "Johnson leather wallet with card holder",
    "brand": "Tommy Hilfiger",
    "price": 76.12,
    "categories": [
      "him"
    ],
    "keywords": "wallet leather mens"
  },
  {
    "asin": "B00UG0I27M",
    "name": "Men's floral embossed leather belt",
    "brand": "Ariat",
    "price": 60.0,
    "categories": [
      "him"
    ],
    "keywords": "belt leather western mens"
  },
  {
    "asin": "B0040QZU64",
    "name": "Pour Homme eau de toilette, 6.7 oz",
    "brand": "Versace",
    "price": 92.29,
    "categories": [
      "him"
    ],
    "keywords": "cologne fragrance mens"
  },
  {
    "asin": "B0CLX1573H",
    "name": "3900 electric shaver, Storm Blue",
    "brand": "Philips Norelco",
    "price": 73.49,
    "categories": [
      "him"
    ],
    "keywords": "shaver grooming electric mens"
  },
  {
    "asin": "B0C8WBS1FP",
    "name": "Cotton medium travel duffle bag",
    "brand": "Vera Bradley",
    "price": 93.98,
    "categories": [
      "her"
    ],
    "keywords": "travel bag duffle weekender"
  },
  {
    "asin": "B001CEEKZ4",
    "name": "135-piece household tool set",
    "brand": "Apollo Tools",
    "price": 54.58,
    "categories": [
      "him",
      "home"
    ],
    "keywords": "tools toolkit diy repair"
  },
  {
    "asin": "B00VYNEEZO",
    "name": "M12 cordless 1/4 in. hex screwdriver",
    "brand": "Milwaukee",
    "price": 84.49,
    "categories": [
      "him"
    ],
    "keywords": "tools cordless screwdriver diy"
  },
  {
    "asin": "B08M3F6G89",
    "name": "Precision BBQ tool set",
    "brand": "Weber",
    "price": 75.41,
    "categories": [
      "him",
      "home"
    ],
    "keywords": "grill bbq tools barbecue"
  },
  {
    "asin": "B092GTV77K",
    "name": "Mount Everest old fashioned whiskey glasses, set of 4",
    "brand": "LIITON",
    "price": 54.99,
    "categories": [
      "him",
      "treats"
    ],
    "keywords": "whiskey glasses rocks bar"
  },
  {
    "asin": "B00AMPJAOK",
    "name": "PowerView 10x50 binoculars",
    "brand": "Bushnell",
    "price": 77.62,
    "categories": [
      "him"
    ],
    "keywords": "binoculars outdoors hunting bird watching"
  },
  {
    "asin": "B06WD29DZ8",
    "name": "ProTac 2L-X rechargeable flashlight",
    "brand": "Streamlight",
    "price": 63.59,
    "categories": [
      "him"
    ],
    "keywords": "flashlight edc tactical"
  },
  {
    "asin": "B08SS2ZMC1",
    "name": "Maritime Triumph eau de cologne",
    "brand": "Tommy Bahama",
    "price": 84.0,
    "categories": [
      "him"
    ],
    "keywords": "cologne fragrance mens"
  },
  {
    "asin": "B00GOVR1ME",
    "name": "Men's rodeo wallet in oil tan leather",
    "brand": "Ariat",
    "price": 53.0,
    "categories": [
      "him"
    ],
    "keywords": "wallet leather western mens"
  },
  {
    "asin": "B00LDAT9BW",
    "name": "Mankind eau de toilette for men",
    "brand": "Kenneth Cole",
    "price": 87.42,
    "categories": [
      "him"
    ],
    "keywords": "cologne fragrance mens"
  },
  {
    "asin": "B0G3QR9292",
    "name": "Sonicare 5900 rechargeable electric toothbrush",
    "brand": "Philips",
    "price": 89.99,
    "categories": [
      "home",
      "her",
      "him"
    ],
    "keywords": "toothbrush oral care electric"
  },
  {
    "asin": "B00EKK1X1Q",
    "name": "Aeroccino3 milk frother",
    "brand": "Nespresso",
    "price": 69.99,
    "categories": [
      "home",
      "treats"
    ],
    "keywords": "milk frother coffee latte"
  },
  {
    "asin": "B01KQKG7NW",
    "name": "Java 12 oz French press",
    "brand": "Bodum",
    "price": 83.6,
    "categories": [
      "home",
      "treats"
    ],
    "keywords": "coffee french press brew"
  },
  {
    "asin": "B0CSQLHFW9",
    "name": "Pour-over brewer and carafe set",
    "brand": "Melitta",
    "price": 56.99,
    "categories": [
      "home",
      "treats"
    ],
    "keywords": "coffee pour over brew carafe"
  },
  {
    "asin": "B0HBNLGVCP",
    "name": "Bistro electric blade coffee grinder",
    "brand": "Bodum",
    "price": 70.0,
    "categories": [
      "home",
      "treats"
    ],
    "keywords": "coffee grinder beans kitchen"
  },
  {
    "asin": "B000IGOXLS",
    "name": "V60 Buono stovetop gooseneck kettle",
    "brand": "Hario",
    "price": 53.95,
    "categories": [
      "home",
      "treats"
    ],
    "keywords": "kettle pour over coffee tea"
  },
  {
    "asin": "B0758BQPY8",
    "name": "4-quart electric stand mixer",
    "brand": "Hamilton Beach",
    "price": 96.06,
    "categories": [
      "home"
    ],
    "keywords": "mixer baking kitchen"
  },
  {
    "asin": "B01N8RAZB1",
    "name": "Professional Plus 20-cup rice cooker",
    "brand": "Aroma",
    "price": 54.4,
    "categories": [
      "home"
    ],
    "keywords": "rice cooker steamer kitchen"
  },
  {
    "asin": "B00008GKDW",
    "name": "Deep camp Dutch oven, 8 qt",
    "brand": "Lodge",
    "price": 99.0,
    "categories": [
      "home",
      "him"
    ],
    "keywords": "cast iron dutch oven camping"
  },
  {
    "asin": "B07W5JN2PL",
    "name": "Everyday 3-piece cutting board set",
    "brand": "OXO Good Grips",
    "price": 51.42,
    "categories": [
      "home"
    ],
    "keywords": "cutting board kitchen prep"
  },
  {
    "asin": "B08DFGPTSK",
    "name": "Inspire 2 health and fitness tracker",
    "brand": "Fitbit",
    "price": 82.99,
    "categories": [
      "tech",
      "her",
      "him"
    ],
    "keywords": "fitness tracker activity sleep"
  },
  {
    "asin": "B07RQLTFZ2",
    "name": "OpenRun open-ear Bluetooth headphones (formerly Aeropex)",
    "brand": "Shokz",
    "price": 89.0,
    "categories": [
      "tech",
      "him"
    ],
    "keywords": "headphones bone conduction running"
  },
  {
    "asin": "B084TSLMC6",
    "name": "Ditoo retro pixel art Bluetooth speaker",
    "brand": "Divoom",
    "price": 79.99,
    "categories": [
      "tech",
      "her"
    ],
    "keywords": "speaker pixel art desk retro"
  },
  {
    "asin": "B08G1ZBKGP",
    "name": "Hesh ANC wireless noise cancelling headphones",
    "brand": "Skullcandy",
    "price": 89.24,
    "categories": [
      "tech"
    ],
    "keywords": "headphones wireless noise cancelling"
  },
  {
    "asin": "B0HM2KR5HN",
    "name": "Echo Spot smart alarm clock",
    "brand": "Amazon Echo",
    "price": 89.98,
    "categories": [
      "tech",
      "home"
    ],
    "keywords": "alexa speaker alarm clock nightstand"
  },
  {
    "asin": "B00SAYCXWG",
    "name": "Cloud II wired gaming headset",
    "brand": "HyperX",
    "price": 59.95,
    "categories": [
      "tech",
      "him"
    ],
    "keywords": "gaming headset headphones pc ps5"
  },
  {
    "asin": "B08BFF4C7J",
    "name": "Huntsman Mini 60% gaming keyboard",
    "brand": "Razer",
    "price": 67.0,
    "categories": [
      "tech"
    ],
    "keywords": "keyboard gaming optical"
  },
  {
    "asin": "B084W6W9WB",
    "name": "Viper Mini ultralight gaming mouse",
    "brand": "Razer",
    "price": 65.95,
    "categories": [
      "tech"
    ],
    "keywords": "gaming mouse pc"
  },
  {
    "asin": "B006JH8T3S",
    "name": "HD Pro Webcam C920",
    "brand": "Logitech",
    "price": 59.8,
    "categories": [
      "tech"
    ],
    "keywords": "webcam video calls streaming"
  },
  {
    "asin": "B07TYKS8SF",
    "name": "V50X 4K WiFi action camera",
    "brand": "Akaso",
    "price": 84.99,
    "categories": [
      "tech",
      "him"
    ],
    "keywords": "action camera 4k waterproof"
  },
  {
    "asin": "B06WWLJ7KY",
    "name": "Instax Mini 9 instant camera, Smokey White",
    "brand": "Fujifilm Instax",
    "price": 91.6,
    "categories": [
      "tech",
      "her",
      "kids"
    ],
    "keywords": "camera instant photos"
  },
  {
    "asin": "B07FYYQDWH",
    "name": "Thomas Kinkade Disney Dreams jigsaw puzzle",
    "brand": "Schmidt",
    "price": 52.9,
    "categories": [
      "treats"
    ],
    "keywords": "jigsaw puzzle disney family"
  },
  {
    "asin": "B084HCHVYR",
    "name": "Garden of Delights 2000-piece jigsaw puzzle",
    "brand": "Educa",
    "price": 78.2,
    "categories": [
      "treats"
    ],
    "keywords": "jigsaw puzzle 2000 piece"
  },
  {
    "asin": "B01MTG2QY2",
    "name": "Sagrada board game",
    "brand": "Floodgate Games",
    "price": 61.49,
    "categories": [
      "treats"
    ],
    "keywords": "board game dice strategy"
  },
  {
    "asin": "B09HTT121P",
    "name": "Music Shop and Holiday Jitters jigsaw puzzle set",
    "brand": "Jumbo",
    "price": 91.44,
    "categories": [
      "treats"
    ],
    "keywords": "jigsaw puzzle jan van haasteren"
  },
  {
    "asin": "B085878WLK",
    "name": "Super Mario Adventures with Mario starter course",
    "brand": "LEGO",
    "price": 59.99,
    "categories": [
      "kids",
      "him"
    ],
    "keywords": "lego mario building set"
  },
  {
    "asin": "B07Q2WB3D3",
    "name": "Star Wars AT-ST Raider 75254",
    "brand": "LEGO",
    "price": 60.95,
    "categories": [
      "kids",
      "him"
    ],
    "keywords": "lego star wars building set"
  },
  {
    "asin": "B09BNXY2T3",
    "name": "Technic Monster Jam Megalodon 42134",
    "brand": "LEGO",
    "price": 74.49,
    "categories": [
      "kids",
      "him"
    ],
    "keywords": "lego technic monster truck"
  },
  {
    "asin": "B0858VNX4N",
    "name": "Harry Potter 4 Privet Drive 75968",
    "brand": "LEGO",
    "price": 89.89,
    "categories": [
      "kids",
      "him"
    ],
    "keywords": "lego harry potter building set"
  },
  {
    "asin": "B07BHGZRKM",
    "name": "DUPLO Minnie's Birthday Party 10873",
    "brand": "LEGO",
    "price": 69.95,
    "categories": [
      "kids"
    ],
    "keywords": "lego duplo toddler minnie"
  },
  {
    "asin": "B008PEKYA4",
    "name": "Light STEM electronics kit, 175+ projects",
    "brand": "Snap Circuits",
    "price": 77.47,
    "categories": [
      "kids",
      "tech"
    ],
    "keywords": "stem electronics kit learning"
  },
  {
    "asin": "B0FGQLH62M",
    "name": "Paper flower science kit",
    "brand": "Crayola",
    "price": 58.03,
    "categories": [
      "kids"
    ],
    "keywords": "science craft kit color changing"
  },
  {
    "asin": "B08WNBYQC9",
    "name": "Tune 660NC noise cancelling headphones",
    "brand": "JBL",
    "price": 88.75,
    "categories": [
      "tech"
    ],
    "keywords": "headphones wireless noise cancelling"
  },
  {
    "asin": "B07NGX7TDN",
    "name": "Fashionistas doll and ultimate closet playset",
    "brand": "Barbie",
    "price": 68.99,
    "categories": [
      "kids"
    ],
    "keywords": "doll clothes playset"
  },
  {
    "asin": "B074RPD49S",
    "name": "Track Builder multi-loop box playset",
    "brand": "Hot Wheels",
    "price": 64.95,
    "categories": [
      "kids"
    ],
    "keywords": "toy cars track set"
  },
  {
    "asin": "B07MBK23M2",
    "name": "Fortnite AR-L Elite dart blaster",
    "brand": "Nerf",
    "price": 52.95,
    "categories": [
      "kids"
    ],
    "keywords": "blaster toy fortnite darts"
  },
  {
    "asin": "B074DLBP91",
    "name": "WellieWishers Camille 14.5-inch doll",
    "brand": "American Girl",
    "price": 69.99,
    "categories": [
      "kids"
    ],
    "keywords": "doll toy girls"
  },
  {
    "asin": "B002NGOH1W",
    "name": "Basic 30-piece magnetic building set",
    "brand": "Magformers",
    "price": 76.99,
    "categories": [
      "kids"
    ],
    "keywords": "magnetic tiles building stem"
  },
  {
    "asin": "B01MA5AJY9",
    "name": "Dominion Big Box, 2nd edition",
    "brand": "Rio Grande Games",
    "price": 67.4,
    "categories": [
      "treats"
    ],
    "keywords": "deck building card game"
  },
  {
    "asin": "B09H23M384",
    "name": "Betrayal at House on the Hill, 3rd edition",
    "brand": "Avalon Hill",
    "price": 56.0,
    "categories": [
      "treats"
    ],
    "keywords": "board game cooperative horror"
  },
  {
    "asin": "B001QU2B0U",
    "name": "Map of the World from 1650, 2000-piece jigsaw puzzle",
    "brand": "Ravensburger",
    "price": 71.8,
    "categories": [
      "treats"
    ],
    "keywords": "jigsaw puzzle map"
  },
  {
    "asin": "B078XYBX51",
    "name": "Falcon Deluxe Village Life jigsaw puzzle",
    "brand": "Jumbo",
    "price": 77.82,
    "categories": [
      "treats"
    ],
    "keywords": "jigsaw puzzle falcon"
  },
  {
    "asin": "B09GV8LQ4T",
    "name": "Scented candles gift set",
    "brand": "WoodWick",
    "price": 71.9,
    "categories": [
      "her",
      "home"
    ],
    "keywords": "candles gift set fragrance"
  },
  {
    "asin": "B08YB7KR6M",
    "name": "Tourmaline ceramic flat iron, 1 inch",
    "brand": "CHI",
    "price": 88.75,
    "categories": [
      "her"
    ],
    "keywords": "hair straightener styling"
  },
  {
    "asin": "B000WZR4CU",
    "name": "Elixir des Merveilles eau de parfum",
    "brand": "Hermès",
    "price": 98.01,
    "categories": [
      "her"
    ],
    "keywords": "fragrance perfume women luxury"
  },
  {
    "asin": "B0F4M9VFVD",
    "name": "Nighttime Experts 3-piece travel skin care set",
    "brand": "Estée Lauder",
    "price": 76.5,
    "categories": [
      "her"
    ],
    "keywords": "skincare set travel"
  },
  {
    "asin": "B003OBZ5P2",
    "name": "Women's Cozy Knit slippers",
    "brand": "UGG",
    "price": 94.9,
    "categories": [
      "her"
    ],
    "keywords": "slippers cozy winter"
  },
  {
    "asin": "B0BG8RZDHT",
    "name": "Sally crossbody bag, Nightmare Before Christmas",
    "brand": "Loungefly",
    "price": 88.99,
    "categories": [
      "her"
    ],
    "keywords": "purse bag disney christmas"
  },
  {
    "asin": "B079TY8G28",
    "name": "Women's diamond dial bracelet watch",
    "brand": "Anne Klein",
    "price": 85.0,
    "categories": [
      "her"
    ],
    "keywords": "watch jewelry womens"
  },
  {
    "asin": "B016R92L9K",
    "name": "Eco-Drive Axiom women's watch",
    "brand": "Citizen",
    "price": 325.0,
    "categories": [
      "her"
    ],
    "keywords": "womens watch ecodrive axiom womens watch stainless steel crystal"
  },
  {
    "asin": "B0DC7RR5PB",
    "name": "Ladies' Eco-Drive Sport Casual watch, 37.7 mm",
    "brand": "Citizen",
    "price": 350.0,
    "categories": [
      "her"
    ],
    "keywords": "womens watch ladies ecodrive sport casual 377mm stainless steel fe613805b"
  },
  {
    "asin": "B0BYF321BQ",
    "name": "Greyson women's watch",
    "brand": "Coach",
    "price": 128.73,
    "categories": [
      "her"
    ],
    "keywords": "womens watch greyson womens watch"
  },
  {
    "asin": "B000C1Z5AW",
    "name": "Pleasures eau de parfum spray",
    "brand": "Estée Lauder",
    "price": 102.0,
    "categories": [
      "her"
    ],
    "keywords": "womens perfume luxury este lauder pleasures eau de parfum spray with notes of lilies white"
  },
  {
    "asin": "B00KYAYL2E",
    "name": "Viva La Juicy Gold eau de parfum",
    "brand": "Juicy Couture",
    "price": 109.65,
    "categories": [
      "her"
    ],
    "keywords": "womens perfume luxury juicy couture viva la juicy gold eau de parfum womens perfume with n"
  },
  {
    "asin": "B08F9ZQ52X",
    "name": "Idôle eau de parfum",
    "brand": "Lancôme",
    "price": 133.45,
    "categories": [
      "her"
    ],
    "keywords": "womens perfume luxury lancme idle eau de parfum  fresh  floral womens perfume  34 fl oz"
  },
  {
    "asin": "B08FYFFH5Q",
    "name": "Rose Gold extra-long 1.5-inch flat iron",
    "brand": "Hot Tools",
    "price": 104.99,
    "categories": [
      "her"
    ],
    "keywords": "hair straightener premium hot tools professional rose gold extra long flat iron 15 plate"
  },
  {
    "asin": "B07P5XLPZ1",
    "name": "Smooth 1.25-inch ceramic flat iron",
    "brand": "Neuro by Paul Mitchell",
    "price": 155.0,
    "categories": [
      "her"
    ],
    "keywords": "hair straightener premium neuro by paul mitchell smooth 125 ceramic straightening  styling"
  },
  {
    "asin": "B07964J5BG",
    "name": "Classic Tourmaline 1.5-inch flat iron",
    "brand": "CHI",
    "price": 104.08,
    "categories": [
      "her"
    ],
    "keywords": "hair straightener premium chi classic tourmaline ceramic 15 hairstyling iron"
  },
  {
    "asin": "B00NCFU988",
    "name": "Unclipped 3-in-1 curling wand",
    "brand": "Paul Mitchell",
    "price": 120.0,
    "categories": [
      "her"
    ],
    "keywords": "curling iron set paul mitchell unclipped 3in 1 ceramic interchangeable curling wand for mu"
  },
  {
    "asin": "B07PRC3959",
    "name": "Clean Pro facial cleansing brush",
    "brand": "PMD Beauty",
    "price": 152.15,
    "categories": [
      "her"
    ],
    "keywords": "facial cleansing device pmd beauty clean pro  electric facial cleansing brush smart facial"
  },
  {
    "asin": "B0CLSG62N7",
    "name": "Heavenly puffer jacket (women's)",
    "brand": "Columbia",
    "price": 145.0,
    "categories": [
      "her"
    ],
    "keywords": "womens puffer jacket womens heavenly puffer jacket"
  },
  {
    "asin": "B095J6MLZM",
    "name": "Butterfly 2-piece carry-on spinner luggage set",
    "brand": "World Traveler",
    "price": 159.99,
    "categories": [
      "her",
      "him"
    ],
    "keywords": "womens luggage set butterfly 2piece carryon spinner luggage set"
  },
  {
    "asin": "B01IPT25BY",
    "name": "Marine Star Series A chronograph watch (men's)",
    "brand": "Bulova",
    "price": 321.03,
    "categories": [
      "him"
    ],
    "keywords": "mens watch mens marine star series a 6hand chronograph quartz black strap watch 100m"
  },
  {
    "asin": "B07PGHH1JM",
    "name": "Marine Star Series A automatic watch (men's)",
    "brand": "Bulova",
    "price": 675.0,
    "categories": [
      "him"
    ],
    "keywords": "mens automatic watch mens marine star series a automatic watch with orange silicone strap"
  },
  {
    "asin": "B08KFK3QWM",
    "name": "Yukon Extremes insulated active jacket (men's)",
    "brand": "Carhartt",
    "price": 209.99,
    "categories": [
      "him"
    ],
    "keywords": "mens winter jacket mens yukon extremes loose fit insulated active jac"
  },
  {
    "asin": "B07QYWDPVC",
    "name": "Rambler Patriot boots",
    "brand": "ARIAT",
    "price": 189.95,
    "categories": [
      "him"
    ],
    "keywords": "mens boots leather rambler patriot"
  },
  {
    "asin": "B000CCZ7ZE",
    "name": "Polo Blue eau de toilette",
    "brand": "Ralph Lauren",
    "price": 136.0,
    "categories": [
      "him"
    ],
    "keywords": "mens cologne luxury ralph lauren polo blue eau de toilette  fresh citrusy cologne for men"
  },
  {
    "asin": "B00384YBE6",
    "name": "1 Million eau de toilette",
    "brand": "Rabanne",
    "price": 172.0,
    "categories": [
      "him"
    ],
    "keywords": "mens cologne luxury rabanne 1 million eau de toilette for men  68 oz"
  },
  {
    "asin": "B0CV9JWD39",
    "name": "5 Star Align cordless beard trimmer",
    "brand": "Wahl",
    "price": 119.99,
    "categories": [
      "him"
    ],
    "keywords": "beard trimmer premium wahl professional 5 star align cordless beard trimmer narrow tblade"
  },
  {
    "asin": "B01LQ95MAG",
    "name": "Cordless beard trimmer",
    "brand": "Bevel",
    "price": 148.41,
    "categories": [
      "him"
    ],
    "keywords": "beard trimmer premium bevel cordless beard trimmer for men 6 hour rechargeable battery"
  },
  {
    "asin": "B08QSL1PJJ",
    "name": "SiM 2 Max fairway wood",
    "brand": "TaylorMade",
    "price": 249.99,
    "categories": [
      "him"
    ],
    "keywords": "golf club taylormade sim 2 max fairway"
  },
  {
    "asin": "B0DWNJM337",
    "name": "A1-Slope laser rangefinder",
    "brand": "Bushnell",
    "price": 237.49,
    "categories": [
      "him"
    ],
    "keywords": "golf rangefinder bushnell golf a1slope laser rangefinder"
  },
  {
    "asin": "B088X3MJHF",
    "name": "Tour V5 Patriot Pack rangefinder",
    "brand": "Bushnell",
    "price": 299.99,
    "categories": [
      "him"
    ],
    "keywords": "golf rangefinder bushnell golf tour v5 patriot pack black"
  },
  {
    "asin": "B07XYQXKGS",
    "name": "Carbon spinning reel and rod combo",
    "brand": "Ugly Stik",
    "price": 139.95,
    "categories": [
      "him"
    ],
    "keywords": "fishing rod reel combo ugly stik carbon spinning reel and fishing rod combo"
  },
  {
    "asin": "B00VFH1RQS",
    "name": "Instant Cabin tent",
    "brand": "CORE",
    "price": 249.99,
    "categories": [
      "him"
    ],
    "keywords": "camping tent core instant cabin tent"
  },
  {
    "asin": "B0CHN4NB83",
    "name": "Celsius XXL cold-weather sleeping bag",
    "brand": "Teton",
    "price": 109.99,
    "categories": [
      "him"
    ],
    "keywords": "sleeping bag teton celsius xxl sleeping bag cold weather sleeping bags for adults and kids"
  },
  {
    "asin": "B00008ZPGS",
    "name": "Marine 7x50 binoculars",
    "brand": "Steiner",
    "price": 321.86,
    "categories": [
      "him"
    ],
    "keywords": "binoculars steiner marine binoculars for adults and kids 7x50 binoculars for bird watching"
  },
  {
    "asin": "B07YB2RZ6M",
    "name": "20V MAX cordless drill/driver kit",
    "brand": "DEWALT",
    "price": 165.66,
    "categories": [
      "him"
    ],
    "keywords": "cordless drill set dewalt 20v max cordless drilldriver kit with screwdriverdrill bit set 1"
  },
  {
    "asin": "B01BHJE0J4",
    "name": "192-piece mechanics tool set",
    "brand": "DEWALT",
    "price": 159.98,
    "categories": [
      "him"
    ],
    "keywords": "tool set mechanics dewalt 192 pcs mechanics tool set 12 14 38 socket set sae and metric so"
  },
  {
    "asin": "B000NHZW6M",
    "name": "Rescue Tool Swiss Army knife",
    "brand": "Victorinox",
    "price": 109.39,
    "categories": [
      "him"
    ],
    "keywords": "pocket knife premium victorinox rescue tool swiss army knife  13 functions  fluorescent ye"
  },
  {
    "asin": "B00FKE67V2",
    "name": "Smokey Mountain 14-inch charcoal smoker",
    "brand": "Weber",
    "price": 289.0,
    "categories": [
      "him"
    ],
    "keywords": "grill smoker weber smokey mountain cooker smoker 14 charcoal smoker"
  },
  {
    "asin": "B00GJEPTJS",
    "name": "AKORN 20-inch kamado charcoal grill",
    "brand": "Char-Griller",
    "price": 364.25,
    "categories": [
      "him"
    ],
    "keywords": "grill smoker chargriller akorn 20inch kamado charcoal grill and smoker triplewall insulate"
  },
  {
    "asin": "B00FWKVGQ0",
    "name": "Firebowl smokeless fire pit",
    "brand": "Outland Living",
    "price": 214.99,
    "categories": [
      "him"
    ],
    "keywords": "portable fire pit outland living firebowl smokeless fire pit round outdoor portable propan"
  },
  {
    "asin": "B00TNS8HMI",
    "name": "Firebowl 870 smokeless propane fire pit",
    "brand": "Outland Living",
    "price": 159.99,
    "categories": [
      "him"
    ],
    "keywords": "portable fire pit outland living firebowl 870 premium 19 autoignition smokeless propane fi"
  },
  {
    "asin": "B0GM29C6PW",
    "name": "Active 3 Premium GPS smartwatch",
    "brand": "Amazfit",
    "price": 169.99,
    "categories": [
      "tech",
      "him",
      "her"
    ],
    "keywords": "fitness tracker premium amazfit active 3 premium watch 45mm gps 12 day battery no subscrip"
  },
  {
    "asin": "B086192LQD",
    "name": "Wireless speakers, set of 2",
    "brand": "Roku",
    "price": 149.99,
    "categories": [
      "tech"
    ],
    "keywords": "soundbar roku wireless speakers set of 2 pack of 1"
  },
  {
    "asin": "B08FQTGFT5",
    "name": "BlackWidow V3 mechanical gaming keyboard",
    "brand": "Razer",
    "price": 139.99,
    "categories": [
      "tech",
      "him"
    ],
    "keywords": "mechanical gaming keyboard razer blackwidow v3 mechanical gaming keyboard green mechanical"
  },
  {
    "asin": "B0CS9CHZX3",
    "name": "ROG Falchion RX wireless gaming keyboard",
    "brand": "ASUS ROG",
    "price": 161.99,
    "categories": [
      "tech",
      "him"
    ],
    "keywords": "mechanical gaming keyboard asus rog falchion rx low profile wireless gaming keyboard  65 c"
  },
  {
    "asin": "B0972G9GL9",
    "name": "G Pro wireless gaming mouse",
    "brand": "Logitech",
    "price": 129.99,
    "categories": [
      "tech",
      "him"
    ],
    "keywords": "gaming mouse logitech g pro wireless gaming mouse  league of legends edition"
  },
  {
    "asin": "B0FPPWKMGK",
    "name": "Battery Doorbell 4K Pro",
    "brand": "Ring",
    "price": 249.99,
    "categories": [
      "tech",
      "home"
    ],
    "keywords": "video doorbell ring battery doorbell 4k pro newest model deep silver"
  },
  {
    "asin": "B0DQYH3NF4",
    "name": "PureA300 HEPA air purifier",
    "brand": "Frigidaire",
    "price": 109.0,
    "categories": [
      "home",
      "tech"
    ],
    "keywords": "air purifier frigidaire purea300 hepa air purifier for small bedrooms covers up to 850 sq"
  },
  {
    "asin": "B0BNDM2RNG",
    "name": "Air purifier for home and bedrooms, washable pre-filter",
    "brand": "LEVOIT",
    "price": 119.99,
    "categories": [
      "home",
      "tech"
    ],
    "keywords": "air purifier levoit air purifier for home pets bedroom washable prefilter"
  },
  {
    "asin": "B0DT46SDQ4",
    "name": "8L smart humidifier for large rooms",
    "brand": "DREO",
    "price": 119.99,
    "categories": [
      "home",
      "tech"
    ],
    "keywords": "humidifier dreo 8l smart humidifier large room 80h runtime cool  warm mist hm717s"
  },
  {
    "asin": "B0B1X7G9J2",
    "name": "Comfort and Security smart thermostat bundle",
    "brand": "ecobee",
    "price": 319.98,
    "categories": [
      "home",
      "tech"
    ],
    "keywords": "smart thermostat ecobee comfort and security bundle smart thermostat premium  smartsensor"
  },
  {
    "asin": "B0G3QTSV56",
    "name": "6700 rechargeable electric toothbrush",
    "brand": "Philips Sonicare",
    "price": 169.99,
    "categories": [
      "tech",
      "her",
      "him"
    ],
    "keywords": "electric toothbrush philips sonicare 6700 rechargeable electric toothbrush 3 brush head wh"
  },
  {
    "asin": "B0D54NY3NP",
    "name": "Rubber-coated dumbbell weights",
    "brand": "CAP",
    "price": 134.99,
    "categories": [
      "him"
    ],
    "keywords": "dumbbell adjustable cap rubber coated dumbbell weights free weights for home gym strength"
  },
  {
    "asin": "B0CMRCCGXB",
    "name": "Smart magnetic rowing machine",
    "brand": "Sunny Health & Fitness",
    "price": 399.99,
    "categories": [
      "him"
    ],
    "keywords": "rowing machine sunny health  fitness smart magnetic rowing machine fullbody workout"
  },
  {
    "asin": "B0G2T4HQ1L",
    "name": "Icons Road Bike 11380",
    "brand": "LEGO",
    "price": 129.95,
    "categories": [
      "kids"
    ],
    "keywords": "lego icons icons road bike 11380"
  },
  {
    "asin": "B0G2T2G6GW",
    "name": "Creator 3 in 1 Iconic Pirate Ship 31387",
    "brand": "LEGO",
    "price": 109.95,
    "categories": [
      "kids"
    ],
    "keywords": "lego icons creator 3 in 1 iconic pirate ship 31387"
  },
  {
    "asin": "B0CNTJRC18",
    "name": "The Board Game",
    "brand": "Metal Gear Solid",
    "price": 124.99,
    "categories": [
      "treats"
    ],
    "keywords": "board game strategy metal gear solid the board game"
  },
  {
    "asin": "B00Z4HX0G0",
    "name": "Skymax 102 mm Maksutov-Cassegrain telescope",
    "brand": "Sky-Watcher",
    "price": 299.0,
    "categories": [
      "treats",
      "kids"
    ],
    "keywords": "telescope skywatcher skymax 102mm maksutovcassegrain  large aperture compoundstyle reflect"
  },
  {
    "asin": "B00AM5XB5O",
    "name": "M150C 1000X cordless LED microscope",
    "brand": "AmScope",
    "price": 114.99,
    "categories": [
      "kids",
      "treats"
    ],
    "keywords": "microscope amscope m150c1000x allmetal optical glass lenses cordless led"
  },
  {
    "asin": "B0F9W583J5",
    "name": "Electric scooter for kids 6-12",
    "brand": "Gotrax",
    "price": 101.99,
    "categories": [
      "kids"
    ],
    "keywords": "kids electric scooter gotrax electric scooter for kids 612 max 375 mile  75mphthumb contro"
  },
  {
    "asin": "B09NY7FDTT",
    "name": "Electric scooter for kids 4-7",
    "brand": "Gotrax",
    "price": 101.99,
    "categories": [
      "kids"
    ],
    "keywords": "kids electric scooter gotrax electric scooter for kids 47 max 3 mile  6mphthumb control"
  },
  {
    "asin": "B0DB5SGHX2",
    "name": "C2 kids eKickScooter",
    "brand": "Segway",
    "price": 159.99,
    "categories": [
      "kids"
    ],
    "keywords": "kids electric scooter segway segway c2 series kids ekickscooter"
  },
  {
    "asin": "B07Y94W69D",
    "name": "Ultimate Garage track playset with 2 cars",
    "brand": "Hot Wheels",
    "price": 127.86,
    "categories": [
      "kids"
    ],
    "keywords": "hot wheels set ultimate garage track playset  2 164 scale toy cars"
  },
  {
    "asin": "B0916BH873",
    "name": "Timeless Trends play kitchen",
    "brand": "Step2",
    "price": 139.99,
    "categories": [
      "kids"
    ],
    "keywords": "play kitchen step2 timeless trends kitchen kids play kitchen with lights  sounds"
  },
  {
    "asin": "B01B1V4FVQ",
    "name": "Wooden chef's pretend-play toy kitchen",
    "brand": "Melissa & Doug",
    "price": 139.99,
    "categories": [
      "kids"
    ],
    "keywords": "play kitchen melissa  doug wooden chefs pretend play toy kitchen with ice cube dispenser"
  },
  {
    "asin": "B00712NXAE",
    "name": "Wooden gourmet grill and shish kabob playset",
    "brand": "Hape",
    "price": 129.21,
    "categories": [
      "kids"
    ],
    "keywords": "play kitchen hape wooden gourmet grill and shish kabob pretend playset cooking sets with p"
  },
  {
    "asin": "B07G32BZNZ",
    "name": "So Stylish Mansion wooden dollhouse",
    "brand": "KidKraft",
    "price": 199.99,
    "categories": [
      "kids"
    ],
    "keywords": "dollhouse kidkraft so stylish mansion wooden midcentury 360play dollhouse with wheeled bas"
  },
  {
    "asin": "B06XFQG2GN",
    "name": "Wooden Shimmer Mansion dollhouse",
    "brand": "KidKraft",
    "price": 229.99,
    "categories": [
      "kids"
    ],
    "keywords": "dollhouse kidkraft wooden dollhouse shimmer mansion for 12 dolls"
  },
  {
    "asin": "B08XB2HDPK",
    "name": "Central Station train set",
    "brand": "BRIO",
    "price": 169.99,
    "categories": [
      "kids"
    ],
    "keywords": "train set brio central station set  interactive wooden train track set"
  },
  {
    "asin": "B07QXM2V9Y",
    "name": "Wooden Railway 130-piece train set",
    "brand": "Melissa & Doug",
    "price": 105.99,
    "categories": [
      "kids"
    ],
    "keywords": "train set melissa  doug wooden railway 130piece train set"
  },
  {
    "asin": "B000GG4AUY",
    "name": "3-piece kids drum set with throne",
    "brand": "Music Alley",
    "price": 104.99,
    "categories": [
      "kids"
    ],
    "keywords": "drum set kids music alley 3 piece kids drum set with throne cymbal  sticks blue"
  },
  {
    "asin": "B0002D01IQ",
    "name": "SG Special electric guitar, black",
    "brand": "Epiphone",
    "price": 199.0,
    "categories": [
      "him",
      "treats"
    ],
    "keywords": "electric guitar epiphone sg special electric guitar black"
  },
  {
    "asin": "B01367UHU6",
    "name": "Pure stemless Bordeaux glasses, set of 6",
    "brand": "Zwiesel Glas",
    "price": 101.95,
    "categories": [
      "treats",
      "home"
    ],
    "keywords": "wine gift set zwiesel glas pure stemless bordeaux glass set of 6 red wine tumbler for bord"
  },
  {
    "asin": "B06ZYSM2GR",
    "name": "Essenza Mini coffee and espresso machine",
    "brand": "Nespresso",
    "price": 162.0,
    "categories": [
      "home",
      "treats"
    ],
    "keywords": "espresso machine nespresso essenza mini coffee and espresso machine by delonghi 1150 watts"
  },
  {
    "asin": "B01M68FHZ4",
    "name": "CitiZ coffee and espresso machine",
    "brand": "Nespresso",
    "price": 349.99,
    "categories": [
      "home",
      "treats"
    ],
    "keywords": "espresso machine nespresso citiz coffee and espresso machine by delonghi with milk frother"
  },
  {
    "asin": "B08JH6K5PY",
    "name": "KCG8433 burr coffee grinder",
    "brand": "KitchenAid",
    "price": 139.95,
    "categories": [
      "home",
      "treats"
    ],
    "keywords": "coffee grinder burr kitchenaid burr coffee grinder kcg8433 matte black"
  },
  {
    "asin": "B098RD17LG",
    "name": "Blender",
    "brand": "Ninja",
    "price": 109.99,
    "categories": [
      "home"
    ],
    "keywords": "blender high speed ninja blender smoothies and shakes 1000w 72oz pitcher black nj601amz"
  },
  {
    "asin": "B0H12TP6SQ",
    "name": "DualZone Air Fryer",
    "brand": "Ninja",
    "price": 129.99,
    "categories": [
      "home"
    ],
    "keywords": "air fryer ninja dualzone air fryer 8 qt 6in1 grey dz801"
  },
  {
    "asin": "B0CCS2TH8Q",
    "name": "Dual 9-qt air fryer",
    "brand": "Cosori",
    "price": 169.99,
    "categories": [
      "home"
    ],
    "keywords": "air fryer cosori dual air fryer 9qt 10in1sync cook  finish max 450f"
  },
  {
    "asin": "B0GWFWHPC8",
    "name": "French Door Premier air fry oven",
    "brand": "Ninja",
    "price": 299.99,
    "categories": [
      "home"
    ],
    "keywords": "air fryer ninja french door premier air fry oven 10in1 cyberspace fo101bl"
  },
  {
    "asin": "B09VJJX2MF",
    "name": "Sicilia 8-piece nonstick cookware set",
    "brand": "Tramontina",
    "price": 134.95,
    "categories": [
      "home"
    ],
    "keywords": "cookware set tramontina sicilia 8pc non stick pots and pans set with glass lids"
  },
  {
    "asin": "B0FKQNJKLX",
    "name": "NL-EAC10WA micom rice cooker, 5.5 cups",
    "brand": "Zojirushi",
    "price": 199.99,
    "categories": [
      "home"
    ],
    "keywords": "rice cooker zojirushi nleac10wa micom rice cooker  warmer 55 cups white"
  },
  {
    "asin": "B00KDNKTJG",
    "name": "JBV-A10U micom rice cooker, 5.5 cups",
    "brand": "Tiger",
    "price": 134.99,
    "categories": [
      "home"
    ],
    "keywords": "rice cooker tiger jbva10u 55cup micom rice cooker with tacook food steamer tray"
  },
  {
    "asin": "B0924GVJTS",
    "name": "20-in-1 2-lb bread machine",
    "brand": "Neretva",
    "price": 119.99,
    "categories": [
      "home"
    ],
    "keywords": "bread machine neretva 20in1 2lb bread maker metal bread machine with dual heater green"
  },
  {
    "asin": "B0DWTFBFWT",
    "name": "Artisan pizza oven",
    "brand": "Ninja",
    "price": 229.95,
    "categories": [
      "home"
    ],
    "keywords": "pizza oven ninja artisan pizza oven 12in pizza in 3min 700f 5in1 gray mo201"
  },
  {
    "asin": "B08J518CXD",
    "name": "Food dehydrator with 6 stainless trays",
    "brand": "Cosori",
    "price": 154.98,
    "categories": [
      "home"
    ],
    "keywords": "food dehydrator cosori food dehydrator machine50 recipes 6 stainless steel trays with digi"
  },
  {
    "asin": "B00QSJRSM0",
    "name": "6-bottle glass-door wine cooler",
    "brand": "Koolatron",
    "price": 149.0,
    "categories": [
      "home"
    ],
    "keywords": "wine fridge koolatron 6 bottle wine cooler fridge refrigerator glass door black"
  },
  {
    "asin": "B07ZQHCPNX",
    "name": "12-bottle stainless slim wine fridge",
    "brand": "Nutrichef",
    "price": 197.99,
    "categories": [
      "home"
    ],
    "keywords": "wine fridge nutrichef 12 bottle stainless steel slim wine fridge"
  },
  {
    "asin": "B0D1DYB15R",
    "name": "Deluxe 19-piece cocktail set",
    "brand": "Barfly",
    "price": 204.6,
    "categories": [
      "treats"
    ],
    "keywords": "cocktail kit barfly deluxe cocktail set 19piece antique gold"
  },
  {
    "asin": "B01M9CK9H2",
    "name": "Professional barware set by Charles Joly",
    "brand": "Crafthouse by Fortessa",
    "price": 139.95,
    "categories": [
      "treats"
    ],
    "keywords": "cocktail kit crafthouse by fortessa professional barwarebar tools by charles joly boston s"
  },
  {
    "asin": "B07CB7L6NZ",
    "name": "Vivian 21-inch carry-on spinner luggage",
    "brand": "Juicy Couture",
    "price": 127.4,
    "categories": [
      "her",
      "home"
    ],
    "keywords": "suitcase vivian 21 spinner carryon luggage marble web"
  },
  {
    "asin": "B082HJ224S",
    "name": "Ansley slippers (women's)",
    "brand": "UGG",
    "price": 119.95,
    "categories": [
      "her"
    ],
    "keywords": "slippers premium womens ansley slipper chestnut 07"
  },
  {
    "asin": "B007206FW8",
    "name": "Tayla rectangular sunglasses (women's)",
    "brand": "kate spade",
    "price": 104.99,
    "categories": [
      "her"
    ],
    "keywords": "sunglasses womens ks tayla 2s rectangular sunglasses"
  },
  {
    "asin": "B00346VLGE",
    "name": "Clubmaster RB3016 sunglasses",
    "brand": "Ray-Ban",
    "price": 191.0,
    "categories": [
      "her",
      "him"
    ],
    "keywords": "sunglasses rb3016 clubmaster w0366 51mm tortoise on goldcrystal lens g15 green square sung"
  },
  {
    "asin": "B0F9J7YTT6",
    "name": "Una Angelic crystal necklace",
    "brand": "Swarovski",
    "price": 307.2,
    "categories": [
      "her"
    ],
    "keywords": "womens swarovski necklace una angelic allaround crystal necklace collection"
  },
  {
    "asin": "B0DQ54X5XM",
    "name": "Ariana Grande heart tennis-style crystal necklace",
    "brand": "Swarovski",
    "price": 350.0,
    "categories": [
      "her"
    ],
    "keywords": "womens swarovski necklace ariana grande heart allaround tennis style crystal necklace in r"
  },
  {
    "asin": "B0C7VG2K2L",
    "name": "Small Town bucket bag",
    "brand": "Coach",
    "price": 250.0,
    "categories": [
      "her"
    ],
    "keywords": "womens coach purse womens small town bucket"
  },
  {
    "asin": "B004D4S7AY",
    "name": "Riley multifunction women's watch",
    "brand": "Fossil",
    "price": 122.5,
    "categories": [
      "her"
    ],
    "keywords": "womens fossil watch womens watch riley quartz stainless steel multifunction watch for wome"
  },
  {
    "asin": "B0DPQ1M9Z6",
    "name": "Jet Ski snow jacket (women's)",
    "brand": "Roxy",
    "price": 109.98,
    "categories": [
      "her"
    ],
    "keywords": "womens north face jacket womens jet ski jacket"
  },
  {
    "asin": "B00TQ0A316",
    "name": "Nano Titanium digital flat iron",
    "brand": "BaBylissPRO",
    "price": 109.99,
    "categories": [
      "her"
    ],
    "keywords": "womens dyson hair nano titanium flat iron hair straightener digital flat iron for pro salo"
  },
  {
    "asin": "B0FDT1WVVK",
    "name": "FlexStyle air multi-styler and dryer",
    "brand": "Shark",
    "price": 269.99,
    "categories": [
      "her"
    ],
    "keywords": "womens dyson hair flexstyle air multistyler  drying system black cherry hd457cr"
  },
  {
    "asin": "B0H2C5F2MX",
    "name": "FlexStyle IonCurl 5-in-1 hair styler",
    "brand": "Shark",
    "price": 249.0,
    "categories": [
      "her"
    ],
    "keywords": "womens dyson hair flexstyle nextgen ioncurl 5in1 hair styler curler  dryer hd840pu"
  },
  {
    "asin": "B016CPCJBO",
    "name": "Daisy Dream eau de toilette",
    "brand": "Marc Jacobs",
    "price": 112.0,
    "categories": [
      "her"
    ],
    "keywords": "womens marc jacobs perfume daisy dream eau de toilette  floral womens perfume  with notes"
  },
  {
    "asin": "B0BQ8LLVL4",
    "name": "GeoSafari Talking Space Explorer",
    "brand": "Educational Insights",
    "price": 105.29,
    "categories": [
      "kids"
    ],
    "keywords": "kids microscope telescope set educational insights geosafari talking space explorer"
  },
  {
    "asin": "B0CHX74NJX",
    "name": "Watch SE (2nd gen), GPS 44 mm",
    "brand": "Apple",
    "price": 279.0,
    "categories": [
      "tech"
    ],
    "keywords": "smart watch apple watch se 2nd gen gps 44mm smartwatch with midnight aluminum case with mi"
  },
  {
    "asin": "B0HJ9ZXCSD",
    "name": "Watch Series 12, GPS 42 mm",
    "brand": "Apple",
    "price": 299.0,
    "categories": [
      "tech",
      "her",
      "trending"
    ],
    "keywords": "womens fitbit watch series 12 gps 42mm smartwatch"
  },
  {
    "asin": "B0CT3SGHXL",
    "name": "Forerunner 165 running smartwatch",
    "brand": "Garmin",
    "price": 191.99,
    "categories": [
      "tech",
      "him",
      "her"
    ],
    "keywords": "womens fitbit forerunner 165 running smartwatch 43mm black"
  },
  {
    "asin": "B0DVYY4D37",
    "name": "Powerbeats Pro 2 wireless earbuds",
    "brand": "Beats",
    "price": 268.0,
    "categories": [
      "tech",
      "him",
      "her"
    ],
    "keywords": "wireless earbuds premium beats powerbeats pro 2 wireless bluetooth earbuds with applecare"
  },
  {
    "asin": "B07N3W8B5M",
    "name": "AT-LP120XUSB direct-drive turntable",
    "brand": "Audio-Technica",
    "price": 399.0,
    "categories": [
      "tech",
      "him",
      "treats"
    ],
    "keywords": "turntable record player audiotechnica atlp120xusbsv directdrive turntable analog  usb full"
  },
  {
    "asin": "B0H83NBSJJ",
    "name": "Smart air purifier, washable pre-filter",
    "brand": "DREO",
    "price": 189.99,
    "categories": [
      "home",
      "tech"
    ],
    "keywords": "air purifier dreo smart air purifier for home washable prefilter large rooms air cleaner w"
  },
  {
    "asin": "B09NCLRZ4J",
    "name": "Lennox three-hand watch",
    "brand": "Michael Kors",
    "price": 295.0,
    "categories": [
      "her"
    ],
    "keywords": "womens watch mk7278  lennox 3hand watch"
  },
  {
    "asin": "B099TB1QPL",
    "name": "Eco-Drive Mickey & Minnie watch, 35 mm",
    "brand": "Citizen",
    "price": 450.0,
    "categories": [
      "her"
    ],
    "keywords": "womens watch ladies ecodrive mickey  minnie 35mm stainless steel em075459w"
  },
  {
    "asin": "B0B787ZD53",
    "name": "HD112 HyperAIR fast-drying hair dryer",
    "brand": "Shark",
    "price": 247.97,
    "categories": [
      "her"
    ],
    "keywords": "hair dryer professional shark hd112brn hair blow dryer hyperair fastdrying stone  hd100sah"
  },
  {
    "asin": "B01N3P2WI0",
    "name": "Style+ 1-inch ceramic flat iron",
    "brand": "Paul Mitchell",
    "price": 130.0,
    "categories": [
      "her"
    ],
    "keywords": "hair straightener premium paul mitchell style 1 ceramic flat iron adjustable heat settings"
  },
  {
    "asin": "B018NBXEK0",
    "name": "The Tress Press straightening iron",
    "brand": "Drybar",
    "price": 143.65,
    "categories": [
      "her"
    ],
    "keywords": "hair straightener premium drybar the tress press straightening iron  ionic technology for"
  },
  {
    "asin": "B07P4GWRKY",
    "name": "Eco-Drive Marvel Spider-Man watch (men's)",
    "brand": "Citizen",
    "price": 475.0,
    "categories": [
      "him"
    ],
    "keywords": "mens watch mens ecodrive marvel spider man watch in stainless steel spider man art blue an"
  },
  {
    "asin": "B0CDDSMPKR",
    "name": "Tsuyosa automatic sport luxury watch (men's)",
    "brand": "Citizen",
    "price": 495.0,
    "categories": [
      "him"
    ],
    "keywords": "mens automatic watch mens automatic tsuyosa sport luxury watch"
  },
  {
    "asin": "B07B3QV54Q",
    "name": "1 Million Lucky eau de toilette",
    "brand": "Rabanne",
    "price": 126.0,
    "categories": [
      "him"
    ],
    "keywords": "mens cologne luxury rabanne 1 million lucky eau de toilette for men  34 oz"
  },
  {
    "asin": "B08V326Y72",
    "name": "Uomo Born in Roma Yellow Dream",
    "brand": "Valentino",
    "price": 117.3,
    "categories": [
      "him"
    ],
    "keywords": "mens cologne luxury valentino uomo born in roma yellow dream for men  34 fl oz edt spray"
  },
  {
    "asin": "B07W5SV5P8",
    "name": "ARC5 5-blade electric razor",
    "brand": "Panasonic",
    "price": 189.99,
    "categories": [
      "him"
    ],
    "keywords": "mens electric razor panasonic arc5 electric razor for men 5blade electric foil shaver wet"
  },
  {
    "asin": "B0FGQQ9X2R",
    "name": "Series 9 PRO+ electric shaver",
    "brand": "Braun",
    "price": 349.94,
    "categories": [
      "him"
    ],
    "keywords": "mens electric razor braun series 9 pro electric shaver for men wet  dry foil razor 6in1 sm"
  },
  {
    "asin": "B07VWXK823",
    "name": "L.U.X.E. hydration backpack (women's)",
    "brand": "CamelBak",
    "price": 115.0,
    "categories": [
      "her"
    ],
    "keywords": "hiking backpack camelbak womens luxe mountain bike hydration backpack 100oz"
  },
  {
    "asin": "B005GT0IWK",
    "name": "12V Max cordless 2-tool combo kit",
    "brand": "BOSCH",
    "price": 169.0,
    "categories": [
      "him"
    ],
    "keywords": "cordless drill set bosch 12v max cordless 2tool combo kit drilldriver  impact driver"
  },
  {
    "asin": "B0GQ6SBPN1",
    "name": "20V MAX drill driver and circular saw combo kit",
    "brand": "DEWALT",
    "price": 249.0,
    "categories": [
      "him"
    ],
    "keywords": "cordless drill set dewalt 20v max cordless drill driver and circular saw combo kit with 2"
  },
  {
    "asin": "B07TBH736Z",
    "name": "3/8-inch drive 6-point socket and ratchet set",
    "brand": "TEKTON",
    "price": 186.66,
    "categories": [
      "him"
    ],
    "keywords": "tool set mechanics tekton 38 inch drive 6point socket and ratchet set 73piece 141 in 624 m"
  },
  {
    "asin": "B07QDPW14H",
    "name": "Mechanics tool set",
    "brand": "CRAFTSMAN",
    "price": 169.99,
    "categories": [
      "him"
    ],
    "keywords": "tool set mechanics craftsman mechanics tool set saemetric 14inch drive 83piece cmmt12021"
  },
  {
    "asin": "B0F67LZRY3",
    "name": "22-inch kettle charcoal grill and smoker",
    "brand": "Char-Griller",
    "price": 134.93,
    "categories": [
      "him"
    ],
    "keywords": "grill smoker chargriller cg30040725 22inch kettle charcoal grill and smoker  steel black"
  },
  {
    "asin": "B0C8RR4WN3",
    "name": "Kindle Paperwhite Signature Edition, 32 GB",
    "brand": "Amazon",
    "price": 249.99,
    "categories": [
      "tech",
      "her"
    ],
    "keywords": "ereader amazon kindle paperwhite signature edition 32gb 2024 model  autoadjusting front li"
  },
  {
    "asin": "B0DGZLHN8G",
    "name": "Apex Pro TKL Gen 3 gaming keyboard",
    "brand": "SteelSeries",
    "price": 211.99,
    "categories": [
      "tech",
      "him"
    ],
    "keywords": "mechanical gaming keyboard steelseries apex pro tkl gen 3 gaming keyboard  black"
  },
  {
    "asin": "B0CVRGCGWJ",
    "name": "Viper V3 Pro wireless gaming mouse",
    "brand": "Razer",
    "price": 122.96,
    "categories": [
      "tech",
      "him"
    ],
    "keywords": "gaming mouse razer viper v3 pro wireless esports gaming mouse 54g lightweight black"
  },
  {
    "asin": "B09HRZZWR7",
    "name": "G Pro Flight Yoke System with rudder pedals",
    "brand": "Logitech",
    "price": 274.98,
    "categories": [
      "tech",
      "him"
    ],
    "keywords": "gaming controller logitech g pro flight yoke system  pro flight rudder pedals bundle"
  },
  {
    "asin": "B0H42MNX67",
    "name": "AT40 air purifier with 2 years of filters",
    "brand": "Winix",
    "price": 184.09,
    "categories": [
      "home",
      "tech"
    ],
    "keywords": "air purifier winix at40 air purifier with 2 years of filters for extra large room up to 19"
  },
  {
    "asin": "B0BLV8BM5J",
    "name": "OasisMist 1000S smart humidifier",
    "brand": "LEVOIT",
    "price": 134.99,
    "categories": [
      "home",
      "tech"
    ],
    "keywords": "humidifier levoit oasismist 1000s 10l smart humidifier for home large room bedroom"
  },
  {
    "asin": "B075KHQ7KT",
    "name": "Cool mist humidifier",
    "brand": "Pure Guardian",
    "price": 109.6,
    "categories": [
      "home"
    ],
    "keywords": "humidifier pure guardian ultrasonic cool mist humidifier 100 hour run time 15 gallon tank"
  },
  {
    "asin": "B01N3CEUDH",
    "name": "Sensi Touch smart thermostat",
    "brand": "Sensi",
    "price": 169.99,
    "categories": [
      "home",
      "tech"
    ],
    "keywords": "smart thermostat sensi touch smart thermostat by emerson with touchscreen color display pr"
  },
  {
    "asin": "B0G67KHJ47",
    "name": "7300 rechargeable electric toothbrush",
    "brand": "Philips Sonicare",
    "price": 199.99,
    "categories": [
      "tech",
      "her",
      "him"
    ],
    "keywords": "electric toothbrush philips sonicare 7300 rechargeable electric toothbrush 3 brush head wh"
  },
  {
    "asin": "B0DJCFXWRJ",
    "name": "ADJUSTABELL adjustable dumbbell set",
    "brand": "CAP",
    "price": 169.99,
    "categories": [
      "him"
    ],
    "keywords": "dumbbell adjustable cap adjustabell adjustable dumbbell set premium quick select adjustabl"
  },
  {
    "asin": "B082MK23WG",
    "name": "Sport 24 adjustable dumbbells",
    "brand": "PowerBlock",
    "price": 219.0,
    "categories": [
      "him"
    ],
    "keywords": "dumbbell adjustable 24 lb sport dumbbell by powerblock"
  },
  {
    "asin": "B01DY3OTHO",
    "name": "mBot Ranger 3-in-1 coding robot kit",
    "brand": "Makeblock",
    "price": 144.49,
    "categories": [
      "kids",
      "tech"
    ],
    "keywords": "stem robot kit makeblock mbot ranger 3 in 1 coding robot building kit for kids ages 10"
  },
  {
    "asin": "B07CGH8NZ7",
    "name": "Codey Rocky coding robot",
    "brand": "Makeblock",
    "price": 118.99,
    "categories": [
      "kids",
      "tech"
    ],
    "keywords": "stem robot kit makeblock codey rocky interactive coding robot for kids 612"
  },
  {
    "asin": "B00592BOAO",
    "name": "Uptown Espresso wooden play kitchen",
    "brand": "KidKraft",
    "price": 179.99,
    "categories": [
      "kids"
    ],
    "keywords": "play kitchen kidkraft uptown espresso wooden play kitchen with play phone chalkboard  towe"
  },
  {
    "asin": "B079947CTP",
    "name": "World Lift & Load warehouse set",
    "brand": "BRIO",
    "price": 139.99,
    "categories": [
      "kids"
    ],
    "keywords": "train set brio world lift  load warehouse set  32piece wood train set  works with all wood"
  },
  {
    "asin": "B085LQZJTH",
    "name": "CT-S200 61-key keyboard package",
    "brand": "Casio",
    "price": 209.99,
    "categories": [
      "tech",
      "treats"
    ],
    "keywords": "keyboard piano casio cts200bk epa 61key premium keyboard package with headphones stand pow"
  },
  {
    "asin": "B0D1CVCDN2",
    "name": "PSR-EW320 76-key portable keyboard",
    "brand": "Yamaha",
    "price": 199.0,
    "categories": [
      "tech",
      "treats"
    ],
    "keywords": "keyboard piano yamaha psrew320 76 touch sensitive key portable keyboard for beginners with"
  },
  {
    "asin": "B0DJRNWLXF",
    "name": "XL single-serve coffee maker",
    "brand": "Ninja",
    "price": 109.99,
    "categories": [
      "home"
    ],
    "keywords": "espresso machine ninja xl single serve coffee maker  combo machine kcup pods and grounds"
  },
  {
    "asin": "B07QMY8GLX",
    "name": "Virtuoso+ conical burr grinder",
    "brand": "Baratza",
    "price": 224.96,
    "categories": [
      "home",
      "treats"
    ],
    "keywords": "coffee grinder burr baratza virtuoso coffee grinder zcg587blk black"
  },
  {
    "asin": "B0H278D54S",
    "name": "Crispi DualZone glass countertop air fryer",
    "brand": "Ninja",
    "price": 349.99,
    "categories": [
      "home"
    ],
    "keywords": "air fryer ninja crispi dualzone glass countertop air fryer cyberspace dd101bl1"
  },
  {
    "asin": "B0FJ9DY1RV",
    "name": "HyperHeat 9-in-1 pressure cooker",
    "brand": "Ninja",
    "price": 129.99,
    "categories": [
      "home"
    ],
    "keywords": "pressure cooker ninja hyperheat 9in1 pressure cooker 65qt stone purple pc201sp"
  },
  {
    "asin": "B07Y2JWY3H",
    "name": "Ultimate hard-anodized nonstick 12-piece cookware set",
    "brand": "T-Fal",
    "price": 190.3,
    "categories": [
      "home"
    ],
    "keywords": "cookware set tfal ultimate hard anodized nonstick cookware set 12 piece oven broiler safe"
  },
  {
    "asin": "B01I18VC90",
    "name": "Symbolica evil eye pendant necklace",
    "brand": "Swarovski",
    "price": 119.0,
    "categories": [
      "her"
    ],
    "keywords": "womens swarovski necklace womens symbolica evil eye pendant necklace blue mixed metal fini"
  },
  {
    "asin": "B07NS3Z5MJ",
    "name": "Dazzling Swan crystal jewelry collection",
    "brand": "Swarovski",
    "price": 179.0,
    "categories": [
      "her"
    ],
    "keywords": "womens swarovski necklace dazzling swan jewelry collection blue crystals pink crystals cle"
  },
  {
    "asin": "B0GHZMFY9W",
    "name": "Supersonic travel hair dryer",
    "brand": "Dyson",
    "price": 249.0,
    "categories": [
      "her"
    ],
    "keywords": "womens dyson hair supersonic travel hair dryer"
  },
  {
    "asin": "B0F6427CJ2",
    "name": "Dry+ folding travel hair dryer",
    "brand": "Neuro by Paul Mitchell",
    "price": 220.0,
    "categories": [
      "her"
    ],
    "keywords": "womens dyson hair by paul mitchell dry folding professional travel hair dryer with auto du"
  },
  {
    "asin": "B0H7WN9N17",
    "name": "Pixel Watch 5, 45 mm",
    "brand": "Google",
    "price": 329.99,
    "categories": [
      "tech",
      "her",
      "him"
    ],
    "keywords": "womens fitbit pixel watch 5 45mm  android smartwatch  obsidian  wifi"
  },
  {
    "asin": "B0BNW95ZT1",
    "name": "Technic Peugeot 9X8 24H Le Mans Hybrid Hypercar",
    "brand": "LEGO",
    "price": 199.99,
    "categories": [
      "kids",
      "him"
    ],
    "keywords": "lego technic technic peugeot 9x8 24h le mans hybrid hypercar 42156"
  },
  {
    "asin": "B09LKNW9PK",
    "name": "HeroQuest game system",
    "brand": "Avalon Hill",
    "price": 134.99,
    "categories": [
      "treats",
      "kids"
    ],
    "keywords": "board game strategy avalon hill heroquest game system fantasy miniature dungeon crawler ta"
  },
  {
    "asin": "B0HV9NJW66",
    "name": "Deluxe Maui dollhouse",
    "brand": "Delta Children",
    "price": 179.99,
    "categories": [
      "kids"
    ],
    "keywords": "dollhouse delta children deluxe maui dollhouse large playset with elevator  slide"
  },
  {
    "asin": "B0C1Q9PSP5",
    "name": "Red Roof Country Home",
    "brand": "Calico Critters",
    "price": 119.99,
    "categories": [
      "kids"
    ],
    "keywords": "dollhouse calico critters  red roof home  country home  2025 secret attic playroom"
  },
  {
    "asin": "B000ULHE08",
    "name": "Sophie's large wooden dolls' house",
    "brand": "Le Toy Van",
    "price": 249.95,
    "categories": [
      "kids"
    ],
    "keywords": "dollhouse le toy van iconic sophies large wooden doll house"
  },
  {
    "asin": "B0CGY9L7DV",
    "name": "Shea Better hand cream trio",
    "brand": "eos",
    "price": 12.95,
    "categories": [
      "her"
    ],
    "keywords": "womens hand cream gift set bundle of eos shea better hand cream  vanilla cashmere  fresh"
  },
  {
    "asin": "B09ZVNM5TP",
    "name": "Hand cream gift set, 3 products",
    "brand": "Burt's Bees",
    "price": 12.99,
    "categories": [
      "her",
      "stocking"
    ],
    "keywords": "womens hand cream gift set burts bees hand cream gift set holiday gift 3 products"
  },
  {
    "asin": "B0B7KMPHJ4",
    "name": "Brazilian Touch Hand Cream",
    "brand": "Sol de Janeiro",
    "price": 16.0,
    "categories": [
      "her"
    ],
    "keywords": "womens hand cream gift set sol de janeiro brazilian touch hand cream"
  },
  {
    "asin": "B071D7H73R",
    "name": "Bath fizzies, Lavender & Honey",
    "brand": "Calgon",
    "price": 10.58,
    "categories": [
      "her",
      "stocking"
    ],
    "keywords": "womens bath bombs gift set calgon bath fizzies lavender  honey 8 pcs"
  },
  {
    "asin": "B0HHKKNNH1",
    "name": "100% natural lip balm, 4-pack",
    "brand": "eos",
    "price": 10.78,
    "categories": [
      "her",
      "stocking"
    ],
    "keywords": "womens lip balm set eos 100 natural lip balm assorted fruit flavors 014 oz 4pack"
  },
  {
    "asin": "B0D442G15L",
    "name": "Squeeze Me More lip balm duo",
    "brand": "e.l.f.",
    "price": 9.0,
    "categories": [
      "her",
      "stocking"
    ],
    "keywords": "womens lip balm set elf squeeze me more lip balm duo mango watermelon"
  },
  {
    "asin": "B00GNA9KKM",
    "name": "Enhancing eye brush set",
    "brand": "EcoTools",
    "price": 7.58,
    "categories": [
      "her",
      "stocking"
    ],
    "keywords": "womens makeup brush set ecotools enhancing eye brush set eye makeup brushes 2 piece"
  },
  {
    "asin": "B08BX1V7CS",
    "name": "Everyday Eye Essentials 8-piece brush set",
    "brand": "Real Techniques",
    "price": 17.18,
    "categories": [
      "her"
    ],
    "keywords": "womens makeup brush set real techniques everyday eye essentials eye makeup brushes 8piece"
  },
  {
    "asin": "B07V3N78F7",
    "name": "5-piece Artist Essentials brush set",
    "brand": "Real Techniques",
    "price": 20.99,
    "categories": [
      "her"
    ],
    "keywords": "womens makeup brush set real techniques 5 piece artist essentials face eye  lip makeup bru"
  },
  {
    "asin": "B08J7JQT8W",
    "name": "Pamper & Party Face Mask Gift Set",
    "brand": "7th Heaven",
    "price": 12.29,
    "categories": [
      "her"
    ],
    "keywords": "womens face mask skincare sheet 7th heaven pamper  party face mask gift set with a glam co"
  },
  {
    "asin": "B00CU3LKK4",
    "name": "Gerbera Daisies insulated tumbler",
    "brand": "Tervis",
    "price": 13.49,
    "categories": [
      "her",
      "home"
    ],
    "keywords": "womens tumbler insulated tervis gerbera daisies made in usa double walled insulated tumble"
  },
  {
    "asin": "B0FGDQY4NY",
    "name": "Body care skincare travel minis, 6 pieces",
    "brand": "BYOMA",
    "price": 18.57,
    "categories": [
      "her"
    ],
    "keywords": "womens body lotion gift byoma body care collection skincare travel minis 100ml x 6"
  },
  {
    "asin": "B01HD7X6XA",
    "name": "Sterling silver round birthstone stud earrings",
    "brand": "Amazon Essentials",
    "price": 19.7,
    "categories": [
      "her"
    ],
    "keywords": "womens earrings simple sterling silver round birthstone stud earrings"
  },
  {
    "asin": "B076K7QN1Y",
    "name": "Extra-thick exercise yoga mat",
    "brand": "Fitvids",
    "price": 23.41,
    "categories": [
      "her"
    ],
    "keywords": "womens yoga mat fitvids allpurpose 25inch 10mm extra thick high density antislip exercise"
  },
  {
    "asin": "B07B3DW3ZS",
    "name": "Dance exercise band",
    "brand": "Bloch",
    "price": 13.0,
    "categories": [
      "her"
    ],
    "keywords": "womens fitness resistance bands bloch bloch dance a0925 exercise band"
  },
  {
    "asin": "B01NATF1CF",
    "name": "Beard serum",
    "brand": "American Crew",
    "price": 14.69,
    "categories": [
      "him"
    ],
    "keywords": "mens beard oil american crew mens beard serum lightweight conditioning oil 17 fl oz"
  },
  {
    "asin": "B075YWTSRP",
    "name": "Beard wash and conditioner",
    "brand": "Jack Black",
    "price": 19.0,
    "categories": [
      "him"
    ],
    "keywords": "mens beard oil jack black beard wash and conditioner for men 6 fl oz"
  },
  {
    "asin": "B07B4MZHJZ",
    "name": "Beard Balm",
    "brand": "Billy Jealousy",
    "price": 16.0,
    "categories": [
      "him"
    ],
    "keywords": "mens beard oil billy jealousy beard balm with light hold  low shine everyday beard styling"
  },
  {
    "asin": "B074SQBPZQ",
    "name": "Original shave gel",
    "brand": "Bulldog",
    "price": 8.99,
    "categories": [
      "him",
      "stocking"
    ],
    "keywords": "mens shaving cream set bulldog original shave gel 59 fl oz"
  },
  {
    "asin": "B08Z3Y3LJT",
    "name": "SLIM mini rechargeable pocket light",
    "brand": "NEBO",
    "price": 16.49,
    "categories": [
      "him",
      "tech"
    ],
    "keywords": "mens flashlight nebo slim mini rechargeable pocket light"
  },
  {
    "asin": "B00143JZ08",
    "name": "MicroStream pocket flashlight",
    "brand": "Streamlight",
    "price": 22.49,
    "categories": [
      "him",
      "stocking"
    ],
    "keywords": "mens flashlight streamlight 66318 microstream pocket flashlight black"
  },
  {
    "asin": "B0015UC17E",
    "name": "Stylus Pro penlight",
    "brand": "Streamlight",
    "price": 19.45,
    "categories": [
      "him",
      "stocking"
    ],
    "keywords": "mens flashlight streamlight 66118 stylus pro penlight black"
  },
  {
    "asin": "B077PL2Z5C",
    "name": "Aluminum 100-lumen penlight with clip",
    "brand": "Milwaukee",
    "price": 17.97,
    "categories": [
      "him",
      "stocking"
    ],
    "keywords": "mens flashlight milwaukee 2105 aluminum 100lumen pen light with clip"
  },
  {
    "asin": "B0001P15JY",
    "name": "Waiter Swiss Army knife",
    "brand": "Victorinox",
    "price": 19.39,
    "categories": [
      "him",
      "stocking"
    ],
    "keywords": "mens multitool victorinox waiter swiss army knife 9 function swiss made pocket knife with"
  },
  {
    "asin": "B01HHZRGQG",
    "name": "Stoneware Mug",
    "brand": "Our Name is Mud",
    "price": 18.91,
    "categories": [
      "him"
    ],
    "keywords": "mens coffee mug our name is mud stoneware mug 16 oz"
  },
  {
    "asin": "B00093GENU",
    "name": "Bottle opener",
    "brand": "Klein Tools",
    "price": 8.68,
    "categories": [
      "him",
      "stocking"
    ],
    "keywords": "mens bottle opener klein tools 98002bt klein bottle opener"
  },
  {
    "asin": "B0BMGYWVSH",
    "name": "Warbird golf balls",
    "brand": "Callaway Golf",
    "price": 21.99,
    "categories": [
      "him"
    ],
    "keywords": "mens golf balls callaway golf warbird golf balls"
  },
  {
    "asin": "B0DG6QVKSC",
    "name": "Distance+ golf balls",
    "brand": "TaylorMade",
    "price": 21.97,
    "categories": [
      "him"
    ],
    "keywords": "mens golf balls taylormade distance golf balls max distance  high speed"
  },
  {
    "asin": "B07GP14BRR",
    "name": "Glycerin 15-ball pack golf balls",
    "brand": "NITRO",
    "price": 22.04,
    "categories": [
      "him"
    ],
    "keywords": "mens golf balls nitro golf glycerin 15 ball pack golf balls"
  },
  {
    "asin": "B08KTVGGR6",
    "name": "Retractable tape measure, 16 ft",
    "brand": "Amazon Basics",
    "price": 5.97,
    "categories": [
      "him",
      "stocking"
    ],
    "keywords": "mens tape measure amazon basics retractable tape measure with metric and sae measurements"
  },
  {
    "asin": "B01EOY7LTA",
    "name": "4-in-1 electronics screwdriver set",
    "brand": "Klein Tools",
    "price": 11.97,
    "categories": [
      "him",
      "tech"
    ],
    "keywords": "mens screwdriver set klein tools 32581 4in1 electronics screwdriver set"
  },
  {
    "asin": "B07S8YTC8K",
    "name": "Acetate screwdriver, 5-piece set",
    "brand": "CRAFTSMAN",
    "price": 13.98,
    "categories": [
      "him"
    ],
    "keywords": "mens screwdriver set craftsman cmht65050 acetate screwdriver  5pc set"
  },
  {
    "asin": "B01L46TEN2",
    "name": "Mini precision screwdriver set, 7 pieces",
    "brand": "Wiha",
    "price": 19.99,
    "categories": [
      "him"
    ],
    "keywords": "mens screwdriver set wiha 26197 mini precision screwdriver set slotted and phillips 7 piec"
  },
  {
    "asin": "B0CH3YQD5H",
    "name": "6-in-1 multi-bit screwdriver",
    "brand": "CRAFTSMAN",
    "price": 11.98,
    "categories": [
      "him"
    ],
    "keywords": "mens screwdriver set craftsman screwdriver multibit set 6 in 1 acetate handle cmht66052"
  },
  {
    "asin": "B08R6FMMD2",
    "name": "Outdoor grilling turner and tongs set",
    "brand": "OXO",
    "price": 17.99,
    "categories": [
      "him"
    ],
    "keywords": "mens gift grill tools oxo outdoor grilling turner and tongs set"
  },
  {
    "asin": "B08JZHXQDN",
    "name": "Silver Star Wars Edition playing cards",
    "brand": "theory11",
    "price": 12.92,
    "categories": [
      "him",
      "treats",
      "trending"
    ],
    "keywords": "mens playing cards silver star wars edition by theory11"
  },
  {
    "asin": "B07C9W7W9W",
    "name": "Unicorn playing cards",
    "brand": "Bicycle",
    "price": 10.99,
    "categories": [
      "treats",
      "stocking"
    ],
    "keywords": "mens playing cards bicycle unicorn playing cards standard index 1 deck themed design"
  },
  {
    "asin": "B01MFD676H",
    "name": "Neil Patrick Harris playing cards",
    "brand": "theory11",
    "price": 12.92,
    "categories": [
      "treats",
      "him"
    ],
    "keywords": "mens playing cards theory11 neil patrick harris playing cards"
  },
  {
    "asin": "B0C6MMDCT2",
    "name": "Elizabat bat kitchen scissors",
    "brand": "OTOTO",
    "price": 12.95,
    "categories": [
      "home",
      "trending"
    ],
    "keywords": "kitchen gadgets gift ototo elizabat kitchen scissors for food bat scissors  kitchen shears"
  },
  {
    "asin": "B07YN9HFF7",
    "name": "Magic Mushroom collapsible funnels",
    "brand": "OTOTO",
    "price": 9.99,
    "categories": [
      "home",
      "stocking"
    ],
    "keywords": "kitchen gadgets gift ototo magic mushroom collapsible funnels for kitchen use filling bott"
  },
  {
    "asin": "B0C2T5CNXR",
    "name": "That's HOT oven mitt set",
    "brand": "Paris Hilton",
    "price": 18.14,
    "categories": [
      "home",
      "her"
    ],
    "keywords": "oven mitts set paris hilton oven mitt set with iconic thats hot design heat resistant pot"
  },
  {
    "asin": "B07D19RWYP",
    "name": "5-piece measuring cup set with coffee scoop",
    "brand": "FARBERWARE",
    "price": 5.77,
    "categories": [
      "home"
    ],
    "keywords": "measuring cups set farberware 5piece measuring cup set with coffee scoop durable plastic n"
  },
  {
    "asin": "B00KH9PR48",
    "name": "Stainless measuring cups and spoons set",
    "brand": "New Star",
    "price": 13.49,
    "categories": [
      "home"
    ],
    "keywords": "measuring cups set new star foodservice 42917 stainless steel measuring cups  spoons set"
  },
  {
    "asin": "B0888TC1S7",
    "name": "4-piece measuring cups, Aqua Sky",
    "brand": "KitchenAid",
    "price": 8.99,
    "categories": [
      "home"
    ],
    "keywords": "measuring cups set kitchenaid measuring cups 4piece aqua sky"
  },
  {
    "asin": "B087MVH63X",
    "name": "Non-stick silicone spatula set",
    "brand": "Amazon Basics",
    "price": 12.2,
    "categories": [
      "home"
    ],
    "keywords": "spatula set silicone amazon basics nonstick heat resistant silicone spatula set dishwasher"
  },
  {
    "asin": "B079SJ1JQY",
    "name": "8-oz white ceramic candle holder",
    "brand": "Pavilion",
    "price": 18.93,
    "categories": [
      "home"
    ],
    "keywords": "scented candle pavilion  8 oz candle holder  white ceramic candle jar with 100 soy wax can"
  },
  {
    "asin": "B0G2TFFMBZ",
    "name": "2in1 scented candle, 3-count",
    "brand": "Glade",
    "price": 9.99,
    "categories": [
      "home",
      "stocking"
    ],
    "keywords": "scented candle glade 2in1 scented candle hawaiian breeze  vanilla passion fruit 3 count"
  },
  {
    "asin": "B0118QC1BA",
    "name": "500 mL essential oil diffuser humidifier",
    "brand": "URPOWER",
    "price": 19.99,
    "categories": [
      "home",
      "tech"
    ],
    "keywords": "essential oil diffuser urpower 500ml essential oil diffuser humidifier for home  large roo"
  },
  {
    "asin": "B00P19M3XC",
    "name": "Sutter Gold 8x10 picture frame",
    "brand": "Lawrence Frames",
    "price": 16.99,
    "categories": [
      "home"
    ],
    "keywords": "picture frame lawrence frames 536280 sutter gold 8x10 picture frame"
  },
  {
    "asin": "B0034A8HKI",
    "name": "Brie cheese board and knife set",
    "brand": "PICNIC TIME",
    "price": 17.95,
    "categories": [
      "home",
      "treats"
    ],
    "keywords": "cheese knife set picnic time brie cheese board and knife set novelty charcuterie board set"
  },
  {
    "asin": "B08MBCQ1NG",
    "name": "Skull ice molds, 2-count",
    "brand": "Tovolo",
    "price": 9.99,
    "categories": [
      "home",
      "stocking"
    ],
    "keywords": "ice cube trays tovolo set ice molds skull 2 count"
  },
  {
    "asin": "B09CXYFYYS",
    "name": "Salt and peppercorn grinder set",
    "brand": "Himalayan Chef",
    "price": 17.99,
    "categories": [
      "home"
    ],
    "keywords": "salt and pepper grinder himalayan chef pink salt and black peppercorn square plastic grind"
  },
  {
    "asin": "B002HM78TA",
    "name": "Twin dual salt and pepper grinder",
    "brand": "Bodum",
    "price": 18.85,
    "categories": [
      "home"
    ],
    "keywords": "salt and pepper grinder bodum twin dual salt and pepper grinder stainless steel wsilicone"
  },
  {
    "asin": "B004K4GBCI",
    "name": "Digital timer",
    "brand": "Learning Resources",
    "price": 13.09,
    "categories": [
      "home",
      "kids"
    ],
    "keywords": "kitchen timer learning resources digital timer"
  },
  {
    "asin": "B08DJS9644",
    "name": "20-second handwashing timer",
    "brand": "Learning Resources",
    "price": 12.59,
    "categories": [
      "home",
      "kids"
    ],
    "keywords": "kitchen timer learning resources 20 second handwashing timer"
  },
  {
    "asin": "B004QCCQN2",
    "name": "3-Minute Glass Hourglass Sand Timer",
    "brand": "Norpro",
    "price": 8.2,
    "categories": [
      "home"
    ],
    "keywords": "kitchen timer norpro 3minute glass hourglass sand timer with natural wood base"
  },
  {
    "asin": "B000KILLXM",
    "name": "Good Grips Multi-Purpose Kitchen Shears and Herb Scissors",
    "brand": "OXO",
    "price": 20.99,
    "categories": [
      "home"
    ],
    "keywords": "herb scissors oxo good grips multipurpose kitchen shears and herb scissors"
  },
  {
    "asin": "B07KKZQBLL",
    "name": "PowerGrip kitchen shears",
    "brand": "Joseph Joseph",
    "price": 17.0,
    "categories": [
      "home"
    ],
    "keywords": "herb scissors joseph joseph powergrip kitchen shears scissors with thumb grip and herb str"
  },
  {
    "asin": "B0000CF3IA",
    "name": "Twin L kitchen shears",
    "brand": "Zwilling",
    "price": 19.99,
    "categories": [
      "home"
    ],
    "keywords": "herb scissors zwilling twin l kitchen shears"
  },
  {
    "asin": "B0851MK3ZD",
    "name": "Coffee and tea cup cookie cutters, set of 3",
    "brand": "Ann Clark",
    "price": 12.99,
    "categories": [
      "home",
      "treats",
      "stocking"
    ],
    "keywords": "cookie cutters set ann clark coffeetea cup cookie cutters set of 3 made in usa"
  },
  {
    "asin": "B079FDR4HK",
    "name": "Kids heritage classic lunch box",
    "brand": "LEGO",
    "price": 22.49,
    "categories": [
      "kids",
      "home"
    ],
    "keywords": "lunch box lego kids heritage classic lunch box insulated soft reusable lunch bag meal cont"
  },
  {
    "asin": "B07ZPL3LWM",
    "name": "Pusheen gaming mouse pad, 31.5 x 13.8 in",
    "brand": "Grupo Erik",
    "price": 22.99,
    "categories": [
      "tech",
      "trending"
    ],
    "keywords": "mouse pad grupo erik pusheen mouse pad gaming 315x138in pusheen gifts"
  },
  {
    "asin": "B07B8W2KHZ",
    "name": "Smart plug HS103P2, 2-pack",
    "brand": "Kasa",
    "price": 19.21,
    "categories": [
      "tech",
      "home"
    ],
    "keywords": "smart plug kasa smart plug hs103p2 wifi outlet works with alexa 2pack"
  },
  {
    "asin": "B0CVN3CNCD",
    "name": "Matter outdoor smart plug, 2-pack",
    "brand": "Tapo",
    "price": 23.39,
    "categories": [
      "tech",
      "home"
    ],
    "keywords": "smart plug tapo matter outdoor smart plug 2 individual outlets p400m"
  },
  {
    "asin": "B0948L7Z5W",
    "name": "CYNC smart plug",
    "brand": "GE",
    "price": 14.99,
    "categories": [
      "tech",
      "home"
    ],
    "keywords": "smart plug ge cync smart plug indoor bluetooth  wifi outlet socket works with alexa  googl"
  },
  {
    "asin": "B0919R2BTS",
    "name": "Screen cleaner kit with microfiber cloth",
    "brand": "Monster",
    "price": 20.9,
    "categories": [
      "tech",
      "stocking"
    ],
    "keywords": "screen cleaning kit monster screen cleaner kit with microfiber cloth 67 oz 200 ml monitor"
  },
  {
    "asin": "B09T92NK4J",
    "name": "MT-44 auto-open phone tripod",
    "brand": "ULANZI",
    "price": 21.99,
    "categories": [
      "tech",
      "trending"
    ],
    "keywords": "selfie stick tripod ulanzi mt44 auto open phone tripod 59 extendable selfie stick vlog sta"
  },
  {
    "asin": "B000WH2HCA",
    "name": "Rocher chocolate",
    "brand": "Ferrero",
    "price": 7.62,
    "categories": [
      "treats",
      "stocking"
    ],
    "keywords": "chocolate gift box ferrero rocher chocolate hazelnut milk chocolates 12 ct 53 oz"
  },
  {
    "asin": "B01HVA66Y0",
    "name": "Sweet & Salty kettle corn popcorn",
    "brand": "Angie's BOOMCHICKAPOP",
    "price": 22.52,
    "categories": [
      "treats"
    ],
    "keywords": "gourmet popcorn angies boomchickapop sweet  salty kettle corn popcorn 1 oz bags 24pk"
  },
  {
    "asin": "B00819SSGK",
    "name": "Gourmet popcorn kernels",
    "brand": "Orville Redenbacher's",
    "price": 13.28,
    "categories": [
      "treats"
    ],
    "keywords": "gourmet popcorn orville redenbachers gourmet popcorn kernels original yellow 8 lb"
  },
  {
    "asin": "B0DD35MHDX",
    "name": "Classic hot cocoa mix",
    "brand": "Ghirardelli",
    "price": 8.49,
    "categories": [
      "treats",
      "stocking"
    ],
    "keywords": "hot cocoa gift set ghirardelli classic hot cocoa mix 8 singleserve 1 oz packets"
  },
  {
    "asin": "B0C26G9MXG",
    "name": "Hot cocoa mix packets",
    "brand": "Tim Hortons",
    "price": 7.7,
    "categories": [
      "treats",
      "stocking"
    ],
    "keywords": "hot cocoa gift set tim hortons hot cocoa mix packets smooth  creamy 8 count"
  },
  {
    "asin": "B005Q8BIAC",
    "name": "Black tea variety pack",
    "brand": "Stash",
    "price": 18.13,
    "categories": [
      "treats",
      "stocking"
    ],
    "keywords": "tea sampler gift stash black tea variety pack  caffeinated 6 boxes of 1820 tea bags each"
  },
  {
    "asin": "B002BQ9340",
    "name": "Milk chocolate squares",
    "brand": "Ghirardelli",
    "price": 6.88,
    "categories": [
      "treats",
      "stocking"
    ],
    "keywords": "candy gift ghirardelli milk chocolate squares with caramel filling 53 ounce"
  },
  {
    "asin": "B07M71DHGK",
    "name": "Kinder Joy eggs",
    "brand": "Kinder",
    "price": 8.76,
    "categories": [
      "treats",
      "stocking"
    ],
    "keywords": "candy gift kinder joy eggs assorted variety pack treat  toy 6 ct 42 oz"
  },
  {
    "asin": "B01CT6FLAQ",
    "name": "Original beef jerky",
    "brand": "Jack Link's",
    "price": 6.99,
    "categories": [
      "treats",
      "him",
      "stocking"
    ],
    "keywords": "beef jerky gift jack links beef jerky sweet  hot flavor 285 oz  flavorful meat snack 9g of"
  },
  {
    "asin": "B08HT9NBLL",
    "name": "Chocolate sandwich cookies",
    "brand": "Oreo",
    "price": 19.85,
    "categories": [
      "treats"
    ],
    "keywords": "cookies gift tin oreo chocolate sandwich cookies holiday cookies 124 oz stocking stuffer p"
  },
  {
    "asin": "B0D7N8GP8H",
    "name": "Danish butter cookies",
    "brand": "Royal Dansk",
    "price": 20.6,
    "categories": [
      "treats",
      "stocking"
    ],
    "keywords": "cookies gift tin royal dansk danish butter cookies christmas cookie gift tin 4 pack 452oz"
  },
  {
    "asin": "B000VDR1KS",
    "name": "Original hot sauce",
    "brand": "Cholula",
    "price": 7.83,
    "categories": [
      "treats",
      "him",
      "stocking"
    ],
    "keywords": "hot sauce gift set cholula hot sauce original product of mexico 12 fl oz"
  },
  {
    "asin": "B07R81SF9L",
    "name": "Creamy-style ghost pepper wing sauce",
    "brand": "Melinda's",
    "price": 5.22,
    "categories": [
      "treats",
      "him"
    ],
    "keywords": "hot sauce gift set melindas creamy style ghost pepper wing sauce  extra hot sauce 12oz 1pk"
  },
  {
    "asin": "B07ZRT5QTT",
    "name": "Family Reserve pepper sauce",
    "brand": "Tabasco",
    "price": 9.98,
    "categories": [
      "treats",
      "him"
    ],
    "keywords": "hot sauce gift set tabasco brand family reserve pepper sauce hot 5 oz glass bottle 1pack"
  },
  {
    "asin": "B086JDZY46",
    "name": "Salsagheti watermelon sweet & hot candy strips",
    "brand": "Lucas",
    "price": 5.37,
    "categories": [
      "treats",
      "stocking"
    ],
    "keywords": "gummy candy bulk lucas salsagheti watermelon flavored sweet  hot candy strips and tamarind"
  },
  {
    "asin": "B00000IV35",
    "name": "Five Crowns rummy-style card game",
    "brand": "SET Enterprises",
    "price": 9.99,
    "categories": [
      "treats"
    ],
    "keywords": "card game five crowns rummy style card game for kids and adults family game night"
  },
  {
    "asin": "B0009XBY3A",
    "name": "Sleeping Queens card game",
    "brand": "Gamewright",
    "price": 11.99,
    "categories": [
      "treats",
      "kids"
    ],
    "keywords": "card game gamewright sleeping queens card game card games for adults 25 players"
  },
  {
    "asin": "B00CK1EJG8",
    "name": "Skull King trick-taking card game",
    "brand": "Grandpa Beck's Games",
    "price": 19.99,
    "categories": [
      "treats"
    ],
    "keywords": "card game grandpa becks games skull king tricktaking card game"
  },
  {
    "asin": "B000K8FYAS",
    "name": "Ticket to Ride USA 1910 expansion",
    "brand": "Asmodee",
    "price": 19.8,
    "categories": [
      "treats"
    ],
    "keywords": "board game family asmodee ticket to ride usa 1910 board game expansion  train routebuildin"
  },
  {
    "asin": "B00000DMF5",
    "name": "Candy Land Kingdom of Sweet Adventures",
    "brand": "Hasbro Gaming",
    "price": 14.99,
    "categories": [
      "treats",
      "kids"
    ],
    "keywords": "board game family hasbro gaming candy land kingdom of sweet adventures board game for kids"
  },
  {
    "asin": "B076HK9H7Z",
    "name": "Sorry! board game",
    "brand": "Hasbro Gaming",
    "price": 8.98,
    "categories": [
      "treats",
      "kids"
    ],
    "keywords": "board game family sorry board game for kids ages 6 and up classic hasbro board game each p"
  },
  {
    "asin": "B06XY881H4",
    "name": "Connect 4 strategy game",
    "brand": "Hasbro Gaming",
    "price": 11.9,
    "categories": [
      "treats",
      "kids"
    ],
    "keywords": "board game family hasbro gaming connect 4 strategy board game for ages 6 and up amazon exc"
  },
  {
    "asin": "B0HFTM4GR2",
    "name": "Churchyard Christmas 500-piece jigsaw puzzle",
    "brand": "Buffalo Games",
    "price": 13.35,
    "categories": [
      "treats",
      "stocking"
    ],
    "keywords": "puzzle 500 pieces buffalo games  churchyard christmas charles wysocki 500 pc jigsaw puzzle"
  },
  {
    "asin": "B07Q7LTRDW",
    "name": "Pokémon Eevee Evolutions jigsaw puzzle",
    "brand": "Buffalo Games",
    "price": 11.52,
    "categories": [
      "treats",
      "kids"
    ],
    "keywords": "puzzle 500 pieces buffalo games  pokmon eevee evolutions  500 piece puzzle for adults"
  },
  {
    "asin": "B00005JG3Y",
    "name": "Pass the Pigs dice game",
    "brand": "Winning Moves",
    "price": 16.99,
    "categories": [
      "treats",
      "stocking"
    ],
    "keywords": "dice game pass the pigs hilarious pig dice game by winning moves games usa"
  },
  {
    "asin": "B000NA0HP0",
    "name": "Farkle dice game",
    "brand": "Pressman",
    "price": 10.99,
    "categories": [
      "treats"
    ],
    "keywords": "dice game farkle dice games for kids family game night dice set dont farkle"
  },
  {
    "asin": "B00B28GVLG",
    "name": "Classic Yahtzee",
    "brand": "Winning Moves",
    "price": 19.99,
    "categories": [
      "treats",
      "kids"
    ],
    "keywords": "dice game winning moves classic yahtzee with retro art and dice cup"
  },
  {
    "asin": "B000H236VQ",
    "name": "The Original Little Hands playing card holder",
    "brand": "Gamewright",
    "price": 5.95,
    "categories": [
      "treats",
      "kids",
      "stocking"
    ],
    "keywords": "travel game gamewright the original little hands playing card holder for kids ages 3"
  },
  {
    "asin": "B0007Y4DLG",
    "name": "See & Spell wooden toy",
    "brand": "Melissa & Doug",
    "price": 21.49,
    "categories": [
      "kids"
    ],
    "keywords": "travel game melissa  doug see  spell wooden montessori toys"
  },
  {
    "asin": "B08WRGVGJX",
    "name": "Top Trumps Bugs Classics card game",
    "brand": "Top Trumps",
    "price": 9.99,
    "categories": [
      "treats",
      "kids",
      "stocking"
    ],
    "keywords": "trivia game top trumps bugs classics card game  educational gift for kids ages 6 learn fac"
  },
  {
    "asin": "B0778X7GNL",
    "name": "The Hygge Game",
    "brand": "Hygge",
    "price": 20.0,
    "categories": [
      "treats"
    ],
    "keywords": "trivia game the hygge game  cozy conversation in pleasant company multicolored white14 yea"
  },
  {
    "asin": "B089DTQDLR",
    "name": "Poetry for Neanderthals",
    "brand": "Exploding Kittens",
    "price": 19.99,
    "categories": [
      "treats",
      "trending"
    ],
    "keywords": "party game adults poetry for neanderthals by exploding kittens ages 7"
  },
  {
    "asin": "B00HS7GG5G",
    "name": "One Night Ultimate Werewolf",
    "brand": "Bezier Games",
    "price": 23.71,
    "categories": [
      "treats"
    ],
    "keywords": "party game adults bezier games one night ultimate werewolf fastpaced bluffing party game"
  },
  {
    "asin": "B085JYYWJV",
    "name": "Here to Slay base card game",
    "brand": "Unstable Games",
    "price": 13.99,
    "categories": [
      "treats",
      "trending"
    ],
    "keywords": "party game adults unstable games here to slay base card game"
  },
  {
    "asin": "B00SOYXJ1Q",
    "name": "Things I Ate As A Kid collage puzzle",
    "brand": "White Mountain Puzzles",
    "price": 19.34,
    "categories": [
      "treats"
    ],
    "keywords": "jigsaw puzzle 1000 pieces white mountain puzzles things i ate as a kid collage puzzle  100"
  },
  {
    "asin": "B008DVR2F4",
    "name": "1000-piece jigsaw puzzle",
    "brand": "White Mountain Puzzles",
    "price": 21.99,
    "categories": [
      "treats"
    ],
    "keywords": "jigsaw puzzle 1000 pieces white mountain 1000 piece jigsaw puzzle the games we played"
  },
  {
    "asin": "B00CPHX6YI",
    "name": "Stainless steel pots & pans play set",
    "brand": "Melissa & Doug",
    "price": 15.99,
    "categories": [
      "kids"
    ],
    "keywords": "kids toys gift melissa  doug stainless steel pots  pans 8 piece play kitchen set premium p"
  },
  {
    "asin": "B0858X3VDM",
    "name": "Stacking cups toy",
    "brand": "mushie",
    "price": 14.99,
    "categories": [
      "kids"
    ],
    "keywords": "kids toys gift mushie stacking cups toy"
  },
  {
    "asin": "B00MYL7L9G",
    "name": "Stir & Serve 7-piece cooking utensils set",
    "brand": "Melissa & Doug",
    "price": 15.99,
    "categories": [
      "kids"
    ],
    "keywords": "kids toys gift melissa  doug stir  serve 7piece cooking utensils set"
  },
  {
    "asin": "B00B2AZV2O",
    "name": "New Sprouts healthy lunch basket",
    "brand": "Learning Resources",
    "price": 16.49,
    "categories": [
      "kids"
    ],
    "keywords": "kids toys gift learning resources new sprouts healthy lunch basket"
  },
  {
    "asin": "B0FMS779RQ",
    "name": "Friends Axolotl Adventure Boat 42681",
    "brand": "LEGO",
    "price": 8.83,
    "categories": [
      "kids",
      "stocking"
    ],
    "keywords": "lego small set friends axolotl adventure boat 42681"
  },
  {
    "asin": "B0FMPN7YP1",
    "name": "Altar of the Dead 40811",
    "brand": "LEGO",
    "price": 14.99,
    "categories": [
      "kids",
      "trending"
    ],
    "keywords": "lego small set altar of the dead 40811"
  },
  {
    "asin": "B00TPMDLOG",
    "name": "Fun Tub set",
    "brand": "Play-Doh",
    "price": 16.73,
    "categories": [
      "kids",
      "stocking"
    ],
    "keywords": "playdoh set fun tub set 19 accessories  reusable storage container preschool toys kids art"
  },
  {
    "asin": "B099ZYXV8H",
    "name": "Kitchen Creations pizza oven playset",
    "brand": "Play-Doh",
    "price": 21.99,
    "categories": [
      "kids"
    ],
    "keywords": "playdoh set kitchen creations pizza oven playset with 6 cans  8 accessories back to school"
  },
  {
    "asin": "B0DB49GCXL",
    "name": "Formula 1 toy cars, 5-pack",
    "brand": "Hot Wheels",
    "price": 14.86,
    "categories": [
      "kids",
      "stocking"
    ],
    "keywords": "hot wheels cars pack toy cars formula 1 5pack"
  },
  {
    "asin": "B0CB6NGRGS",
    "name": "Mermaid doll",
    "brand": "Barbie",
    "price": 8.97,
    "categories": [
      "kids",
      "stocking"
    ],
    "keywords": "barbie doll mermaid doll with pink and lilac fantasy hair and accessory"
  },
  {
    "asin": "B0D7PTC6Y8",
    "name": "Fun & Fancy doll with accessories",
    "brand": "Barbie",
    "price": 19.99,
    "categories": [
      "kids"
    ],
    "keywords": "barbie doll barbie fun  fancy doll  accessories blonde fashion doll"
  },
  {
    "asin": "B0CJZFB8YQ",
    "name": "Minecraft Firebrand dart-blasting axe",
    "brand": "Nerf",
    "price": 18.99,
    "categories": [
      "kids",
      "trending"
    ],
    "keywords": "nerf blaster minecraft firebrand dartblasting axe 6 elite foam darts pull down priming min"
  },
  {
    "asin": "B0GVG3R6HW",
    "name": "FreeSip Tritan water bottle, 25 oz",
    "brand": "Owala",
    "price": 21.99,
    "categories": [
      "kids",
      "her"
    ],
    "keywords": "kids water bottle owala freesip tritan water bottle 25 oz open air"
  },
  {
    "asin": "B08G1WCP44",
    "name": "Official Kellytoy 12-inch Ilene the Pink Unicorn plush",
    "brand": "Squishmallows",
    "price": 16.99,
    "categories": [
      "kids",
      "stocking",
      "trending"
    ],
    "keywords": "stuffed animal plush squishmallows official kellytoy plush 12 ilene the pink unicorn ultra"
  },
  {
    "asin": "B0BQ5HMM83",
    "name": "Original Harry Potter 10-Inch Ravenclaw Raven Plush",
    "brand": "Squishmallows",
    "price": 19.81,
    "categories": [
      "kids"
    ],
    "keywords": "stuffed animal plush squishmallows original harry potter 10inch ravenclaw raven plush  med"
  },
  {
    "asin": "B00AHAJDQU",
    "name": "Pip-Squeaks washable markers, 65 ct",
    "brand": "Crayola",
    "price": 10.99,
    "categories": [
      "kids",
      "stocking"
    ],
    "keywords": "kids art kit crayola pipsqueaks washable markers 65ct coloring art supplies for kids"
  },
  {
    "asin": "B00KIN1JKE",
    "name": "One-Step tie-dye kit",
    "brand": "Tulip",
    "price": 20.0,
    "categories": [
      "kids"
    ],
    "keywords": "kids art kit tulip onestep tiedye kit party for 6 18 bottles"
  },
  {
    "asin": "B0FKP4SWML",
    "name": "MicroMAGS Winter Wonder travel set, 26 pieces",
    "brand": "Magna-Tiles",
    "price": 19.99,
    "categories": [
      "kids",
      "stocking"
    ],
    "keywords": "building blocks magnatiles micromags winter wonder travel set 26piece magnetic constructio"
  },
  {
    "asin": "B01ITGGS5C",
    "name": "Bristle Blocks Big Value case",
    "brand": "Battat",
    "price": 17.99,
    "categories": [
      "kids"
    ],
    "keywords": "building blocks battat bristle blocks big value case 80piece stem building toy playset"
  },
  {
    "asin": "B00122TLGO",
    "name": "Horse Dreams glitter jigsaw puzzle",
    "brand": "Ravensburger",
    "price": 16.99,
    "categories": [
      "kids",
      "treats"
    ],
    "keywords": "kids puzzle ravensburger horse dreams glitter jigsaw puzzle  100 unique pieces"
  },
  {
    "asin": "B07B4MTWTX",
    "name": "Slime and Putty Lab sensory kit",
    "brand": "National Geographic",
    "price": 23.99,
    "categories": [
      "kids"
    ],
    "keywords": "slime kit national geographic slime and putty lab sensory kit for boys and girls"
  },
  {
    "asin": "B082ZLM39R",
    "name": "Earth Science Kit",
    "brand": "National Geographic",
    "price": 20.99,
    "categories": [
      "kids"
    ],
    "keywords": "science kit kids national geographic earth science kit with 100 activities for kids 812"
  },
  {
    "asin": "B088GQ1H5Y",
    "name": "The Bounty Collection Series 2 The Child collectible",
    "brand": "Star Wars",
    "price": 14.99,
    "categories": [
      "kids",
      "trending",
      "stocking"
    ],
    "keywords": "stocking stuffers star wars the bounty collection series 2 the child collectible toys 22in"
  },
  {
    "asin": "B0DK7XSBK9",
    "name": "Original Harry Potter 10-inch Draco Malfoy plush",
    "brand": "Squishmallows",
    "price": 16.99,
    "categories": [
      "kids",
      "stocking",
      "trending"
    ],
    "keywords": "stocking stuffers squishmallows original harry potter 10in draco malfoy plush  ultrasoft o"
  },
  {
    "asin": "B0CS7VH7HM",
    "name": "Monopoly: Harry Potter Edition",
    "brand": "Hasbro Gaming",
    "price": 17.64,
    "categories": [
      "trending",
      "treats",
      "kids"
    ],
    "keywords": "trending gifts hasbro gaming monopoly harry potter edition board game"
  },
  {
    "asin": "B07H48YNJ2",
    "name": "Reversible Octopus 4-inch flip plush",
    "brand": "TeeTurtle",
    "price": 12.0,
    "categories": [
      "trending",
      "kids",
      "stocking"
    ],
    "keywords": "viral gifts teeturtle reversible octopus pink  aqua 4 inch flip plush"
  },
  {
    "asin": "B084JBZM7T",
    "name": "Reversible Ghost 4-inch flip plushie",
    "brand": "TeeTurtle",
    "price": 5.89,
    "categories": [
      "trending",
      "kids",
      "stocking"
    ],
    "keywords": "viral gifts teeturtle reversible ghost black  white 4 inch flip plushie"
  },
  {
    "asin": "B0DC6FG4XX",
    "name": "Sir Peels A-Lot knight vegetable peeler",
    "brand": "OTOTO",
    "price": 12.95,
    "categories": [
      "home",
      "trending",
      "stocking"
    ],
    "keywords": "viral gifts new ototo sir peels alot medieval knight vegetable peeler  swivel vegetable pe"
  },
  {
    "asin": "B09F4VM13M",
    "name": "Harry Potter Stacked Books Keepsake ornament",
    "brand": "Hallmark",
    "price": 11.95,
    "categories": [
      "stocking",
      "trending"
    ],
    "keywords": "christmas ornament hallmark harry potter stacked books with wand christmas ornamentresin 2"
  },
  {
    "asin": "B0CF7CJ27M",
    "name": "Scooby-Doo Rappy Rolidays jigsaw puzzle",
    "brand": "Buffalo Games",
    "price": 11.99,
    "categories": [
      "treats",
      "stocking"
    ],
    "keywords": "gift wrap set silver buffalo scoobydoo rappy rolidays wrapping paper 12ct"
  },
  {
    "asin": "B07CY7X9Y3",
    "name": "Christmas wrapping paper rolls",
    "brand": "American Greetings",
    "price": 21.99,
    "categories": [
      "stocking"
    ],
    "keywords": "gift wrap set american greetings christmas wrapping paper red and black buffalo plaid holi"
  },
  {
    "asin": "B0F259D7MF",
    "name": "Lip Balm Gift Set",
    "brand": "Burt's Bees",
    "price": 8.77,
    "categories": [
      "her"
    ],
    "keywords": "womens lip balm set burts bees lip balm gift set holiday gift cozy season 3 ct"
  },
  {
    "asin": "B0DXRKW3KY",
    "name": "Flavor Lab Secret Menu Lip Balm Gift Set",
    "brand": "eos",
    "price": 11.5,
    "categories": [
      "her"
    ],
    "keywords": "womens lip balm set eos flavor lab secret menu lip balm gift set  nilla milkshake limitede"
  }
];
