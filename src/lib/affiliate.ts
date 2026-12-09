export function getPartnerAffiliateUrl(notebook: {
  name: string;
  brand?: string;
  affiliateUrl?: string;
}): string {
  if (notebook.affiliateUrl && notebook.affiliateUrl.trim()) {
    return notebook.affiliateUrl.trim();
  }
  const tag = process.env.NEXT_PUBLIC_AMAZON_PARTNER_TAG || "notematch-20";
  const query = [notebook.brand, notebook.name].filter(Boolean).join(" ").trim();
  return `https://www.amazon.com.br/s?k=${encodeURIComponent(query)}&tag=${encodeURIComponent(tag)}`;
}
