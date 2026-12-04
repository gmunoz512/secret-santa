// Direct retailer search destinations. No scraped listings, paid APIs or affiliate tags.
const stores = [
  { id:"target", name:"Target", description:"Home, everyday gifts & toys", base:"https://www.target.com/s", parameter:"searchTerm" },
  { id:"walmart", name:"Walmart", description:"Everyday gifts & essentials", base:"https://www.walmart.com/search", parameter:"q" },
  { id:"etsy", name:"Etsy", description:"Personalized & handmade gifts", base:"https://www.etsy.com/search", parameter:"q" },
  { id:"bestbuy", name:"Best Buy", description:"Tech & electronics", base:"https://www.bestbuy.com/site/searchpage.jsp", parameter:"st" },
  { id:"sephora", name:"Sephora", description:"Beauty & fragrance", base:"https://www.sephora.com/search", parameter:"keyword" },
] as const;

export function retailerSearches(raw: string) {
  const query = raw.trim().replace(/\s+/g," ").slice(0,120);
  if (!query) return [];
  return stores.map(store => {
    const url = new URL(store.base);
    url.searchParams.set(store.parameter,query);
    return { id:store.id,name:store.name,description:store.description,href:url.toString() };
  });
}
