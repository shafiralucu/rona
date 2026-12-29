import { hexToLab, type Lab } from "@/lib/color/convert";

/**
 * Real products only. Shade names and color codes are copied from the brand's own product page
 * on `PRODUCTS_CHECKED`. The codes are website swatches, not measurements of the product.
 * To add a product, copy it from the brand's page and update the date. Never fill in a shade from memory.
 */
export const PRODUCTS_CHECKED = "2026-12-29";

export type Undertone = "W" | "N" | "C";
export type ProductShade = { name: string; hex: string; lab: Lab };
export type BaseShade = ProductShade & { undertone: Undertone; level: number };
export type Product<S = ProductShade> = { brand: string; name: string; url: string; shades: S[] };

function parse(source: string): ProductShade[] {
  return source.split(",").map((part) => {
    const match = /^(.+) (#[0-9A-F]{6})$/.exec(part.trim());
    if (!match?.[1] || !match[2]) throw new Error(`Invalid product shade: "${part.trim()}"`);
    return { name: match[1], hex: match[2], lab: hexToLab(match[2]) };
  });
}

/** Make Over codes: the letter is the undertone and the first digit the depth, from 0 (Porcelain) to 7 (Ebony). */
function parseBase(source: string): BaseShade[] {
  return parse(source).map((shade) => {
    const match = /^([WNC])(\d)\d /.exec(shade.name);
    if (!match) throw new Error(`No undertone code: "${shade.name}"`);
    return { ...shade, undertone: match[1] as Undertone, level: Number(match[2]) };
  });
}

export const BASE: Product<BaseShade> = {
  brand: "Make Over", name: "Powerstay Sync Matte Cushion",
  url: "https://www.makeoverforall.com/product/make-over-powerstay-sync-matte-cushion/271",
  shades: parseBase(
    "N00 Porcelain #F5EBE1, N10 Marble #E5C9BB, C11 Pink Marble #ECD7CE, W12 Warm Marble #FBE3BF, " +
    "N20 Ivory #F7CCB7, W20 Creme Ivory #F2DCB1, W21 Coral Ivory #EDC6A9, W22 Warm Ivory #EDC7A5, C21 Pink Ivory #E5C5BB, " +
    "N30 Natural Beige #E7C3B3, W30 Creme Beige #DFA97E, C31 Pink Beige #E4A681, W32 Warm Beige #E4B07A, W33 Honey Beige #E7B9A2, " +
    "N40 Sand #D99B76, W40 Creme Sand #EBC59B, W41 Coral Sand #E1AF98, C41 Cool Sand #D08C69, W42 Warm Sand #CEA08B, " +
    "N50 Tan #D1957E, W50 Creme Tan #AE7C5B, C51 Cool Tan #B07868, W60 Creme Cocoa #99674C, C62 Rich Cocoa #855C49, N70 Ebony #91664A",
  ),
};

export const LIPS: Product[] = [
  {
    brand: "Make Over", name: "Powerstay Glazed Lock Lip Pigment",
    url: "https://www.makeoverforall.com/product/make-over-powerstay-glazed-lock-lip-pigment-2/264",
    shades: parse(
      "D01 Lover #BC5C67, D02 Vixen #9F1842, D03 Never #9C5660, D04 IYKYK #C16569, D05 Summertime #E06D48, D06 Karma #D01534, " +
      "D07 Hallway #831D24, D08 Uplift #BD5043, D09 Skye Glaze #D97F63, D10 DNA #E57368, D11 Pompous 2.0 #B04E4C, D12 Vintage #6A2318, " +
      "D13 Gimme! #9A3A2F, D14 Cherry #701D2D, D15 Psyched #A62142, D16 California #B35557, D17 As If #D03C5D, D18 Duchess #C86575",
    ),
  },
  {
    brand: "Somethinc", name: "Checkmatte Transferproof Lipstick",
    url: "https://www.somethinc.com/id/product/detail/checkmatte-transferproof-lipstick",
    // 03 Gambit, 08 Priest and 18 King share one color code on the brand's page, so they are left out.
    shades: parse(
      "01 Bishop #C96855, 02 Pawn #D58880, 04 Grandmaster #B35C4B, 05 Knight #AD3246, 06 Mage #892734, 07 Cold #D38178, 09 Soleyn #DE6A61, " +
      "10 Halo #C46D51, 11 Joker #D95B45, 12 Queen #9B1432, 13 Swipe #ED6653, 14 Witty #DE626A, 15 Capture #AF5559, 16 Paladin #C64142, " +
      "17 Castle #D4806E, 19 Endgame #873240, 20 Rouge #A5303A, 21 Clover #994855",
    ),
  },
  {
    brand: "Somethinc", name: "Forever Stay LightComfort Lip Matte",
    url: "https://www.somethinc.com/id/product/detail/forever-stay-lightcomfort-lip-matte",
    shades: parse(
      "01 Nude #B46569, 02 Cozy #C06A7D, 03 Frappe #BA7171, 04 Dolce #E47C91, 05 Wink #E0728C, 06 Baby #BF576C, 07 Lowkey #C06762, " +
      "08 Chai #E5999C, 09 Hottie #9B5159, 10 Chili #9B3A3D, 11 GGWP #AA374A, 12 XOXO #8C2A38",
    ),
  },
];

export const BLUSH: Product[] = [
  {
    brand: "Make Over", name: "Hydrastay Liquid Tint Blush",
    url: "https://www.makeoverforall.com/product/make-over-hydrastay-liquid-tint-blush/236",
    shades: parse("01 Flair #EA8D96, 02 Gala #BE586A, 03 Solace #F3B2B1, 04 Dolce #F8A194, 05 Sun-Baked #EB8075"),
  },
];
