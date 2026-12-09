// $25 to $50 expansion (Dec 9, 2026). Every ASIN was found on Amazon.com and checked
// the same day: the product page loaded with an in-stock offer between $25.50 and $49.50,
// and Amazon's /images/P/{ASIN} photo returned a real image (not the 1x1 placeholder).
// `price` is that day's observed listing price. It is used only to place the gift in a
// budget guide and for sorting; the price shown on cards comes from the daily refresh (priceData.ts).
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
  }
];
