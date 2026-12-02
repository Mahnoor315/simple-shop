"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { useUser } from "@/lib/AuthProvider";

const emptyForm = { name: "", description: "", price: "", stock: "", image_url: "" };
const STATUSES = ["pending", "shipped", "delivered", "cancelled"];

// ADMIN PAGE - only users whose profile role is "admin" can use it.
// CREATE: add a product.   READ: list products and orders.
// UPDATE: edit a product / change order status.   DELETE: delete a product.
// (The database also enforces this with Row Level Security.)
export default function AdminPage() {
  const { user, loading, isAdmin } = useUser();
  const router = useRouter();

  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [loading, user, router]);

  useEffect(() => {
    if (isAdmin) {
      loadProducts();
      loadOrders();
    }
  }, [isAdmin]);

  async function loadProducts() {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("id", { ascending: true });
    if (error) setMessage({ type: "err", text: error.message });
    else setProducts(data);
  }

  async function loadOrders() {
    const { data, error } = await supabase
      .from("orders")
      .select("id, total, status, shipping_address, created_at, profiles(full_name)")
      .order("created_at", { ascending: false });
    if (error) setMessage({ type: "err", text: error.message });
    else setOrders(data);
  }

  function updateField(field, value) {
    setForm({ ...form, [field]: value });
  }

  async function saveProduct(e) {
    e.preventDefault();
    setMessage(null);

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      stock: parseInt(form.stock, 10),
      image_url: form.image_url.trim() || null,
    };

    if (!payload.name || Number.isNaN(payload.price) || Number.isNaN(payload.stock)) {
      setMessage({ type: "err", text: "Please enter a name, a price and a stock number." });
      return;
    }

    const { error } = editingId
      ? await supabase.from("products").update(payload).eq("id", editingId) // UPDATE
      : await supabase.from("products").insert(payload); // CREATE

    if (error) {
      setMessage({ type: "err", text: error.message });
    } else {
      setMessage({ type: "ok", text: editingId ? "Product updated." : "Product added." });
      setForm(emptyForm);
      setEditingId(null);
      loadProducts();
    }
  }

  function startEdit(p) {
    setEditingId(p.id);
    setForm({
      name: p.name,
      description: p.description || "",
      price: String(p.price),
      stock: String(p.stock),
      image_url: p.image_url || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function deleteProduct(p) {
    if (!window.confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    const { error } = await supabase.from("products").delete().eq("id", p.id); // DELETE
    if (error) setMessage({ type: "err", text: error.message });
    else {
      setMessage({ type: "ok", text: "Product deleted." });
      loadProducts();
    }
  }

  async function changeStatus(orderId, status) {
    const { error } = await supabase.from("orders").update({ status }).eq("id", orderId); // UPDATE
    if (error) setMessage({ type: "err", text: error.message });
    else loadOrders();
  }

  if (loading) return <p className="muted">Loading...</p>;
  if (!user) return null;

  if (!isAdmin) {
    return (
      <div className="panel">
        <h1>Admin only</h1>
        <p>You do not have permission to view this page.</p>
      </div>
    );
  }

  return (
    <div>
      <h1>Admin Dashboard</h1>
      {message && <div className={`msg ${message.type}`}>{message.text}</div>}

      <form className="panel" onSubmit={saveProduct}>
        <h2 style={{ marginTop: 0 }}>{editingId ? "Edit product" : "Add a new product"}</h2>

        <label htmlFor="p-name">Name</label>
        <input id="p-name" value={form.name} onChange={(e) => updateField("name", e.target.value)} />

        <label htmlFor="p-desc">Description</label>
        <textarea id="p-desc" rows={2} value={form.description} onChange={(e) => updateField("description", e.target.value)} />

        <div className="two-col">
          <div>
            <label htmlFor="p-price">Price (Rs.)</label>
            <input id="p-price" type="number" min="0" step="0.01" value={form.price} onChange={(e) => updateField("price", e.target.value)} />
          </div>
          <div>
            <label htmlFor="p-stock">Stock</label>
            <input id="p-stock" type="number" min="0" step="1" value={form.stock} onChange={(e) => updateField("stock", e.target.value)} />
          </div>
        </div>

        <label htmlFor="p-img">Image URL (optional)</label>
        <input id="p-img" value={form.image_url} onChange={(e) => updateField("image_url", e.target.value)} />

        <div className="row" style={{ marginTop: 16 }}>
          <button className="btn" type="submit">{editingId ? "Save changes" : "Add product"}</button>
          {editingId && (
            <button className="btn secondary" type="button" onClick={cancelEdit}>Cancel</button>
          )}
        </div>
      </form>

      <h2>Products ({products.length})</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>ID</th><th>Name</th><th>Price</th><th>Stock</th><th></th></tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td>{p.id}</td>
                <td>{p.name}</td>
                <td>Rs. {Number(p.price).toLocaleString()}</td>
                <td>{p.stock}</td>
                <td>
                  <div className="row">
                    <button className="btn secondary small" onClick={() => startEdit(p)}>Edit</button>
                    <button className="btn danger small" onClick={() => deleteProduct(p)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>All orders ({orders.length})</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Order</th><th>Customer</th><th>Total</th><th>Date</th><th>Status</th></tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td>#{o.id}</td>
                <td>{o.profiles?.full_name || "-"}</td>
                <td>Rs. {Number(o.total).toLocaleString()}</td>
                <td>{new Date(o.created_at).toLocaleDateString()}</td>
                <td>
                  <select value={o.status} onChange={(e) => changeStatus(o.id, e.target.value)}>
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
