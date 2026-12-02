// Curated Amazon search destinations, not verified individual product listings.
import type { TierId } from "./catalog";

export type RecommendedGroup = { title: string; items: { name: string; query: string }[] };
export const RECOMMENDED: RecommendedGroup[] = [
  {
    "title": "Your original picks",
    "items": [
      {
        "name": "CYKLAR products",
        "query": "CYKLAR body care"
      },
      {
        "name": "L’Occitane products",
        "query": "loccitane gift set"
      },
      {
        "name": "Heated blanket",
        "query": "bedsure heated blanket"
      },
      {
        "name": "Electric toothbrush",
        "query": "philips sonicare electric toothbrush"
      },
      {
        "name": "Card games",
        "query": "popular card games"
      },
      {
        "name": "Board games",
        "query": "popular board games adults"
      },
      {
        "name": "Coop pillow",
        "query": "coop home goods original pillow"
      },
      {
        "name": "Air purifier",
        "query": "levoit air purifier"
      },
      {
        "name": "Nespresso machine",
        "query": "nespresso vertuo pop"
      },
      {
        "name": "Mini Ninja products",
        "query": "ninja compact kitchen appliances"
      },
      {
        "name": "Camping gear",
        "query": "camping accessories"
      },
      {
        "name": "Bidet",
        "query": "tushy bidet attachment"
      }
    ]
  },
  {
    "title": "Luxury body care",
    "items": [
      {
        "name": "OSEA Undaria Body Oil",
        "query": "osea undaria algae body oil"
      },
      {
        "name": "Nécessaire Body Wash",
        "query": "necessaire body wash"
      },
      {
        "name": "Salt & Stone gift set",
        "query": "salt and stone gift set"
      },
      {
        "name": "Rituals gift set",
        "query": "rituals gift set"
      },
      {
        "name": "Aesop hand wash",
        "query": "aesop hand wash"
      },
      {
        "name": "Sol de Janeiro gift set",
        "query": "sol de janeiro gift set"
      },
      {
        "name": "Lush bath products",
        "query": "lush bath products"
      }
    ]
  },
  {
    "title": "Home comfort",
    "items": [
      {
        "name": "Towel warmer",
        "query": "bucket towel warmer"
      },
      {
        "name": "Weighted blanket",
        "query": "weighted blanket"
      },
      {
        "name": "Heated slippers",
        "query": "rechargeable heated slippers"
      },
      {
        "name": "Silk pillowcase",
        "query": "mulberry silk pillowcase"
      },
      {
        "name": "Cooling bed sheets",
        "query": "cooling bamboo bed sheets"
      },
      {
        "name": "Humidifier",
        "query": "levoit humidifier"
      },
      {
        "name": "Candle warmer lamp",
        "query": "candle warmer lamp"
      },
      {
        "name": "Handheld vacuum",
        "query": "shark handheld cordless vacuum"
      },
      {
        "name": "Automatic soap dispenser",
        "query": "simplehuman automatic soap dispenser"
      }
    ]
  },
  {
    "title": "Wellness & personal care",
    "items": [
      {
        "name": "Massage gun",
        "query": "theragun mini"
      },
      {
        "name": "Sunrise alarm clock",
        "query": "hatch restore sunrise alarm clock"
      },
      {
        "name": "Heated eye mask",
        "query": "heated eye mask"
      },
      {
        "name": "Foot massager",
        "query": "renpho foot massager"
      },
      {
        "name": "Neck massager",
        "query": "shiatsu neck massager"
      },
      {
        "name": "Water flosser",
        "query": "waterpik cordless water flosser"
      },
      {
        "name": "Electric shaver",
        "query": "philips norelco oneblade"
      },
      {
        "name": "Grooming kit",
        "query": "philips multigroom kit"
      },
      {
        "name": "Rechargeable hand warmers",
        "query": "ocoopa rechargeable hand warmers"
      }
    ]
  },
  {
    "title": "Kitchen & coffee",
    "items": [
      {
        "name": "Ninja Creami",
        "query": "ninja creami"
      },
      {
        "name": "Electric kettle",
        "query": "electric gooseneck kettle"
      },
      {
        "name": "Mini waffle maker",
        "query": "dash mini waffle maker"
      },
      {
        "name": "Portable blender",
        "query": "ninja blast portable blender"
      },
      {
        "name": "Digital meat thermometer",
        "query": "thermopro digital meat thermometer"
      },
      {
        "name": "Milk frother",
        "query": "nespresso aeroccino milk frother"
      },
      {
        "name": "Ember heated mug",
        "query": "ember temperature control mug"
      },
      {
        "name": "Cold brew maker",
        "query": "takeya cold brew coffee maker"
      },
      {
        "name": "Cocktail-making kit",
        "query": "cocktail shaker bartender kit"
      },
      {
        "name": "Insulated tumbler",
        "query": "owala insulated tumbler"
      }
    ]
  },
  {
    "title": "Technology",
    "items": [
      {
        "name": "Portable projector",
        "query": "portable mini projector"
      },
      {
        "name": "Bluetooth speaker",
        "query": "jbl flip bluetooth speaker"
      },
      {
        "name": "Wireless charging station",
        "query": "anker 3 in 1 magsafe charging station"
      },
      {
        "name": "Apple AirTag",
        "query": "apple airtag"
      },
      {
        "name": "Digital picture frame",
        "query": "aura digital picture frame"
      },
      {
        "name": "AirTag wallet",
        "query": "airtag wallet"
      },
      {
        "name": "Electric screwdriver",
        "query": "hoto electric screwdriver"
      },
      {
        "name": "Rechargeable flashlight",
        "query": "rechargeable flashlight"
      }
    ]
  },
  {
    "title": "Games & entertainment",
    "items": [
      {
        "name": "LEGO Botanicals",
        "query": "lego botanical collection"
      },
      {
        "name": "Poker set",
        "query": "poker chip set"
      },
      {
        "name": "Puzzles",
        "query": "ravensburger 1000 piece puzzle"
      },
      {
        "name": "We’re Not Really Strangers",
        "query": "we're not really strangers card game"
      },
      {
        "name": "Mini karaoke machine",
        "query": "portable mini karaoke machine"
      },
      {
        "name": "Codenames",
        "query": "codenames board game"
      },
      {
        "name": "The Mind",
        "query": "the mind card game"
      },
      {
        "name": "Wavelength",
        "query": "wavelength board game"
      },
      {
        "name": "Monopoly Deal",
        "query": "monopoly deal"
      },
      {
        "name": "Exploding Kittens",
        "query": "exploding kittens card game"
      }
    ]
  },
  {
    "title": "Outdoor & travel",
    "items": [
      {
        "name": "Portable hammock",
        "query": "eno portable hammock"
      },
      {
        "name": "Rechargeable camping lantern",
        "query": "rechargeable camping lantern"
      },
      {
        "name": "Compression packing cubes",
        "query": "compression packing cubes"
      },
      {
        "name": "Cooler backpack",
        "query": "insulated cooler backpack"
      },
      {
        "name": "Compact camping chair",
        "query": "compact folding camping chair"
      },
      {
        "name": "Portable camping cookware",
        "query": "camping cookware set"
      }
    ]
  },
  {
    "title": "Gourmet gifts",
    "items": [
      {
        "name": "Hot sauce gift set",
        "query": "hot ones hot sauce gift set"
      },
      {
        "name": "Premium olive oil",
        "query": "graza olive oil gift set"
      },
      {
        "name": "Gourmet chocolate",
        "query": "tonys chocolonely gift set"
      },
      {
        "name": "International snack box",
        "query": "international snack gift box"
      }
    ]
  }
];

