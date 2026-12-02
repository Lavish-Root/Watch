import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiRequest } from "../services/api";
import { getPrimaryImage } from "../services/format";
import { useAuth } from "./AuthContext";
import { useSettings } from "./SettingsContext";
import { useToast } from "./ToastContext";

const CART_KEY = "ms-watches.bag.v1";
const WISHLIST_KEY = "ms-watches.wishlist.v1";
const RECENT_KEY = "ms-watches.recent.v1";

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user, updateUserWishlist } = useAuth();
  const { settings } = useSettings();
  const { showToast } = useToast();

  const [items, setItems] = useState(() => readStorage(CART_KEY, []));
  const [wishlistIds, setWishlistIds] = useState(() => readStorage(WISHLIST_KEY, []));
  const [recentProducts, setRecentProducts] = useState(() => readStorage(RECENT_KEY, []));
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      // Ignore private browsing quota errors
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlistIds));
    } catch {
      // Ignore
    }
  }, [wishlistIds]);

  useEffect(() => {
    if (user?.wishlist?.length) {
      setWishlistIds((prev) => [...new Set([...prev, ...user.wishlist])]);
    }
  }, [user]);

  const addToCart = useCallback(
    (product, quantity = 1, variantName = "", openDrawer = true) => {
      if (!product?._id) return;
      if (product.stock <= 0) {
        showToast(`${product.name} is currently out of stock.`);
        return;
      }

      const chosenVariant = variantName || product.variants?.[0]?.name || "";
      const variantObj = product.variants?.find((v) => v.name === chosenVariant);
      const unitPrice = Math.max(1, product.sellingPrice + (variantObj?.priceDelta || 0));
      const originalPrice = Math.max(unitPrice, product.originalPrice || unitPrice);
      const maxStock = variantObj ? Math.min(product.stock, variantObj.stock) : product.stock;

      setItems((prev) => {
        const key = `${product._id}::${chosenVariant}`;
        const idx = prev.findIndex((i) => i.key === key);
        if (idx >= 0) {
          const next = [...prev];
          const nextQty = Math.min(maxStock || 20, next[idx].quantity + quantity);
          next[idx] = { ...next[idx], quantity: nextQty, unitPrice, originalPrice };
          return next;
        }
        return [
          ...prev,
          {
            key,
            productId: product._id,
            slug: product.slug,
            name: product.name,
            tagline: product.tagline,
            image: getPrimaryImage(product),
            variantName: chosenVariant,
            unitPrice,
            originalPrice,
            quantity: Math.min(maxStock || 20, quantity),
            stock: maxStock,
          },
        ];
      });

      if (openDrawer) setDrawerOpen(true);
      else showToast(`Added ${product.name} to your bag.`);
    },
    [showToast]
  );

  const updateQuantity = useCallback((key, delta) => {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.key !== key) return item;
          const nextQty = item.quantity + delta;
          if (nextQty <= 0) return null;
          return { ...item, quantity: Math.min(item.stock || 20, nextQty) };
        })
        .filter(Boolean)
    );
  }, []);

  const removeFromCart = useCallback((key) => {
    setItems((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const toggleWishlist = useCallback(
    async (productId, productName = "Watch") => {
      const id = String(productId);
      const exists = wishlistIds.includes(id);
      const next = exists ? wishlistIds.filter((x) => x !== id) : [...wishlistIds, id];
      setWishlistIds(next);

      if (user) {
        try {
          const res = await apiRequest(`/api/auth/wishlist/${id}`, { method: "POST" });
          updateUserWishlist(res.wishlist);
        } catch {
          // Local wishlist still preserved
        }
      }
      showToast(exists ? `Removed ${productName} from wishlist.` : `Saved ${productName} to wishlist.`);
    },
    [wishlistIds, user, updateUserWishlist, showToast]
  );

  const recordRecentlyViewed = useCallback((product) => {
    if (!product?._id) return;
    const summary = {
      _id: product._id,
      slug: product.slug,
      name: product.name,
      tagline: product.tagline,
      sellingPrice: product.sellingPrice,
      originalPrice: product.originalPrice,
      discountPercent: product.discountPercent,
      stock: product.stock,
      images: product.images,
      gender: product.gender,
    };
    setRecentProducts((prev) => {
      const next = [summary, ...prev.filter((p) => p._id !== product._id)].slice(0, 6);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const totals = useMemo(() => {
    const count = items.reduce((n, i) => n + i.quantity, 0);
    const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    const originalTotal = items.reduce((sum, i) => sum + Math.max(i.unitPrice, i.originalPrice) * i.quantity, 0);
    const savings = Math.max(0, originalTotal - subtotal);
    const threshold = settings.freeShippingThreshold ?? 5000;
    const shippingFee = subtotal === 0 || subtotal >= threshold ? 0 : settings.shippingFee ?? 250;
    return { count, subtotal, savings, shippingFee, total: subtotal + shippingFee };
  }, [items, settings]);

  return (
    <CartContext.Provider
      value={{
        items,
        totals,
        drawerOpen,
        setDrawerOpen,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        wishlistIds,
        toggleWishlist,
        recentProducts,
        recordRecentlyViewed,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
