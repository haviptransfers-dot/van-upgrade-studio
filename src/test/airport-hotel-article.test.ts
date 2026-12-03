import { describe, expect, it } from "vitest";
import { blogPosts, localizePost } from "@/data/blogPosts";


const post = blogPosts.find((p) => p.slug === "private-transfer-athens-airport-to-hotel");
if (!post) throw new Error("Missing airport-to-hotel article");

describe("airport-to-hotel article (all 8 languages)", () => {
  it.each(["en", "el", "de", "es", "fr", "it", "he", "ar"])("%s has three FAQs, two hotel sections and four links", (lang) => {
    const p = localizePost(post, lang);
    expect(p.sections.filter((s) => s.faq)).toHaveLength(3);
    expect(p.metaDescription.length).toBeLessThanOrEqual(155);
    const text = JSON.stringify(p.sections);
    for (const path of ["airport-transfer-athens/", "piraeus-port-transfer/", "blog/mercedes-vito-vip-chauffeur-service-athens/"]) {
      expect(text).toContain(`(https://haviptransfers.gr/${path})`);
    }
    expect(text).toContain("](https://haviptransfers.gr/)");
    expect(text).not.toMatch(/V-Class|LTD/);
  });

  it.each(["en", "el", "de", "es", "fr", "it", "he", "ar"])("%s publishes only the confirmed city-centre prices", (lang) => {
    const faqs = localizePost(post, lang).sections.filter((section) => section.faq);
    const priced = faqs.filter((section) => section.paragraphs?.some((answer) => answer.includes("€")));
    expect(priced).toHaveLength(1);
    expect(priced[0].paragraphs?.[0].match(/€\d+/g)).toEqual(["€85", "€100", "€20"]);
    expect(priced[0].paragraphs?.[0]).toContain("5–7");
  });

  it.each(["en", "el", "de", "es", "fr", "it", "he", "ar"])("%s states the confirmed night surcharge and hours", (lang) => {
    const answers = localizePost(post, lang).sections.filter((section) => section.faq).flatMap((section) => section.paragraphs ?? []).join(" ");
    expect(answers).toContain("+€20");
    expect(answers.match(/\d{2}:\d{2}/g)).toEqual(["00:00", "05:00"]);
  });
});
