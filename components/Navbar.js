"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useUser } from "@/lib/AuthProvider";

export default function Navbar() {
  const { user, profile, loading, isAdmin } = useUser();
  const router = useRouter();
  const [cartCount, setCartCount] = useState(0);

  const userId = user?.id;

  // Count how many items are in the cart (shown as a small badge).
  const loadCartCount = useCallback(async () => {
    if (!userId) {
      setCartCount(0);
      return;
    }
    const { data } = await supabase
      .from("cart_items")
      .select("quantity")
      .eq("user_id", userId);
    setCartCount((data || []).reduce((sum, row) => sum + row.quantity, 0));
  }, [userId]);

  useEffect(() => {
    loadCartCount();
    // Other pages announce "cart-updated" so the badge refreshes.
    window.addEventListener("cart-updated", loadCartCount);
    return () => window.removeEventListener("cart-updated", loadCartCount);
  }, [loadCartCount]);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/");
  }

  return (
    <header className="nav">
      <div className="nav-inner">
        <Link href="/" className="logo">
          Simple Shop
        </Link>
        <span className="spacer" />

        <Link href="/" className="link">Products</Link>

        {user && (
          <Link href="/cart" className="link">
            Cart
            {cartCount > 0 && <span className="badge">{cartCount}</span>}
          </Link>
        )}
        {user && <Link href="/orders" className="link">My Orders</Link>}
        {isAdmin && <Link href="/admin" className="link">Admin</Link>}

        {!loading && !user && (
          <>
            <Link href="/login" className="link">Log in</Link>
            <Link href="/signup" className="btn small">Sign up</Link>
          </>
        )}

        {user && (
          <>
            <span className="muted">Hi, {profile?.full_name || user.email}</span>
            <button className="btn secondary small" onClick={handleLogout}>
              Log out
            </button>
          </>
        )}
      </div>
    </header>
  );
}
