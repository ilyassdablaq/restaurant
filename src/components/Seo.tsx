import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  SITE_URL,
  SITE_NAME,
  DEFAULT_OG_IMAGE,
  TWITTER_HANDLE,
  SUPPORTED_LANGS,
  ogLocale,
  absoluteUrl,
} from "@/lib/seo";

type SeoProps = {
  title: string;
  description: string;
  path: string;                     // canonical path, e.g. "/", "/impressum"
  image?: string;                   // og:image
  type?: "website" | "article" | "restaurant.menu";
  noindex?: boolean;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
  hreflang?: boolean;               // default true
  keywords?: string;                // comma-separated <meta name="keywords">
};

const MANAGED_ATTR = "data-seo-managed";

function setMeta(selector: string, attr: "name" | "property", key: string, content: string) {
  if (!content) return;
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    el.setAttribute(MANAGED_ATTR, "true");
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function setLink(rel: string, href: string, attrs: Record<string, string> = {}) {
  const selectorParts = [`link[rel="${rel}"]`];
  if (attrs.hreflang) selectorParts.push(`[hreflang="${attrs.hreflang}"]`);
  const selector = selectorParts.join("");
  let el = document.head.querySelector<HTMLLinkElement>(selector);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    el.setAttribute(MANAGED_ATTR, "true");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
  Object.entries(attrs).forEach(([k, v]) => el!.setAttribute(k, v));
}

function clearManaged(role: string) {
  document.head
    .querySelectorAll(`[${MANAGED_ATTR}="${role}"]`)
    .forEach((n) => n.parentNode?.removeChild(n));
}

function setJsonLd(jsonLd?: Record<string, unknown> | Record<string, unknown>[]) {
  clearManaged("ld");
  if (!jsonLd) return;
  const blocks = Array.isArray(jsonLd) ? jsonLd : [jsonLd];
  blocks.forEach((block) => {
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.setAttribute(MANAGED_ATTR, "ld");
    script.text = JSON.stringify(block);
    document.head.appendChild(script);
  });
}

function setHreflang(path: string) {
  // Remove previously injected hreflang links
  document.head
    .querySelectorAll(`link[rel="alternate"][${MANAGED_ATTR}]`)
    .forEach((n) => n.parentNode?.removeChild(n));
  SUPPORTED_LANGS.forEach((lng) => {
    const link = document.createElement("link");
    link.setAttribute("rel", "alternate");
    link.setAttribute("hreflang", lng);
    link.setAttribute("href", `${absoluteUrl(path)}?lng=${lng}`);
    link.setAttribute(MANAGED_ATTR, "true");
    document.head.appendChild(link);
  });
  const xDefault = document.createElement("link");
  xDefault.setAttribute("rel", "alternate");
  xDefault.setAttribute("hreflang", "x-default");
  xDefault.setAttribute("href", absoluteUrl(path));
  xDefault.setAttribute(MANAGED_ATTR, "true");
  document.head.appendChild(xDefault);
}

const Seo = ({
  title,
  description,
  path,
  image,
  type = "website",
  noindex = false,
  jsonLd,
  hreflang = true,
  keywords,
}: SeoProps) => {
  const { i18n } = useTranslation();
  const lang = i18n.language?.slice(0, 2) || "de";
  const canonical = absoluteUrl(path);
  const ogImage = image || DEFAULT_OG_IMAGE;
  const fullTitle = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;

  useEffect(() => {
    document.title = fullTitle;
    document.documentElement.setAttribute("lang", lang);

    setMeta('meta[name="description"]', "name", "description", description);
    if (keywords) setMeta('meta[name="keywords"]', "name", "keywords", keywords);
    setMeta(
      'meta[name="robots"]',
      "name",
      "robots",
      noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
    );

    // Canonical
    setLink("canonical", canonical);

    // Open Graph
    setMeta('meta[property="og:title"]', "property", "og:title", fullTitle);
    setMeta('meta[property="og:description"]', "property", "og:description", description);
    setMeta('meta[property="og:type"]', "property", "og:type", type);
    setMeta('meta[property="og:url"]', "property", "og:url", canonical);
    setMeta('meta[property="og:image"]', "property", "og:image", ogImage);
    setMeta('meta[property="og:image:width"]', "property", "og:image:width", "1200");
    setMeta('meta[property="og:image:height"]', "property", "og:image:height", "630");
    setMeta('meta[property="og:image:alt"]', "property", "og:image:alt", title);
    setMeta('meta[property="og:site_name"]', "property", "og:site_name", SITE_NAME);
    setMeta('meta[property="og:locale"]', "property", "og:locale", ogLocale(lang));

    // Twitter
    setMeta('meta[name="twitter:card"]', "name", "twitter:card", "summary_large_image");
    setMeta('meta[name="twitter:title"]', "name", "twitter:title", fullTitle);
    setMeta('meta[name="twitter:description"]', "name", "twitter:description", description);
    setMeta('meta[name="twitter:image"]', "name", "twitter:image", ogImage);
    setMeta('meta[name="twitter:image:alt"]', "name", "twitter:image:alt", title);
    setMeta('meta[name="twitter:site"]', "name", "twitter:site", TWITTER_HANDLE);

    // hreflang
    if (hreflang) setHreflang(path);

    // JSON-LD
    setJsonLd(jsonLd);
  }, [title, fullTitle, description, canonical, ogImage, type, noindex, lang, path, hreflang, jsonLd, keywords]);

  return null;
};

export default Seo;

export { SITE_URL };
