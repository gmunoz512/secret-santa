// Shared search vocabulary for the catalog and budget-specific shopping ideas.
// Match concepts rather than requiring the exact wording used by a merchant.
const normalize = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/['’]/g, "")
  .replace(/\bmake[\s-]+up\b/g, "makeup")
  .replace(/\bskin[\s-]+care\b/g, "skincare")
  .replace(/\bself[\s-]+care\b/g, "selfcare")
  .replace(/\bkitchen[\s-]+ware\b/g, "kitchenware")
  .replace(/[^a-z0-9]+/g, " ").trim();

const concepts: Record<string, string> = {
  makeup: "makeup cosmetics cosmetic mascara lipstick lipgloss lip gloss eyeshadow eyeliner foundation blush concealer makeup brush",
  beauty: "makeup cosmetics skincare beauty body care body wash lip balm perfume fragrance hand cream facial serum sunscreen hair care shampoo body scrub makeup brush",
  skincare: "skincare skin care face mask facial moisturizer serum cleanser sunscreen eye cream lip balm",
  selfcare: "selfcare wellness massage spa shower steamer bath body care hand cream sleep mask heated eye mask skincare",
  game: "game games board game card game tabletop puzzle codenames monopoly lego poker wavelength the mind conversation cards karaoke xbox playstation nintendo",
  games: "game games board game card game tabletop puzzle codenames monopoly lego poker wavelength the mind conversation cards karaoke xbox playstation nintendo",
  kitchenware: "kitchenware cookware kitchen cooking skillet pan pot blender kettle waffle maker air fryer food processor mixer pressure cooker thermometer griddle utensil cutting board coffee maker milk frother ice maker espresso bread maker sous vide",
  cookware: "cookware skillet pan pot dutch oven cast iron griddle cooking set",
  kitchen: "kitchenware cookware kitchen cooking skillet pan pot blender kettle waffle maker air fryer food processor mixer pressure cooker thermometer griddle utensil cutting board coffee maker milk frother ice maker espresso bread maker sous vide",
  tech: "tech technology electronic digital smart wireless bluetooth headphones earbuds speaker charger power bank projector keyboard monitor tablet camera airtag ereader",
  technology: "tech technology electronic digital smart wireless bluetooth headphones earbuds speaker charger power bank projector keyboard monitor tablet camera airtag ereader",
  camping: "camping outdoors outdoor hiking tent hammock lantern headlamp cooler sleeping bag portable power station",
  travel: "travel luggage suitcase backpack packing cube toiletry bag passport portable umbrella",
  wellness: "wellness massage massager heated blanket heating pad sleep sunrise alarm pillow air purifier yoga recovery fitness",
  coffee: "coffee espresso nespresso kettle milk frother grinder cold brew coffee maker",
  fragrance: "fragrance perfume cologne eau de parfum eau de toilette scented body mist",
  fitness: "fitness exercise workout yoga resistance band weights smartwatch massage recovery",
  gifts: "gift gifts set kit bundle sampler",
};
const aliases: Record<string, string> = {
  cosmetic: "makeup", cosmetics: "makeup", gaming: "games", kitchenwares: "kitchenware",
  electronics: "tech", electronic: "tech", gadgets: "tech", gadget: "tech",
  outdoors: "camping", outdoor: "camping", travelling: "travel", traveling: "travel",
  perfumes: "fragrance", perfume: "fragrance", fragrances: "fragrance",
};
const phrases: Record<string, string[]> = {
  makeup: ["makeup brush", "lip gloss", "eye shadow"], beauty: ["body care", "body wash", "lip balm", "hand cream", "body scrub", "hair care"],
  selfcare: ["shower steamer", "body care", "hand cream", "sleep mask", "heated eye mask"],
  games: ["board game", "card game", "the mind", "conversation cards"], game: ["board game", "card game", "the mind", "conversation cards"],
  kitchenware: ["waffle maker", "air fryer", "food processor", "pressure cooker", "cutting board", "coffee maker", "milk frother", "ice maker", "bread maker", "sous vide"],
  kitchen: ["waffle maker", "air fryer", "food processor", "pressure cooker", "cutting board", "coffee maker", "milk frother", "ice maker", "bread maker", "sous vide"],
  tech: ["power bank"], technology: ["power bank"], camping: ["sleeping bag", "portable power station"], travel: ["packing cube", "toiletry bag"],
  wellness: ["heated blanket", "heating pad", "sunrise alarm", "air purifier"], coffee: ["milk frother", "cold brew", "coffee maker"], fragrance: ["eau de parfum", "eau de toilette", "body mist"],
};
function tokenMatches(word: string, tokens: string[]) {
  const singular = (value: string) => value.length > 4 && value.endsWith("ies") ? value.slice(0, -3) + "y" : value.length > 3 && value.endsWith("s") && !value.endsWith("ss") ? value.slice(0, -1) : value;
  const root = singular(word);
  return tokens.some(token => singular(token) === root || (root.length >= 3 && singular(token).startsWith(root)));
}
export function matchesGiftSearch(text: string, description: string): boolean {
  const terms = normalize(text).split(" ").filter(Boolean);
  const hay = normalize(description);
  const tokens = hay.split(" ");
  return terms.every(term => {
    if (tokenMatches(term, tokens)) return true;
    const concept = aliases[term] ?? term;
    const multi = phrases[concept] ?? [];
    const vocabulary = (concepts[concept] ?? "").split(" ").filter(word => word && !multi.some(phrase => phrase.split(" ").includes(word)));
    return vocabulary.some(word => tokenMatches(word, tokens)) ||
      multi.some(phrase => (" " + hay + " ").includes(" " + phrase + " ") || (" " + hay + " ").includes(" " + phrase + "s "));
  });
}
