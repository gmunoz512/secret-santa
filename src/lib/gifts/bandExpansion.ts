// $25 to $50 expansion (Dec 9, 2026). Every ASIN was found on Amazon.com and checked
// the same day: the product page loaded with an in-stock offer between $25.50 and $49.50,
// and Amazon's /images/P/{ASIN} photo returned a real image (not the 1x1 placeholder).
// `price` is that day's observed listing price. It is used only to place the gift in a
// budget guide and for sorting; the price shown on cards comes from the daily refresh (priceData.ts).
// $50 to $100 expansion (Dec 10, 2026). Same method as the $25 to $50 batch above: each ASIN came from an
// Amazon.com search (sponsored results dropped), then its own /dp/{ASIN} page was fetched the same day with
// scripts/refresh_prices.py's reader: in-stock buy box between $50 and $99.99, and Amazon's /images/P/{ASIN}
// photo returns a real image (not the 1x1 placeholder). `price` is that day's observed price.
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
    "asin": "B0FRJ5TJR6",
    "name": "Euphoria Elixir eau de parfum trio gift set",
    "brand": "Calvin Klein",
    "price": 50.0,
    "categories": [
      "her"
    ],
    "keywords": "fragrance perfume gift set"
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
  }
];
