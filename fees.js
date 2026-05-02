(function (root) {
  "use strict";

  const RATE_SOURCES = [
    {
      label: "eBay Selling fees",
      url: "https://www.ebay.com/help/selling-fees/selling/selling-fees?id=4822"
    },
    {
      label: "eBay Store selling fees",
      url: "https://www.ebay.com/help/selling/fees-credits-invoices/store-selling-fees?id=4809"
    },
    {
      label: "Top Rated Plus policy",
      url: "https://www.ebay.com/help/policies/selling-policies/seller-performance-standards?id=4347"
    },
    {
      label: "Promoted Listings Standard",
      url: "https://www.ebay.com/help/selling/promoted-listings-overview/listings/promoted-listings-standard?id=4164"
    }
  ];

  const t = (upTo, rate) => ({ upTo, rate });
  const b = (upTo, rate) => ({ upTo, rate });

  const tier7500 = (firstRate) => ({
    kind: "tiered",
    tiers: [t(7500, firstRate), t(null, 0.0235)]
  });

  const tier2500 = (firstRate) => ({
    kind: "tiered",
    tiers: [t(2500, firstRate), t(null, 0.0235)]
  });

  const tier1000 = (firstRate) => ({
    kind: "tiered",
    tiers: [t(1000, firstRate), t(null, 0.0235)]
  });

  const flat = (rate) => ({
    kind: "flat",
    brackets: [b(null, rate)]
  });

  const flatBrackets = (...brackets) => ({
    kind: "flat",
    brackets
  });

  const conditional = (...branches) => ({
    kind: "conditional",
    branches
  });

  const atLeast = (min, rule) => ({ min, rule });
  const below = (lt, rule) => ({ lt, rule });

  const waivePerOrder = (rule) => Object.assign({}, rule, { waivePerOrder: true });

  const noStoreRules = {
    default: tier7500(0.136),
    most_categories: tier7500(0.136),
    motors_parts_accessories: tier7500(0.136),
    books_magazines: tier7500(0.153),
    movies_tv: tier7500(0.153),
    music_most: tier7500(0.153),
    coins_paper: tier7500(0.1325),
    bullion: flatBrackets(b(7500, 0.136), b(null, 0.07)),
    collectible_cards: tier7500(0.1325),
    sports_trading_cards: tier7500(0.1325),
    collectible_card_games: tier7500(0.1325),
    womens_bags: flatBrackets(b(2000, 0.15), b(null, 0.09)),
    jewelry_watches_most: flatBrackets(b(5000, 0.15), b(null, 0.09)),
    watches: {
      kind: "tiered",
      tiers: [t(1000, 0.15), t(7500, 0.065), t(null, 0.03)]
    },
    art_nfts: flat(0.05),
    movie_nfts: flat(0.05),
    music_nfts: flat(0.05),
    ccg_nfts: flat(0.05),
    emerging_nfts: flat(0.05),
    non_sport_nfts: flat(0.05),
    sports_card_nfts: flat(0.05),
    business_heavy: {
      kind: "tiered",
      tiers: [t(15000, 0.03), t(null, 0.005)]
    },
    guitars: tier7500(0.067),
    athletic_shoes: conditional(
      atLeast(150, waivePerOrder(flat(0.08))),
      below(150, flat(0.136))
    )
  };

  const starterRules = Object.assign({}, noStoreRules);

  const basicPlusRules = {
    default: tier2500(0.127),
    most_categories: tier2500(0.127),
    all_other: tier2500(0.127),
    antiques: tier2500(0.127),
    art_most: tier2500(0.127),
    art_nfts: flat(0.05),
    baby: tier2500(0.127),
    books_magazines: tier2500(0.153),
    business_most: tier2500(0.127),
    business_heavy: {
      kind: "tiered",
      tiers: [t(15000, 0.025), t(null, 0.005)]
    },
    cameras_most: tier2500(0.0935),
    camera_accessories: tier2500(0.127),
    cell_phones_most: tier2500(0.0935),
    cell_accessories: tier2500(0.127),
    clothing_most: tier2500(0.127),
    womens_bags: flatBrackets(b(2000, 0.13), b(null, 0.07)),
    athletic_shoes: conditional(
      atLeast(150, waivePerOrder(flat(0.07))),
      below(150, flat(0.127))
    ),
    coins_paper: {
      kind: "tiered",
      tiers: [t(4000, 0.09), t(null, 0.0235)]
    },
    bullion: flatBrackets(b(1500, 0.075), b(10000, 0.05), b(null, 0.045)),
    collectibles_most: tier2500(0.127),
    collectible_cards: tier2500(0.1235),
    emerging_nfts: flat(0.05),
    non_sport_nfts: flat(0.05),
    computers_most: tier2500(0.0935),
    computers_core: tier2500(0.0735),
    computers_accessories: tier2500(0.127),
    consumer_electronics_most: tier2500(0.0935),
    consumer_electronics_accessories: tier2500(0.127),
    crafts: tier2500(0.127),
    dolls_bears: tier2500(0.127),
    entertainment_memorabilia: tier2500(0.127),
    health_beauty: tier2500(0.127),
    home_garden: tier2500(0.127),
    jewelry_watches_most: flatBrackets(b(5000, 0.13), b(null, 0.07)),
    watches: {
      kind: "tiered",
      tiers: [t(1000, 0.125), t(5000, 0.04), t(null, 0.03)]
    },
    motors_parts_accessories: tier1000(0.115),
    motors_tires: tier1000(0.095),
    motors_apparel: tier1000(0.127),
    motors_in_car_tech: tier1000(0.0935),
    movies_tv: tier2500(0.153),
    movie_nfts: flat(0.05),
    music_most: tier2500(0.153),
    vinyl_records: tier2500(0.127),
    music_nfts: flat(0.05),
    musical_instruments_most: tier2500(0.1035),
    dj_pro_audio: tier2500(0.0935),
    guitars: tier2500(0.067),
    pet_supplies: tier2500(0.127),
    pottery_glass: tier2500(0.127),
    specialty_services: tier2500(0.127),
    sporting_goods: tier2500(0.127),
    sports_mem_most: tier2500(0.127),
    sports_trading_cards: tier2500(0.1235),
    sports_card_nfts: flat(0.05),
    stamps: tier2500(0.097),
    toys_hobbies_most: tier2500(0.127),
    collectible_card_games: tier2500(0.1235),
    ccg_nfts: flat(0.05),
    video_games_most: tier2500(0.0935),
    video_game_accessories: tier2500(0.127),
    video_game_consoles: tier2500(0.0735)
  };

  const categories = [
    { id: "most_categories", group: "Core", label: "Most categories", tags: "general default eBay Motors Parts & Accessories automotive tools safety security" },
    { id: "all_other", group: "Core", label: "All other categories", tags: "basic store default" },
    { id: "antiques", group: "Core", label: "Antiques", tags: "vintage antique" },
    { id: "baby", group: "Core", label: "Baby", tags: "infant toddler" },
    { id: "crafts", group: "Core", label: "Crafts", tags: "craft supplies" },
    { id: "dolls_bears", group: "Core", label: "Dolls & Bears", tags: "dolls bears" },
    { id: "entertainment_memorabilia", group: "Core", label: "Entertainment Memorabilia", tags: "memorabilia celebrity movie theater" },
    { id: "health_beauty", group: "Core", label: "Health & Beauty", tags: "beauty personal care" },
    { id: "home_garden", group: "Core", label: "Home & Garden", tags: "home garden tools furniture" },
    { id: "pet_supplies", group: "Core", label: "Pet Supplies", tags: "pets animals" },
    { id: "pottery_glass", group: "Core", label: "Pottery & Glass", tags: "ceramics glass" },
    { id: "specialty_services", group: "Core", label: "Specialty Services", tags: "services" },
    { id: "sporting_goods", group: "Core", label: "Sporting Goods", tags: "sports fitness outdoor" },
    { id: "art_most", group: "Art & Collectibles", label: "Most Art categories", tags: "art paintings prints sculpture" },
    { id: "art_nfts", group: "Art & Collectibles", label: "Art NFTs", tags: "nft digital art" },
    { id: "collectibles_most", group: "Art & Collectibles", label: "Most Collectibles categories", tags: "collectibles memorabilia" },
    { id: "collectible_cards", group: "Art & Collectibles", label: "Comic Books & Memorabilia / Non-Sport Trading Cards", tags: "comic books comics non sport cards trading cards" },
    { id: "emerging_nfts", group: "Art & Collectibles", label: "Emerging NFTs", tags: "nft emerging" },
    { id: "non_sport_nfts", group: "Art & Collectibles", label: "Non-Sport Trading Card NFTs", tags: "nft cards" },
    { id: "sports_mem_most", group: "Art & Collectibles", label: "Most Sports Mem, Cards & Fan Shop categories", tags: "sports memorabilia fan shop" },
    { id: "sports_trading_cards", group: "Art & Collectibles", label: "Sports Trading Cards", tags: "sports cards trading cards" },
    { id: "sports_card_nfts", group: "Art & Collectibles", label: "Sport Trading Card NFTs", tags: "nft sports cards" },
    { id: "stamps", group: "Art & Collectibles", label: "Stamps", tags: "postage stamp" },
    { id: "business_most", group: "Business & Industrial", label: "Most Business & Industrial categories", tags: "business industrial" },
    { id: "business_heavy", group: "Business & Industrial", label: "Heavy Equipment / Commercial Presses / Food Trucks", tags: "heavy equipment commercial printing presses food trucks trailers carts" },
    { id: "cameras_most", group: "Electronics", label: "Most Cameras & Photo categories", tags: "camera photo drone" },
    { id: "camera_accessories", group: "Electronics", label: "Camera accessories / replacement parts / tripods / other", tags: "camera accessories memory cards parts tools tripods supports" },
    { id: "cell_phones_most", group: "Electronics", label: "Most Cell Phones & Accessories categories", tags: "cell phones smartphones accessories" },
    { id: "cell_accessories", group: "Electronics", label: "Cell Phone Accessories except memory cards", tags: "phone accessories cases chargers" },
    { id: "computers_most", group: "Electronics", label: "Most Computers/Tablets & Networking categories", tags: "computer tablet networking" },
    { id: "computers_core", group: "Electronics", label: "Desktops, laptops, tablets, CPUs, memory, drives, monitors, printers", tags: "desktop laptop tablet cpu memory ram motherboard hard drive ssd monitor printer scanner" },
    { id: "computers_accessories", group: "Electronics", label: "Computer accessories, cables, keyboards, 3D printer supplies", tags: "computer accessories cables keyboard mice 3d printer tablet ebook reader accessories" },
    { id: "consumer_electronics_most", group: "Electronics", label: "Most Consumer Electronics categories", tags: "consumer electronics audio video vr" },
    { id: "consumer_electronics_accessories", group: "Electronics", label: "Consumer electronics accessories and parts", tags: "battery power audio accessories tv video parts car electronics gps vr cases parts" },
    { id: "video_games_most", group: "Electronics", label: "Most Video Games & Consoles categories", tags: "video games consoles gaming" },
    { id: "video_game_accessories", group: "Electronics", label: "Video games, accessories, replacement parts and tools", tags: "video games accessories replacement parts tools" },
    { id: "video_game_consoles", group: "Electronics", label: "Video Game Consoles", tags: "console xbox playstation nintendo" },
    { id: "clothing_most", group: "Fashion", label: "Most Clothing, Shoes & Accessories categories", tags: "clothing shoes fashion apparel" },
    { id: "womens_bags", group: "Fashion", label: "Women's Bags & Handbags", tags: "bags handbags purses" },
    { id: "athletic_shoes", group: "Fashion", label: "Men's or Women's Athletic Shoes", tags: "sneakers athletic shoes authenticity guarantee" },
    { id: "jewelry_watches_most", group: "Fashion", label: "Jewelry & Watches except watches, parts and accessories", tags: "jewelry watches rings necklaces bracelets" },
    { id: "watches", group: "Fashion", label: "Watches, Parts & Accessories", tags: "watches watch parts accessories" },
    { id: "books_magazines", group: "Media", label: "Books & Magazines", tags: "books magazines" },
    { id: "movies_tv", group: "Media", label: "Movies & TV except Movie NFTs", tags: "movies tv dvd bluray vhs" },
    { id: "movie_nfts", group: "Media", label: "Movie NFTs", tags: "nft movie" },
    { id: "music_most", group: "Media", label: "Music except Vinyl Records and Music NFTs", tags: "music cd cassette" },
    { id: "vinyl_records", group: "Media", label: "Vinyl Records", tags: "vinyl records lp" },
    { id: "music_nfts", group: "Media", label: "Music NFTs", tags: "nft music" },
    { id: "motors_parts_accessories", group: "Motors Parts & Accessories", label: "eBay Motors Parts & Accessories", tags: "motors automotive parts accessories tools safety security" },
    { id: "motors_tires", group: "Motors Parts & Accessories", label: "Motors tire exceptions", tags: "tires wheels racing golf cart aircraft commercial truck" },
    { id: "motors_apparel", group: "Motors Parts & Accessories", label: "Motors apparel, protective gear and merchandise", tags: "motors apparel protective gear merchandise" },
    { id: "motors_in_car_tech", group: "Motors Parts & Accessories", label: "Motors in-car technology, GPS and security", tags: "in car technology gps security car electronics" },
    { id: "musical_instruments_most", group: "Musical Instruments", label: "Most Musical Instruments & Gear categories", tags: "musical instruments gear" },
    { id: "dj_pro_audio", group: "Musical Instruments", label: "DJ Equipment / Pro Audio Equipment", tags: "dj pro audio" },
    { id: "guitars", group: "Musical Instruments", label: "Guitars & Basses", tags: "guitar guitars basses musical instruments" },
    { id: "coins_paper", group: "Money", label: "Coins & Paper Money except Bullion", tags: "coins paper money currency" },
    { id: "bullion", group: "Money", label: "Bullion", tags: "gold silver bullion coins bars" },
    { id: "toys_hobbies_most", group: "Toys & Hobbies", label: "Most Toys & Hobbies categories", tags: "toys hobbies games" },
    { id: "collectible_card_games", group: "Toys & Hobbies", label: "Collectible Card Games except CCG NFTs", tags: "ccg pokemon magic yugioh cards" },
    { id: "ccg_nfts", group: "Toys & Hobbies", label: "CCG NFTs", tags: "nft ccg collectible card games" },
    { id: "unsupported_vehicles", group: "Unsupported v1", label: "Whole vehicles on eBay Motors", tags: "vehicle car truck motorcycle boat motors", unsupported: true },
    { id: "unsupported_real_estate", group: "Unsupported v1", label: "Real Estate listings", tags: "real estate land manufactured timeshare commercial residential", unsupported: true },
    { id: "unsupported_classified", group: "Unsupported v1", label: "Classified Ads and notices", tags: "classified ad notice funeral cemetery information products reward points", unsupported: true }
  ];

  const data = {
    reviewedOn: "2026-05-02",
    currency: "USD",
    sources: RATE_SOURCES,
    internationalRate: 0.0165,
    topRatedPlusDiscount: 0.10,
    perOrderFee: {
      threshold: 10,
      atOrBelow: 0.30,
      above: 0.40
    },
    profiles: [
      {
        id: "no-store",
        label: "No Store",
        note: "Regular eBay.com seller fee table."
      },
      {
        id: "starter-store",
        label: "Starter Store",
        note: "Starter Store final value fees use the Starter Store table."
      },
      {
        id: "basic-plus-store",
        label: "Basic / Premium / Anchor / Enterprise Store",
        note: "Lower Store rates for Basic and higher subscriptions."
      }
    ],
    categories,
    ruleSets: {
      "no-store": noStoreRules,
      "starter-store": starterRules,
      "basic-plus-store": basicPlusRules
    },
    unsupportedMessage:
      "This calculator covers regular eBay.com merchandise final value fees. Whole vehicles, Real Estate, Classified Ads, notices, refunds, currency conversion, and multi-quantity order rules need a separate fee model."
  };

  root.EBAY_FEE_RULES = Object.freeze(data);

  if (typeof module !== "undefined" && module.exports) {
    module.exports = data;
  }
})(typeof window !== "undefined" ? window : globalThis);
