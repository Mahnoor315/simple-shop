"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { useUser } from "@/lib/AuthProvider";

// CART + CHECKOUT PAGE
// READ:   show the cart items.
// UPDATE: change quantity.
// DELETE: remove an item.
// CREATE: "Place order" saves the order in the database (place_order function).
export default function CartPage() {
  const { user, loading } = useUser();
  const router = useRouter();

  const [items, setItems] = useState([]);
  const [address, setAddress] = useState("");
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [placedOrderId, setPlacedOrderId] = useState(null);

  const userId = user?.id;

  const loadCart = useCallback(async () => {
    if (!userId) return;
    const { data, error } = await supabase
      .from("cart_items")
      .select("id, quantity, products(id, name, price, stock, image_url)")
      .eq("user_id", userId)
      .order("id");

    if (error) setMessage({ type: "err", text: error.message });
    else setItems(data);
    setFetching(false);
  }, [userId]);

  // Send visitors who are not logged in to the login page.
  useEffect(() => {
    if (loading) return;
    if (!userId) {
      router.push("/login");
      return;
    }
    loadCart();
  }, [loading, userId, loadCart, router]);

  function notifyCartChanged() {
    window.dispatchEvent(new Event("cart-updated"));
  }

  async function changeQty(item, delta) {
    const newQty = item.quantity + delta;
    if (newQty < 1) return;
    if (newQty > item.products.stock) {
      setMessage({ type: "err", text: `Only ${item.products.stock} in stock.` });
      return;
    }
    setMessage(null);
    const { error } = await supabase
      .from("cart_items")
      .update({ quantity: newQty })
      .eq("id", item.id);

    if (error) {
      setMessage({ type: "err", text: error.message });
    } else {
      await loadCart();
      notifyCartChanged();
    }
  }

  async function removeItem(item) {
    setMessage(null);
    const { error } = await supabase.from("cart_items").delete().eq("id", item.id);
    if (error) {
      setMessage({ type: "err", text: error.message });
    } else {
      await loadCart();
      notifyCartChanged();
    }
  }

  async function placeOrder(e) {
    e.preventDefault();
    if (address.trim().length < 5) {
      setMessage({ type: "err", text: "Please enter your full shipping address." });
      return;
    }
    setBusy(true);
    setMessage(null);

    // One database function does everything: create order, copy items,
    // reduce stock, empty cart. If anything fails, nothing is saved.
    const { data, error } = await supabase.rpc("place_order", {
      p_address: address.trim(),
    });

    setBusy(false);

    if (error) {
      setMessage({ type: "err", text: error.message });
    } else {
      setPlacedOrderId(data);
      setItems([]);
      notifyCartChanged();
    }
  }

  const total = items.reduce(
    (sum, item) => sum + item.quantity * Number(item.products.price),
    0
  );

  // Success screen after checkout.
  if (placedOrderId) {
    return (
      <div className="panel">
        <h1>Order placed!</h1>
        <div className="msg ok">
          Thank you. Your order number is <b>#{placedOrderId}</b>.
        </div>
        <Link href="/orders" className="btn">View my orders</Link>{" "}
        <Link href="/" className="btn secondary">Continue shopping</Link>
      </div>
    );
  }

  return (
    <div>
      <h1>Your Cart</h1>
      {message && <div className={`msg ${message.type}`}>{message.text}</div>}

      {fetching && <p className="muted">Loading your cart...</p>}

      {!fetching && items.length === 0 && (
        <p>
          Your cart is empty. <Link href="/"><b>Browse products</b></Link>
        </p>
      )}

      {items.length > 0 && (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Price</th>
                  <th>Quantity</th>
                  <th>Subtotal</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="row">
                        <img
                          className="cart-img"
                          src={item.products.image_url || "https://placehold.co/100x100?text=No+Image"}
                          alt={item.products.name}
                        />
                        <b>{item.products.name}</b>
                      </div>
                    </td>
                    <td>Rs. {Number(item.products.price).toLocaleString()}</td>
                    <td>
                      <span className="qty">
                        <button className="btn secondary small" onClick={() => changeQty(item, -1)}>-</button>
                        {item.quantity}
                        <button className="btn secondary small" onClick={() => changeQty(item, 1)}>+</button>
                      </span>
                    </td>
                    <td>Rs. {(item.quantity * Number(item.products.price)).toLocaleString()}</td>
                    <td>
                      <button className="btn danger small" onClick={() => removeItem(item)}>Remove</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2>Total: Rs. {total.toLocaleString()}</h2>

          <form className="panel" onSubmit={placeOrder} style={{ maxWidth: 520 }}>
            <label htmlFor="address" style={{ marginTop: 0 }}>Shipping address</label>
            <textarea
              id="address"
              rows={3}
              required
              placeholder="House no, street, city"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
            <button className="btn" type="submit" disabled={busy} style={{ marginTop: 14 }}>
              {busy ? "Placing order..." : "Place order"}
            </button>
          </form>
        </>
      )}
    </div>
  );
}
