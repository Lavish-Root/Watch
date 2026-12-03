import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getFallbackCategories } from "../data/catalogFallback";
import { apiRequest } from "../services/api";

const DEFAULT_SETTINGS = {
  brandName: "Minutes2Style",
  announcement: "Minutes2Style · Insured signature box delivery across India · 30-day unworn return guarantee",
  storeName: "Minutes2Style Flagship Boutique",
  storeAddress: "Boutique address configurable in Admin CMS",
  storeHours: "Monday – Sunday · 11:00 AM – 8:30 PM IST",
  supportPhone: "",
  whatsappNumber: "",
  supportEmail: "concierge@mswatches.in",
  freeShippingThreshold: 5000,
  shippingFee: 250,
  dollyVisit: {
    enabled: true,
    badge: "Seen at Minutes2Style",
    title: "A Store Worth Visiting",
    subtitle: "Notable guests & YouTube personality Dolly Chai Wala at the Minutes2Style boutique",
    story:
      "Collectors, stylists, and notable guests — including YouTube personality Dolly Chai Wala — have visited the Minutes2Style boutique to explore our curated men's and women's timepieces up close.",
    imageUrl: "/assets/img/dolly_visit.webp",
    imageAlt: "Dolly Chai Wala visiting the Minutes2Style boutique with a signature watch presentation box",
    youtubeUrl: "",
    visitDate: "Boutique Visit Feature",
  },
  seo: {
    defaultTitle: "Minutes2Style · Luxury Watches for Men & Women",
    defaultDescription:
      "Discover Minutes2Style — luxury watches for men and women featuring open-worked mechanical calibres, fired enamel dials, and insured delivery.",
    ogImage: "/assets/poster.webp",
  },
};

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState([]);
  const [paymentConfig, setPaymentConfig] = useState({ razorpayEnabled: false, codEnabled: true, currency: "INR" });

  const refreshSettings = useCallback(async () => {
    const [settingsRes, categoriesRes, payRes] = await Promise.allSettled([
      apiRequest("/api/settings"),
      apiRequest("/api/categories"),
      apiRequest("/api/payments/config"),
    ]);
    if (settingsRes.status === "fulfilled" && settingsRes.value?.settings) {
      const live = settingsRes.value.settings;
      setSettings((prev) => ({
        ...prev,
        ...live,
        dollyVisit: {
          ...prev.dollyVisit,
          ...live.dollyVisit,
          imageUrl: live.dollyVisit?.imageUrl || prev.dollyVisit?.imageUrl || "",
        },
      }));
    }
    if (categoriesRes.status === "fulfilled" && categoriesRes.value?.categories) {
      setCategories(categoriesRes.value.categories);
    } else {
      setCategories((prev) => (prev.length ? prev : getFallbackCategories()));
    }
    if (payRes.status === "fulfilled" && payRes.value) {
      setPaymentConfig(payRes.value);
    }
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  return (
    <SettingsContext.Provider value={{ settings, categories, paymentConfig, refreshSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used within SettingsProvider");
  return ctx;
}
