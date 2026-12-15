import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Store,
  History,
  BookOpen,
  ChartColumn,
  Settings,
  Search,
  Heart,
  LayoutGrid,
  Coffee,
  CupSoda,
  Croissant,
  Utensils,
  Plus,
  Minus,
  ShoppingBag,
  ReceiptText,
  Trash2,
  ChevronDown,
  UserRound,
  TicketPercent,
  Wallet,
  Printer,
  Download,
  X,
  Pencil,
  Check,
  ClipboardList,
  ArrowRight,
} from "lucide-react";
import "@fontsource-variable/nunito-sans";
import "./style.css";
import { PhotoPicker, photoSrc } from "./photos";
import { localRegister } from "./local-store";
const laptop = !!window.laptopImages;
import { Cup } from "./mascot";
const categories = [
  "Semua",
  "Kopi",
  "Non Kopi",
  "Makanan",
  "Pastry",
  "Favorit",
];
const icons = [LayoutGrid, Coffee, CupSoda, Utensils, Croissant, Heart];
const pages = ["Kasir", "Riwayat", "Menu", "Laporan", "Pengaturan"];
const themes = ["Sakura", "Matcha", "Lavender", "Blueberry", "Karamel"];
const native = window.Kopi;
const seed = {
  theme: 0,
  cafe: "KopiKita",
  tax: 0,
  orders: [],
  cart: [],
  type: "Makan di sini",
  discount: 0,
  note: "",
  menu: [
    [1, "Es Kopi Susu", 22, 1],
    [3, "Matcha Latte", 26, 2],
    [4, "Butter Croissant", 18, 4],
    [2, "Cappuccino", 24, 1],
    [6, "Strawberry Cake", 28, 4],
    [5, "Caramel Macchiato", 28, 1],
    [8, "Lemon Tea", 16, 2],
    [9, "Sandwich", 30, 3],
    [15, "Choco Frappe", 27, 2],
    [11, "Americano", 18, 1],
    [13, "Donat Cokelat", 12, 4],
    [14, "Cheese Burger", 38, 3],
    [10, "Chocolate Cake", 26, 4],
    [18, "Café Latte", 24, 1],
  ].map(([id, name, p, cat]) => ({
    id,
    name,
    price: p * 1000,
    cat,
    stock: 30,
    img: "/menu/" + id + ".webp",
    fav: [1, 6].includes(id),
  })),
};
const money = (n) => "Rp" + n.toLocaleString("id-ID");
const day = (d) => new Date(d).toLocaleDateString("sv-SE");
const number = (n) => "#" + String(n).padStart(4, "0");
const post = (path, data = {}) =>
  fetch("/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
function Google({ clientId }) {
  useEffect(() => {
    if (!clientId) return;
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.onload = () => {
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async ({ credential }) => {
          if ((await post("login", { credential })).ok) location.reload();
          else alert("Login gagal. Silakan coba lagi.");
        },
      });
      if (document.querySelector("#google"))
        window.google.accounts.id.renderButton(
          document.querySelector("#google"),
          { locale: "id", size: "large" },
        );
    };
    document.head.append(script);
    return () => script.remove();
  }, []);
  return clientId ? (
    <div id="google" />
  ) : (
    <p>
      Login Google belum aktif. Pemilik kafe perlu mengatur GOOGLE_CLIENT_ID di
      server.
    </p>
  );
}
function App({ session }) {
  const [rotation, setRotation] = useState(
    () => native?.rotation?.() || "auto",
  );
  const [s, set] = useState(() => session.data || { ...seed, menu: [] });
  const [page, go] = useState(0),
    [cat, select] = useState(0),
    [q, search] = useState(""),
    [modal, open] = useState(""),
    [edit, setEdit] = useState({}),
    [method, pay] = useState("Tunai"),
    [cash, amount] = useState(""),
    [date, filter] = useState(""),
    [mobile, show] = useState(false),
    [busy, lock] = useState(false);
  useEffect(() => {
    window.goBack = () => {
      if (modal) open("");
      else if (mobile) show(false);
      else if (page) {
        go(0);
        select(0);
        search("");
      } else return false;
      return true;
    };
    return () => delete window.goBack;
  }, [modal, mobile, page]);
  async function save(patch, after) {
    if (busy) return;
    lock(true);
    const next = { ...s, ...patch };
    let newPhoto;
    try {
      if (native) {
        if (patch.menu) {
          for (const item of patch.menu) {
            if (item.img.startsWith("data:image/webp;base64,")) {
              newPhoto = native.storePhoto(item.img.split(",")[1]);
              if (!newPhoto) throw Error();
              item.img = newPhoto;
            }
          }
        }
        if (!native.save(JSON.stringify(next))) throw Error();
      } else if (session.name) {
        const r = await post("state", { version: session.version, data: next });
        if (!r.ok) throw Error();
        session.version++;
      } else await localRegister(next);
      newPhoto = null;
      if (native && patch.menu) {
        for (const old of s.menu)
          if (
            old.img.startsWith("/photos/") &&
            !next.menu.some((m) => m.img === old.img)
          )
            native.removePhoto(old.img);
      }
      set(next);
      after?.();
    } catch {
      if (newPhoto) native.removePhoto(newPhoto);
      alert(
        "Belum tersimpan. Periksa koneksi dan ruang penyimpanan, lalu muat ulang untuk memperbarui sesi dan data.",
      );
    } finally {
      lock(false);
    }
  }
  const { menu, cart, orders, discount, tax, type, note } = s;
  const items = cart.map((c) => ({ ...menu.find((m) => m.id === c.id), ...c }));
  const count = items.reduce((n, c) => n + c.qty, 0);
  const subtotal = items.reduce((n, c) => n + c.qty * c.price, 0),
    cut = Math.round((subtotal * discount) / 100),
    fee = Math.round(((subtotal - cut) * tax) / 100),
    total = subtotal - cut + fee;
  const change = (id, n) => {
    const current = cart.find((c) => c.id === id);
    const list = current
      ? cart
          .map((c) => (c.id === id ? { id, qty: c.qty + n } : c))
          .filter((c) => c.qty > 0)
      : [...cart, { id, qty: 1 }];
    save({ cart: list, ...(!list.length && { discount: 0, note: "" }) });
  };
  const visible = menu.filter(
    (m) =>
      (!cat || (cat === 5 ? m.fav : m.cat === cat)) &&
      m.name.toLowerCase().includes(q.toLowerCase().trim()),
  );
  const filtered = orders.filter((o) => !date || day(o.time) === date);
  const sold = Object.create(null);
  filtered.forEach((o) =>
    o.items.forEach((i) => (sold[i.name] = (sold[i.name] || 0) + i.qty)),
  );
  function checkout(e) {
    e.preventDefault();
    const received = method === "Tunai" ? Number(cash) : total;
    if (!count || received < total) return;
    const order = {
      cafe: s.cafe,
      no: number(orders.length + 1),
      time: Date.now(),
      items: items.map(({ id, name, price, qty }) => ({
        id,
        name,
        price,
        qty,
      })),
      subtotal,
      cut,
      fee,
      total,
      received,
      method,
      type,
      note,
    };
    save(
      {
        orders: [order, ...orders],
        cart: [],
        note: "",
        discount: 0,
        menu: menu.map((m) => ({
          ...m,
          stock: m.stock - (cart.find((c) => c.id === m.id)?.qty || 0),
        })),
      },
      () => {
        setEdit(order);
        open("Struk pembayaran");
        show(false);
      },
    );
  }
  function form(e) {
    e.preventDefault();
    const warning = e.currentTarget.querySelector(".photo-picker [role=alert]");
    if (warning) {
      warning.scrollIntoView({ block: "center" });
      return;
    }
    const a = Object.fromEntries(new FormData(e.target));
    const done = () => open("");
    if (modal === "Diskon") save({ discount: +a.discount }, done);
    if (modal === "Catatan pesanan") save({ note: a.note }, done);
    if (modal === "Profil kafe")
      save({ cafe: a.cafe.trim(), tax: +a.tax }, done);
    if (modal.endsWith("menu")) {
      const item = {
        ...edit,
        name: a.name.trim(),
        stock: +a.stock,
        price: +a.price,
        cat: +a.cat,
        img: a.img,
      };
      save(
        {
          menu: edit.id
            ? menu.map((m) => (m.id === edit.id ? item : m))
            : [{ ...item, id: Date.now() }, ...menu],
        },
        () => {
          select(0);
          search("");
          done();
        },
      );
    }
  }
  const close = () => open("");
  return (
    <div className="app" data-theme={s.theme}>
      <header>
        <div className="wrap">
          <strong className="brand">
            <Cup logo />
            {s.cafe}
          </strong>
          <nav>
            {[Store, History, BookOpen, ChartColumn, Settings].map(
              (Icon, i) => (
                <button
                  key={i}
                  className={page === i ? "active" : ""}
                  onClick={() => {
                    go(i);
                    show(false);
                    search("");
                    select(0);
                  }}
                >
                  <Icon />
                  {pages[i]}
                </button>
              ),
            )}
          </nav>
          <button className="account" onClick={() => open("Akun")}>
            <span className="avatar">
              <UserRound />
            </span>
            <span>{session.name || "Kasir Lokal"}</span>
            <ChevronDown size={16} />
          </button>
        </div>
      </header>
      <main className={"wrap " + (page === 0 ? "pos" : "")}>
        {page === 0 || page === 2 ? (
          <section>
            <div className="top catalog">
              <h1>{page ? "Kelola Menu" : "Daftar Menu"}</h1>
              <label className="search">
                <Search />
                <input
                  placeholder="Cari menu..."
                  value={q}
                  onChange={(e) => search(e.target.value)}
                />
                {q && (
                  <button onClick={() => search("")}>
                    <X />
                  </button>
                )}
              </label>
              {page === 2 && (
                <button
                  className="primary"
                  onClick={() => {
                    setEdit({});
                    open("Tambah menu");
                  }}
                >
                  <Plus />
                  Tambah menu
                </button>
              )}
            </div>
            <div className="cats" hidden={!menu.length}>
              {categories.map((name, i) => {
                const Icon = icons[i];
                return (
                  <button
                    key={i}
                    className={cat === i ? "chosen" : ""}
                    onClick={() => select(i)}
                  >
                    <Icon />
                    {name}
                  </button>
                );
              })}
            </div>
            <div className="grid">
              {visible.map((m) => {
                const out =
                  m.stock <= (cart.find((c) => c.id === m.id)?.qty || 0);
                return (
                  <article key={m.id}>
                    <button
                      className="product"
                      disabled={!page && out}
                      onClick={() =>
                        page ? (setEdit(m), open("Edit menu")) : change(m.id, 1)
                      }
                    >
                      <img src={photoSrc(m.img)} alt="" />
                      {page === 2 && (
                        <small className="stock">Stok {m.stock}</small>
                      )}
                      <b>{m.name}</b>
                      <div className="row">
                        <strong>
                          {!page && out ? "Habis" : money(m.price)}
                        </strong>

                        <span className="add">
                          {page ? <Pencil size={16} /> : <Plus />}
                        </span>
                      </div>
                    </button>
                    <button
                      aria-label={"Favorit " + m.name}
                      className={"fav " + (m.fav ? "liked" : "")}
                      onClick={() =>
                        save({
                          menu: menu.map((i) =>
                            i === m ? { ...m, fav: !m.fav } : i,
                          ),
                        })
                      }
                    >
                      <Heart size={17} fill={m.fav ? "currentColor" : "none"} />
                    </button>
                  </article>
                );
              })}
            </div>
            {!menu.length ? (
              <div className="panel setup">
                <div className="samples">
                  {[1, 4, 3].map((id) => (
                    <img
                      key={id}
                      alt=""
                      src={photoSrc("/menu/" + id + ".webp")}
                    />
                  ))}
                </div>
                <h2>Siapkan menu kafe Anda</h2>
                <p>
                  Tambahkan foto, harga, dan stok produk sendiri atau mulai
                  dengan koleksi menu yang tersedia.
                </p>
                <button
                  className="primary"
                  onClick={() => {
                    setEdit({});
                    open("Tambah menu");
                  }}
                >
                  <Plus />
                  Buat menu pertama
                </button>
                <button
                  onClick={() => {
                    if (
                      confirm(
                        "Gunakan 14 menu awal dengan stok 30 per produk? Sesuaikan harga dan stok lewat tab Menu sebelum berjualan.",
                      )
                    ) {
                      save({ menu: seed.menu }, () => {
                        select(0);
                        search("");
                        go(2);
                      });
                    }
                  }}
                >
                  Gunakan 14 menu awal
                </button>
              </div>
            ) : (
              !visible.length && <p>Menu tidak ditemukan.</p>
            )}
          </section>
        ) : page === 4 ? (
          <section>
            <h1>Pengaturan</h1>
            {native?.rotate && (
              <div className="panel">
                <h2>Rotasi layar</h2>
                <div
                  className="switch rotation"
                  role="group"
                  aria-label="Rotasi layar"
                >
                  {Object.entries({
                    auto: "Otomatis",
                    portrait: "Potret",
                    landscape: "Lanskap",
                  }).map(([key, label]) => (
                    <button
                      key={key}
                      className={key === rotation ? "selected" : ""}
                      aria-pressed={key === rotation}
                      onClick={() => {
                        setRotation(key);
                        native.rotate(key);
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <p>
                  {rotation === "auto"
                    ? "Layar mengikuti arah HP."
                    : rotation === "portrait"
                      ? "Layar tetap tegak."
                      : "Layar tetap mendatar."}
                </p>
              </div>
            )}
            <div className="panel">
              <h2>Tema aplikasi</h2>
              <div className="themes">
                {themes.map((t, i) => (
                  <button
                    key={t}
                    data-theme={i}
                    className={i === s.theme ? "chosen" : ""}
                    onClick={() => save({ theme: i })}
                  >
                    <Cup logo />
                    {t}
                    {i === s.theme && <Check />}
                  </button>
                ))}
              </div>
            </div>
            <div className="panel row">
              <div>
                <h2>{s.cafe}</h2>Pajak {tax}%
              </div>
              <button onClick={() => open("Profil kafe")}>
                <Pencil />
                Edit profil
              </button>
            </div>
            <button className="primary" onClick={() => open("Akun")}>
              {laptop
                ? "Penyimpanan laptop"
                : session.name || "Masuk dengan Google"}
            </button>
          </section>
        ) : (
          <section>
            <div className="top">
              <h1>{page === 1 ? "Riwayat Transaksi" : "Laporan Penjualan"}</h1>
              <input
                aria-label="Tanggal"
                type="date"
                value={date}
                onChange={(e) => filter(e.target.value)}
              />
              {date && (
                <button onClick={() => filter("")}>Semua tanggal</button>
              )}
              <a
                download="penjualan.csv"
                onClick={(e) => {
                  if (native) {
                    e.preventDefault();
                    native.exportCSV(
                      decodeURIComponent(e.currentTarget.href.split(",")[1]),
                    );
                  }
                }}
                href={
                  "data:text/csv;charset=utf-8," +
                  encodeURIComponent(
                    [
                      "No,Tanggal,Metode,Subtotal,Diskon,Pajak,Total",
                      ...filtered.map((o) =>
                        [
                          o.no,
                          day(o.time),
                          o.method,
                          o.subtotal,
                          o.cut,
                          o.fee,
                          o.total,
                        ].join(","),
                      ),
                    ].join("\n"),
                  )
                }
              >
                <Download />
                Unduh CSV
              </a>
            </div>
            <div className="panel">
              {!filtered.length ? (
                <p>Belum ada transaksi pada periode ini.</p>
              ) : page === 1 ? (
                filtered.map((o) => (
                  <button
                    className="line row"
                    key={o.no}
                    onClick={() => {
                      setEdit(o);
                      open("Struk pembayaran");
                    }}
                  >
                    {o.no} · {new Date(o.time).toLocaleString("id-ID")} ·{" "}
                    {o.method}
                    <b>{money(o.total)}</b>
                  </button>
                ))
              ) : (
                <>
                  <h2>
                    {money(filtered.reduce((n, o) => n + o.total, 0))} ·{" "}
                    {filtered.length} transaksi
                  </h2>
                  <h3>Menu terlaris</h3>
                  {Object.entries(sold)
                    .sort((a, b) => b[1] - a[1])
                    .map(([n, c]) => (
                      <div key={n} className="row line">
                        {n}
                        <b>{c} terjual</b>
                      </div>
                    ))}
                </>
              )}
            </div>
          </section>
        )}
        {!page && (
          <>
            <button
              className="primary mobile"
              hidden={!menu.length}
              onClick={() => show(true)}
            >
              <ShoppingBag />
              Pesanan ({count}) · {money(total)}
            </button>
            <aside className={mobile ? "shown" : ""}>
              <div className="row">
                <h2>
                  <ReceiptText />
                  Pesanan
                </h2>
                <span className="num">{number(orders.length + 1)}</span>
                {count > 0 && (
                  <button
                    aria-label="Kosongkan"
                    onClick={() =>
                      confirm("Kosongkan pesanan?") &&
                      save({ cart: [], discount: 0, note: "" })
                    }
                  >
                    <Trash2 />
                  </button>
                )}
                <button className="back" onClick={() => show(false)}>
                  <X />
                </button>
              </div>
              <div className="switch">
                {["Makan di sini", "Bawa pulang"].map((v, i) => (
                  <button
                    key={v}
                    className={v === type ? "selected" : ""}
                    onClick={() => save({ type: v })}
                  >
                    {i ? <ShoppingBag /> : <Utensils />}
                    {v}
                  </button>
                ))}
              </div>
              <div className="basket">
                {!count ? (
                  <div className="empty">
                    <Cup />
                    <b>Pesanan masih kosong</b>
                    <small>Pilih menu untuk mulai memesan</small>
                  </div>
                ) : (
                  <>
                    {items.map((i) => (
                      <div className="entry" key={i.id}>
                        <img src={photoSrc(i.img)} alt="" />
                        <div>
                          <b>{i.name}</b>
                          <div className="qty">
                            <button onClick={() => change(i.id, -1)}>
                              <Minus size={14} />
                            </button>
                            {i.qty}
                            <button
                              disabled={i.qty >= i.stock}
                              onClick={() => change(i.id, 1)}
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                        </div>
                        <b>{money(i.price * i.qty)}</b>
                      </div>
                    ))}
                    <button onClick={() => open("Catatan pesanan")}>
                      <ClipboardList />
                      {note || "Tambah catatan"}
                    </button>
                  </>
                )}
              </div>
              <div className="summary">
                <div className="row">
                  Subtotal <b>{money(subtotal)}</b>
                </div>
                <div className="row">
                  <button disabled={!count} onClick={() => open("Diskon")}>
                    <TicketPercent />
                    Diskon{discount ? " " + discount + "%" : ""}
                  </button>
                  <b>
                    {cut ? "-" : ""}
                    {money(cut)}
                  </b>
                </div>
                <div className="row">
                  Pajak ({tax}%)<b>{money(fee)}</b>
                </div>
                <div className="row total">
                  Total <strong>{money(total)}</strong>
                </div>
                <button
                  className="primary full"
                  disabled={!count}
                  onClick={() => {
                    amount("");
                    pay("Tunai");
                    open("Pembayaran");
                  }}
                >
                  <Wallet />
                  Bayar sekarang
                  <ArrowRight />
                </button>
              </div>
            </aside>
          </>
        )}
      </main>
      {modal && (
        <div
          className="overlay"
          onClick={(e) => e.target === e.currentTarget && close()}
        >
          <div className="dialog" role="dialog" aria-label={modal}>
            <div className="row">
              <h2>{modal}</h2>
              <button aria-label="Tutup" onClick={close}>
                <X />
              </button>
            </div>
            {modal === "Akun" ? (
              session.name ? (
                <>
                  <p>{session.name}</p>
                  <button
                    className="primary"
                    onClick={async () => {
                      if (native) return native.logout();
                      await post("logout");
                      location.reload();
                    }}
                  >
                    Keluar
                  </button>
                </>
              ) : laptop ? (
                <p>
                  Menu, foto, dan transaksi disimpan di peramban laptop ini.
                  Buka file yang sama dengan profil peramban yang sama. Ekspor
                  laporan sebelum menghapus data peramban.
                </p>
              ) : (
                <>
                  <p>
                    Data kasir lokal tersimpan di perangkat ini. Akun Google
                    memiliki data terpisah.
                  </p>
                  {native ? (
                    <>
                      <p>
                        Data akun juga disimpan di HP ini. Ekspor laporan
                        sebelum menghapus aplikasi.
                      </p>
                      <button
                        className="primary"
                        onClick={() => native.login()}
                      >
                        Masuk dengan Google
                      </button>
                    </>
                  ) : (
                    <Google clientId={session.clientId} />
                  )}
                </>
              )
            ) : modal === "Struk pembayaran" ? (
              <>
                <h3>
                  {edit.cafe} · {edit.no}
                </h3>
                <p>
                  {new Date(edit.time).toLocaleString("id-ID")} · {edit.type}
                </p>
                {edit.items.map((i) => (
                  <div key={i.id} className="row line">
                    {i.qty} × {i.name}
                    <b>{money(i.price * i.qty)}</b>
                  </div>
                ))}
                <p>{edit.note}</p>
                <div className="row">
                  Diskon <b>{money(edit.cut)}</b>
                </div>
                <div className="row">
                  Pajak <b>{money(edit.fee)}</b>
                </div>
                <h3 className="row">
                  Total <b>{money(edit.total)}</b>
                </h3>
                <div className="row">
                  {edit.method}
                  <b>{money(edit.received)}</b>
                </div>
                <div className="row">
                  Kembalian <b>{money(edit.received - edit.total)}</b>
                </div>
                <button
                  className="primary full"
                  onClick={() =>
                    native ? native.printReceipt() : window.print()
                  }
                >
                  <Printer />
                  Cetak struk
                </button>
              </>
            ) : modal === "Pembayaran" ? (
              <form onSubmit={checkout}>
                <h2>{money(total)}</h2>
                <div className="switch">
                  {["Tunai", "QRIS", "Debit"].map((m) => (
                    <button
                      type="button"
                      key={m}
                      className={method === m ? "selected" : ""}
                      onClick={() => pay(m)}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                {method === "Tunai" ? (
                  <>
                    <label>
                      Uang diterima
                      <input
                        type="number"
                        required
                        min={total}
                        value={cash}
                        onChange={(e) => amount(e.target.value)}
                      />
                    </label>
                    <button type="button" onClick={() => amount(total)}>
                      Uang pas
                    </button>
                    Kembalian {money(Math.max(0, cash - total))}
                  </>
                ) : (
                  <label>
                    <input type="checkbox" required /> Saya sudah memeriksa
                    pembayaran {method} dan dana sudah masuk.
                  </label>
                )}
                <button className="primary" disabled={busy}>
                  Selesaikan pembayaran
                </button>
              </form>
            ) : (
              <form onSubmit={form}>
                {modal === "Diskon" && (
                  <label>
                    Persentase diskon
                    <input
                      name="discount"
                      type="number"
                      min="0"
                      max="100"
                      required
                      defaultValue={discount}
                    />
                  </label>
                )}
                {modal === "Catatan pesanan" && (
                  <label>
                    Nama pelanggan, meja, atau permintaan
                    <input name="note" maxLength={120} defaultValue={note} />
                  </label>
                )}
                {modal === "Profil kafe" && (
                  <>
                    <label>
                      Nama kafe
                      <input
                        required
                        name="cafe"
                        pattern=".*\S.*"
                        maxLength={20}
                        defaultValue={s.cafe}
                      />
                    </label>
                    <label>
                      Pajak (%)
                      <input
                        required
                        type="number"
                        min="0"
                        max="100"
                        name="tax"
                        defaultValue={tax}
                      />
                    </label>
                  </>
                )}
                {modal.endsWith("menu") && (
                  <>
                    <PhotoPicker menu={seed.menu} initial={edit.img} />
                    <label>
                      Nama menu
                      <input
                        name="name"
                        required
                        pattern=".*\S.*"
                        maxLength={40}
                        defaultValue={edit.name}
                      />
                    </label>
                    <label>
                      Kategori
                      <select name="cat" defaultValue={edit.cat}>
                        {categories.slice(1, 5).map((x, i) => (
                          <option key={x} value={i + 1}>
                            {x}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="price-stock">
                      <label>
                        Harga (Rp)
                        <input
                          type="number"
                          min="1"
                          max="999999999"
                          required
                          name="price"
                          defaultValue={edit.price}
                        />
                      </label>
                      <label>
                        Stok
                        <input
                          type="number"
                          min={cart.find((c) => c.id === edit.id)?.qty || 0}
                          max="99999"
                          required
                          name="stock"
                          defaultValue={edit.stock ?? 10}
                        />
                      </label>
                    </div>
                    {edit.id && (
                      <button
                        type="button"
                        disabled={cart.some((i) => i.id === edit.id)}
                        onClick={() =>
                          confirm("Hapus menu ini?") &&
                          save(
                            { menu: menu.filter((m) => m.id !== edit.id) },
                            close,
                          )
                        }
                      >
                        <Trash2 />
                        Hapus menu
                      </button>
                    )}
                  </>
                )}
                <button className="primary" disabled={busy}>
                  Simpan
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
Promise.resolve()
  .then(async () => {
    if (native) return { name: native.user(), data: JSON.parse(native.load()) };
    const session = laptop ? {} : await (await fetch("/api/state")).json();
    if (!session.name)
      session.data =
        (await localRegister()) ??
        JSON.parse(localStorage.getItem("kasir-v1") || "null");
    return session;
  })
  .then((session) =>
    createRoot(document.querySelector("#root")).render(
      <App session={session} />,
    ),
  )
  .catch(
    () =>
      (document.querySelector("#root").textContent =
        "Gagal membuka kasir. Periksa koneksi dan muat ulang."),
  );
