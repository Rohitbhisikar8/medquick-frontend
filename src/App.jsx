import { useEffect, useState } from "react";
import { Search, ShoppingCart, Upload, CheckCircle2, Truck, Store, MapPin, ShieldAlert } from "lucide-react";
import { pharmacies } from "./data/mockData";
const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  "https://medquick-backend-production.up.railway.app/api";


const ORDER_STEPS = [
  { key: "PLACED", label: "Order Placed" },
  { key: "ACCEPTED", label: "Pharmacy Accepted" },
  { key: "PACKED", label: "Packed" },
  { key: "OUT_FOR_DELIVERY", label: "Out for Delivery" },
  { key: "DELIVERED", label: "Delivered" },
];

export default function App() {
  const [mode, setMode] = useState("customer");
  const [pincode, setPincode] = useState("440010 - Dharampeth");
  const [query, setQuery] = useState("");
  const [medicines, setMedicines] = useState([]);
  const [loadingMeds, setLoadingMeds] = useState(false);
  const [cart, setCart] = useState([]);
  const [prescriptionFile, setPrescriptionFile] = useState(null);
  const [address, setAddress] = useState("Plot 14, Shankar Nagar, Nagpur");
  const [activeOrder, setActiveOrder] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [placingOrder, setPlacingOrder] = useState(false);

  const fetchMedicines = async (searchText = "") => {
    setLoadingMeds(true);
    setErrorMsg("");
    try {
      const url = searchText.trim()
        ? `${API_BASE}/medicines?q=${encodeURIComponent(searchText.trim())}`
        : `${API_BASE}/medicines`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to load medicines from backend");
      const data = await res.json();
      setMedicines(data);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoadingMeds(false);
    }
  };

  const fetchLatestOrder = async () => {
    try {
      const res = await fetch(`${API_BASE}/orders`);
      if (!res.ok) return;
      const orders = await res.json();
      if (Array.isArray(orders) && orders.length > 0) {
        setActiveOrder(orders[0]);
      }
    } catch {
      // Ignore initial order fetch error if empty
    }
  };

  useEffect(() => {
    fetchMedicines();
    fetchLatestOrder();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchMedicines(query);
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  const needsPrescription = cart.some((item) => item.prescriptionRequired);
  const totalAmount = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  const addToCart = (med) => {
    setErrorMsg("");
    setCart((prev) => {
      const exists = prev.find((i) => i.id === med.id);
      if (exists) return prev.map((i) => (i.id === med.id ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { ...med, qty: 1 }];
    });
  };

  const updateQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const placeOrder = async () => {
    if (cart.length === 0 || placingOrder) return;
    if (needsPrescription && !prescriptionFile) {
      alert("Is order mein Rx medicine hai — pehle prescription upload karo.");
      return;
    }

    setPlacingOrder(true);
    setErrorMsg("");
    try {
      const payload = {
        customerAddress: address,
        prescriptionFileName: prescriptionFile ? prescriptionFile.name : null,
        items: cart.map((item) => ({
          medicineId: item.id,
          quantity: item.qty,
        })),
      };

      const res = await fetch(`${API_BASE}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Order placement failed");
      }

      setActiveOrder(data);
      setCart([]);
      setPrescriptionFile(null);
      await fetchMedicines(query);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setPlacingOrder(false);
    }
  };

  const advanceOrderStatus = async () => {
    if (!activeOrder?.id) return;
    setErrorMsg("");
    try {
      const res = await fetch(`${API_BASE}/orders/${activeOrder.id}/advance`, {
        method: "PATCH",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Could not advance order status");
      }
      setActiveOrder(data);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const currentStepIndex = activeOrder
    ? Math.max(0, ORDER_STEPS.findIndex((s) => s.key === activeOrder.status))
    : 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-600 text-white font-bold px-3 py-1.5 rounded-lg text-lg">
            MedQuick
          </div>
          <div className="flex items-center gap-1.5 text-sm text-slate-600 bg-slate-100 px-3 py-1.5 rounded-full">
            <MapPin className="w-4 h-4 text-emerald-600" />
            <input
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              className="bg-transparent font-medium focus:outline-none w-44"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-lg">
          <button
            onClick={() => setMode("customer")}
            className={`px-3 py-1.5 rounded-md text-sm font-medium ${
              mode === "customer" ? "bg-white shadow text-emerald-700" : "text-slate-600"
            }`}
          >
            Customer App View
          </button>
          <button
            onClick={() => setMode("pharmacy")}
            className={`px-3 py-1.5 rounded-md text-sm font-medium ${
              mode === "pharmacy" ? "bg-white shadow text-emerald-700" : "text-slate-600"
            }`}
          >
            Pharmacy Partner View
          </button>
        </div>
      </header>

      {errorMsg && (
        <div className="max-w-6xl mx-auto px-6 pt-4">
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-2.5 rounded-lg">
            {errorMsg}
          </div>
        </div>
      )}

      {mode === "customer" ? (
        <main className="max-w-6xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="relative">
              <Search className="w-5 h-5 text-slate-400 absolute left-4 top-3.5" />
              <input
                type="text"
                placeholder="Search medicine name or salt (e.g., Dolo, Paracetamol, Augmentin)..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-300 bg-white shadow-sm focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-3">
                Nearby Verified Pharmacies
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {pharmacies.map((p) => (
                  <div key={p.id} className="bg-white p-3.5 rounded-xl border border-slate-200">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm">{p.name}</span>
                      <span className="text-xs bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded font-medium">
                        {p.eta}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{p.area}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-lg font-bold mb-3">Available Medicines</h2>
              {loadingMeds ? (
                <p className="text-sm text-slate-500">Loading medicines from API...</p>
              ) : medicines.length === 0 ? (
                <p className="text-sm text-slate-500 bg-white p-5 rounded-xl border border-slate-200">
                  Database mein koi medicine nahi mili. `POST /api/medicines` se medicines add karo.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {medicines.map((med) => (
                    <div
                      key={med.id}
                      className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-bold text-base">{med.name}</h3>
                          {med.prescriptionRequired && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold bg-amber-100 text-amber-800 px-2 py-0.5 rounded">
                              <ShieldAlert className="w-3.5 h-3.5" /> Rx Required
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-1">{med.salt}</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          By {med.brand} • {med.pharmacyName} ({med.eta})
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                        <div>
                          <span className="text-lg font-bold">₹{med.price}</span>
                          <span className="text-xs text-emerald-600 ml-2">In Stock ({med.stockQty})</span>
                        </div>
                        <button
                          onClick={() => addToCart(med)}
                          disabled={med.stockQty <= 0}
                          className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-sm font-medium px-3.5 py-1.5 rounded-lg"
                        >
                          {med.stockQty > 0 ? "+ Add" : "Out of Stock"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-lg flex items-center gap-2">
                  <ShoppingCart className="w-5 h-5 text-emerald-600" /> Your Cart
                </h2>
                <span className="text-xs text-slate-500">{cart.length} items</span>
              </div>

              {cart.length === 0 ? (
                <p className="text-sm text-slate-400 py-6 text-center">
                  Select medicines to test checkout flow
                </p>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div key={item.id} className="flex items-center justify-between text-sm border-b pb-2">
                      <div>
                        <p className="font-medium">{item.name}</p>
                        <p className="text-xs text-slate-500">₹{item.price} each</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQty(item.id, -1)}
                          className="w-6 h-6 rounded bg-slate-100 font-bold"
                        >
                          -
                        </button>
                        <span>{item.qty}</span>
                        <button
                          onClick={() => updateQty(item.id, 1)}
                          className="w-6 h-6 rounded bg-slate-100 font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}

                  {needsPrescription && (
                    <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg">
                      <p className="text-xs font-semibold text-amber-900 mb-1.5">
                        Doctor Prescription Required
                      </p>
                      <label className="flex items-center gap-2 text-xs bg-white border border-amber-300 px-3 py-2 rounded cursor-pointer">
                        <Upload className="w-4 h-4 text-amber-700" />
                        <span>{prescriptionFile ? prescriptionFile.name : "Upload JPG / PDF"}</span>
                        <input
                          type="file"
                          className="hidden"
                          onChange={(e) => setPrescriptionFile(e.target.files[0])}
                        />
                      </label>
                    </div>
                  )}

                  <div>
                    <label className="text-xs text-slate-500">Delivery Address</label>
                    <input
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full mt-1 text-sm border rounded-lg px-3 py-1.5"
                    />
                  </div>

                  <div className="flex justify-between font-bold text-base pt-2">
                    <span>Total Payable</span>
                    <span>₹{totalAmount}</span>
                  </div>

                  <button
                    onClick={placeOrder}
                    disabled={placingOrder}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white font-semibold py-2.5 rounded-lg"
                  >
                    {placingOrder ? "Placing Order..." : "Place Medicine Order"}
                  </button>
                </div>
              )}
            </div>

            {activeOrder && (
              <div className="bg-white p-5 rounded-xl border-2 border-emerald-600 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      LIVE TRACKING
                    </span>
                    <h3 className="font-bold text-base mt-1">{activeOrder.orderCode}</h3>
                  </div>
                  <Truck className="w-6 h-6 text-emerald-600" />
                </div>

                <div className="space-y-2">
                  {ORDER_STEPS.map((step, idx) => (
                    <div key={step.key} className="flex items-center gap-2.5 text-sm">
                      <CheckCircle2
                        className={`w-4 h-4 ${
                          idx <= currentStepIndex ? "text-emerald-600" : "text-slate-300"
                        }`}
                      />
                      <span
                        className={
                          idx <= currentStepIndex ? "font-semibold text-slate-900" : "text-slate-400"
                        }
                      >
                        {step.label}
                      </span>
                    </div>
                  ))}
                </div>

                <button
                  onClick={advanceOrderStatus}
                  disabled={activeOrder.status === "DELIVERED"}
                  className="w-full text-xs bg-slate-900 disabled:bg-slate-400 text-white py-2 rounded-lg font-medium"
                >
                  {activeOrder.status === "DELIVERED" ? "Order Delivered" : "Simulate Next Delivery Step →"}
                </button>
              </div>
            )}
          </div>
        </main>
      ) : (
        <main className="max-w-4xl mx-auto p-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-2">
              <Store className="w-6 h-6 text-emerald-600" />
              <h2 className="text-xl font-bold">Pharmacy Partner Dashboard (Live Incoming Orders)</h2>
            </div>

            {!activeOrder ? (
              <p className="text-sm text-slate-500">
                Abhi koi active order nahi hai. Customer App View se ek order place karke yahan dekho.
              </p>
            ) : (
              <div className="border rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-bold">
                    {activeOrder.orderCode} • ₹{activeOrder.totalAmount}
                  </p>
                  <p className="text-xs text-slate-500">
                    Prescription: {activeOrder.prescriptionFileName || "Not Required"} • Address: {activeOrder.customerAddress}
                  </p>
                  <p className="text-xs font-semibold text-emerald-700 mt-1">
                    Current Status: {activeOrder.status}
                  </p>
                </div>
                <button
                  onClick={advanceOrderStatus}
                  disabled={activeOrder.status === "DELIVERED"}
                  className="bg-emerald-600 disabled:bg-slate-400 text-white text-sm font-medium px-4 py-2 rounded-lg"
                >
                  {activeOrder.status === "DELIVERED" ? "Delivered" : "Move to Next Stage"}
                </button>
              </div>
            )}
          </div>
        </main>
      )}
    </div>
  );
}