export const RECOMMENDED_BY_TIER: Record<TierId, RecommendedGroup[]> = {
  "25to50": RECOMMENDED,
  "under25": [
    {
      "title": "Small luxuries",
      "items": [
        {
          "name": "Lip balm duo",
          "query": "premium lip balm gift set"
        },
        {
          "name": "Hand cream trio",
          "query": "loccitane mini hand cream trio"
        },
        {
          "name": "Shower steamers",
          "query": "aromatherapy shower steamers gift set"
        },
        {
          "name": "Body scrub",
          "query": "tree hut sugar scrub"
        },
        {
          "name": "Satin sleep mask",
          "query": "satin sleep eye mask"
        },
        {
          "name": "Mini candle",
          "query": "scented soy candle gift"
        }
      ]
    },
    {
      "title": "Home & kitchen",
      "items": [
        {
          "name": "Electric milk frother",
          "query": "handheld milk frother"
        },
        {
          "name": "Mini waffle maker",
          "query": "dash mini waffle maker"
        },
        {
          "name": "Silicone ice molds",
          "query": "large silicone ice cube molds"
        },
        {
          "name": "Coffee sampler",
          "query": "specialty coffee sampler gift"
        },
        {
          "name": "Reusable shopping bag",
          "query": "baggu reusable shopping bag"
        },
        {
          "name": "Mug warmer",
          "query": "electric coffee mug warmer"
        },
        {
          "name": "Spice sampler",
          "query": "gourmet spice seasoning sampler"
        }
      ]
    },
    {
      "title": "Games & useful tech",
      "items": [
        {
          "name": "Monopoly Deal",
          "query": "monopoly deal card game"
        },
        {
          "name": "The Mind",
          "query": "the mind card game"
        },
        {
          "name": "Taco Cat Goat Cheese Pizza",
          "query": "taco cat goat cheese pizza card game"
        },
        {
          "name": "Mini puzzle",
          "query": "adult jigsaw puzzle 500 pieces"
        },
        {
          "name": "Phone stand",
          "query": "foldable aluminum phone stand"
        },
        {
          "name": "Cable organizer",
          "query": "travel cable organizer pouch"
        },
        {
          "name": "Rechargeable book light",
          "query": "glocusent reading light"
        },
        {
          "name": "Bluetooth item finder",
          "query": "bluetooth key finder"
        }
      ]
    },
    {
      "title": "Travel & everyday",
      "items": [
        {
          "name": "Packing cubes",
          "query": "travel packing cubes"
        },
        {
          "name": "Compact umbrella",
          "query": "windproof travel umbrella"
        },
        {
          "name": "Travel jewelry case",
          "query": "compact travel jewelry case"
        },
        {
          "name": "Reusable hand warmers",
          "query": "reusable hand warmer"
        },
        {
          "name": "Insulated lunch bag",
          "query": "insulated lunch bag adult"
        },
        {
          "name": "Shoe cleaning kit",
          "query": "sneaker cleaning kit"
        },
        {
          "name": "Camping headlamp",
          "query": "rechargeable camping headlamp"
        }
      ]
    }
  ],
  "50to100": [
    {
      "title": "Home & wellness",
      "items": [
        {
          "name": "Heated throw blanket",
          "query": "electric heated throw blanket"
        },
        {
          "name": "Coop adjustable pillow",
          "query": "coop home goods adjustable pillow"
        },
        {
          "name": "Compact air purifier",
          "query": "levoit compact air purifier"
        },
        {
          "name": "Towel warmer",
          "query": "small bucket towel warmer"
        },
        {
          "name": "Heated foot massager",
          "query": "shiatsu heated foot massager"
        },
        {
          "name": "Sunrise alarm clock",
          "query": "sunrise alarm clock"
        },
        {
          "name": "Weighted blanket",
          "query": "weighted blanket adult"
        },
        {
          "name": "Silk pillowcase set",
          "query": "mulberry silk pillowcase set"
        }
      ]
    },
    {
      "title": "Kitchen & coffee",
      "items": [
        {
          "name": "Ninja personal blender",
          "query": "ninja personal blender"
        },
        {
          "name": "Compact air fryer",
          "query": "compact ninja air fryer"
        },
        {
          "name": "Electric gooseneck kettle",
          "query": "temperature control gooseneck kettle"
        },
        {
          "name": "Milk frother",
          "query": "electric automatic milk frother"
        },
        {
          "name": "Coffee grinder",
          "query": "burr coffee grinder"
        },
        {
          "name": "Cast iron Dutch oven",
          "query": "enameled cast iron dutch oven"
        },
        {
          "name": "Smart meat thermometer",
          "query": "wireless meat thermometer"
        },
        {
          "name": "Pasta maker",
          "query": "manual pasta maker machine"
        }
      ]
    },
    {
      "title": "Personal care",
      "items": [
        {
          "name": "Electric toothbrush",
          "query": "philips sonicare electric toothbrush"
        },
        {
          "name": "Cordless water flosser",
          "query": "waterpik cordless water flosser"
        },
        {
          "name": "Premium body care set",
          "query": "loccitane luxury gift set"
        },
        {
          "name": "Electric grooming kit",
          "query": "philips norelco multigroom"
        },
        {
          "name": "Massage gun",
          "query": "compact percussion massage gun"
        },
        {
          "name": "Hair styling brush",
          "query": "hot air styling brush"
        }
      ]
    },
    {
      "title": "Tech & hobbies",
      "items": [
        {
          "name": "Portable Bluetooth speaker",
          "query": "waterproof bluetooth speaker"
        },
        {
          "name": "Noise cancelling earbuds",
          "query": "wireless noise cancelling earbuds"
        },
        {
          "name": "Digital photo frame",
          "query": "wifi digital photo frame"
        },
        {
          "name": "Wireless charging station",
          "query": "anker 3 in 1 charging station"
        },
        {
          "name": "LEGO architecture kit",
          "query": "lego architecture adult"
        },
        {
          "name": "Outdoor hammock set",
          "query": "eno hammock straps set"
        },
        {
          "name": "Camping chair",
          "query": "portable folding camping chair"
        },
        {
          "name": "Insulated cooler backpack",
          "query": "premium insulated cooler backpack"
        }
      ]
    }
  ],
  "over100": [
    {
      "title": "Kitchen upgrades",
      "items": [
        {
          "name": "Nespresso Vertuo machine",
          "query": "nespresso vertuo coffee machine"
        },
        {
          "name": "Ninja Creami",
          "query": "ninja creami ice cream maker"
        },
        {
          "name": "Ninja Foodi",
          "query": "ninja foodi multicooker"
        },
        {
          "name": "Espresso machine",
          "query": "breville espresso machine"
        },
        {
          "name": "Stand mixer",
          "query": "kitchenaid stand mixer"
        },
        {
          "name": "Premium cookware set",
          "query": "stainless steel cookware set"
        },
        {
          "name": "Indoor pizza oven",
          "query": "electric indoor pizza oven"
        },
        {
          "name": "Countertop ice maker",
          "query": "nugget ice maker countertop"
        }
      ]
    },
    {
      "title": "Home & comfort",
      "items": [
        {
          "name": "Smart air purifier",
          "query": "levoit smart air purifier"
        },
        {
          "name": "Robot vacuum",
          "query": "robot vacuum mapping"
        },
        {
          "name": "Premium pillow set",
          "query": "coop home goods pillow set"
        },
        {
          "name": "Luxury bedding set",
          "query": "cotton percale luxury sheet set"
        },
        {
          "name": "Heated bidet seat",
          "query": "electric heated bidet toilet seat"
        },
        {
          "name": "Cordless stick vacuum",
          "query": "cordless stick vacuum"
        },
        {
          "name": "Premium towel warmer",
          "query": "large luxury towel warmer"
        },
        {
          "name": "Smart sunrise alarm",
          "query": "hatch restore sunrise alarm clock"
        }
      ]
    },
    {
      "title": "Tech & wellness",
      "items": [
        {
          "name": "Noise cancelling headphones",
          "query": "bose sony noise cancelling headphones"
        },
        {
          "name": "E-reader",
          "query": "kindle paperwhite"
        },
        {
          "name": "Portable projector",
          "query": "portable mini projector"
        },
        {
          "name": "Smartwatch",
          "query": "smartwatch fitness"
        },
        {
          "name": "Digital picture frame",
          "query": "aura digital picture frame"
        },
        {
          "name": "Temperature-controlled mug",
          "query": "ember smart mug"
        },
        {
          "name": "Premium massage gun",
          "query": "theragun massage gun"
        },
        {
          "name": "Electric toothbrush upgrade",
          "query": "philips sonicare diamondclean"
        }
      ]
    },
    {
      "title": "Outdoor & hobbies",
      "items": [
        {
          "name": "Portable power station",
          "query": "portable camping power station"
        },
        {
          "name": "Premium camping tent",
          "query": "family camping tent"
        },
        {
          "name": "Premium cooler",
          "query": "yeti hard cooler"
        },
        {
          "name": "Inflatable paddle board",
          "query": "inflatable stand up paddle board"
        },
        {
          "name": "LEGO collector set",
          "query": "lego icons adult building set"
        },
        {
          "name": "Instant camera bundle",
          "query": "fujifilm instax camera bundle"
        },
        {
          "name": "Portable karaoke speaker",
          "query": "portable karaoke speaker microphone"
        },
        {
          "name": "Electric tool kit",
          "query": "cordless drill driver tool kit"
        }
      ]
    }
  ],
};

export const RECOMMENDED_BUDGETS: Record<TierId, { min?: number; max?: number }> = {
  under25: { max: 25 },
  "25to50": { min: 25, max: 50 },
  "50to100": { min: 50, max: 100 },
  over100: { min: 100 },
};

export function recommendedGroups(text = "", tier: TierId = "25to50"): RecommendedGroup[] {
  const normalize = (s: string) => s.normalize("NFKD").replace(/[^a-zA-Z0-9 ]/g, "").toLowerCase();
  const words = normalize(text).split(/\s+/).filter(Boolean);
  return RECOMMENDED_BY_TIER[tier].map(group => ({ ...group, items: group.items.filter(item => words.every(word => normalize(group.title + " " + item.name + " " + item.query).includes(word))) })).filter(group => group.items.length > 0);
}
