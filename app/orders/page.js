"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { useUser } from "@/lib/AuthProvider";

// ORDER HISTORY PAGE (READ) - shows only the logged-in user's own orders.
export default function OrdersPage() {
  const { user, loading } = useUser();
  const router = useRouter();

  const [orders, setOrders] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");

  const userId = user?.id;

  useEffect(() => {
    if (loading) return;
    if (!userId) {
      router.push("/login");
      return;
    }

    async function loadOrders() {
      const { data, error } = await supabase
        .from("orders")
        .select(
          "id, total, status, shipping_address, created_at, order_items(id, product_name, quantity, price_at_purchase)"
        )
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) setError(error.message);
      else setOrders(data);
      setFetching(false);
    }
    loadOrders();
  }, [loading, userId, router]);

  return (
    <div>
      <h1>My Orders</h1>
      {error && <div className="msg err">{error}</div>}
      {fetching && <p className="muted">Loading your orders...</p>}

      {!fetching && orders.length === 0 && (
        <p>
          You have no orders yet. <Link href="/"><b>Start shopping</b></Link>
        </p>
      )}

      {orders.map((order) => (
        <div className="order-card" key={order.id}>
          <div className="row" style={{ justifyContent: "space-between" }}>
            <b>Order #{order.id}</b>
            <span className="tag">{order.status}</span>
          </div>
          <div className="muted">
            {new Date(order.created_at).toLocaleString()} &middot; Ship to: {order.shipping_address}
          </div>
          <ul>
            {order.order_items.map((item) => (
              <li key={item.id}>
                {item.product_name} &times; {item.quantity} &mdash; Rs.{" "}
                {(item.quantity * Number(item.price_at_purchase)).toLocaleString()}
              </li>
            ))}
          </ul>
          <p>
            <b>Total: Rs. {Number(order.total).toLocaleString()}</b>
          </p>
        </div>
      ))}
    </div>
  );
}
