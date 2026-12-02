"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { useUser } from "@/lib/AuthProvider";

// HOME PAGE = product list.
// READ: loads all products from the database.
// CREATE / UPDATE: "Add to cart" inserts a cart row or increases its quantity.
export default function HomePage() {
  const { user } = useUser();
  const router = useRouter();

  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [fetching, setFetching] = useState(true);
  const [message, setMessage] = useState(null); // { type: "ok" | "err", text }

  useEffect(() => {
    async function loadProducts() {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) setMessage({ type: "err", text: error.message });
      else setProducts(data);
      setFetching(false);
    }
    loadProducts();
  }, []);

  async function addToCart(product) {
    // Only logged-in users have a cart.
    if (!user) {
      router.push("/login");
      return;
    }
    setMessage(null);

    // Is this product already in the cart?
    const { data: existing } = await supabase
      .from("cart_items")
      .select("id, quantity")
      .eq("user_id", user.id)
      .eq("product_id", product.id)
      .maybeSingle();

    const newQty = (existing?.quantity || 0) + 1;

    if (newQty > product.stock) {
      setMessage({
        type: "err",
        text: `Sorry, only ${product.stock} of "${product.name}" in stock.`,
      });
      return;
    }

    const { error } = existing
      ? await supabase.from("cart_items").update({ quantity: newQty }).eq("id", existing.id)
      : await supabase
          .from("cart_items")
          .insert({ user_id: user.id, product_id: product.id, quantity: 1 });

    if (error) {
      setMessage({ type: "err", text: error.message });
    } else {
      setMessage({ type: "ok", text: `"${product.name}" added to your cart.` });
      window.dispatchEvent(new Event("cart-updated")); // refresh navbar badge
    }
  }

  const visible = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <h1>Our Products</h1>

      <input
        type="search"
        placeholder="Search products..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ maxWidth: 360, marginBottom: 16 }}
      />

      {message && <div className={`msg ${message.type}`}>{message.text}</div>}

      {fetching && <p className="muted">Loading products...</p>}
      {!fetching && visible.length === 0 && <p className="muted">No products found.</p>}

      <div className="grid">
        {visible.map((p) => (
          <div className="card" key={p.id}>
            <img src={p.image_url || "https://placehold.co/400x300?text=No+Image"} alt={p.name} />
            <div className="body">
              <h3>{p.name}</h3>
              <span className="muted">{p.description}</span>
              <span className="price">Rs. {Number(p.price).toLocaleString()}</span>
              <span className="muted">
                {p.stock > 0 ? `${p.stock} in stock` : "Out of stock"}
              </span>
              <div className="actions">
                <button
                  className="btn"
                  disabled={p.stock === 0}
                  onClick={() => addToCart(p)}
                >
                  Add to cart
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
