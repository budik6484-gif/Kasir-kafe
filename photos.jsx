import React, { useState } from "react";
import { ImagePlus } from "lucide-react";

export const photoSrc = (path) => window.laptopImages?.[path] ?? path;

async function resize(file) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw Error("Pilih foto JPG, PNG, atau WebP.");
  if (file.size > 20 * 1024 * 1024) throw Error("Ukuran foto maksimal 20 MB.");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const ratio = Math.min(
      1,
      800 / Math.max(image.naturalWidth, image.naturalHeight),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    const result = canvas.toDataURL("image/webp", 0.84);
    if (!result.startsWith("data:image/webp;")) throw Error();
    return result;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function PhotoPicker({ menu, initial }) {
  const [img, select] = useState(initial || menu[0].img);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  async function pick(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setReading(true);
    setError("");
    try {
      select(await resize(file));
    } catch (err) {
      setError(
        err.message.startsWith("Pilih") || err.message.startsWith("Ukuran")
          ? err.message
          : "Foto gagal dibaca. Coba gambar lain.",
      );
    } finally {
      setReading(false);
    }
  }
  return (
    <div className="photo-picker">
      <input type="hidden" name="img" value={img} />
      <img src={photoSrc(img)} alt="Pratinjau foto menu" />
      <div>
        <label className="upload">
          <ImagePlus />
          {reading ? "Memproses…" : "Pilih foto"}
          <input
            type="file"
            aria-label="Pilih foto"
            accept="image/jpeg,image/png,image/webp"
            disabled={reading}
            onChange={pick}
          />
        </label>
        <small>JPG, PNG, WebP · Maks. 20 MB</small>
        <select
          disabled={reading}
          aria-label="Foto bawaan"
          value={menu.some((i) => i.img === img) ? img : ""}
          onChange={(e) => {
            select(e.target.value);
            setError("");
          }}
        >
          <option value="" disabled>
            Foto pribadi
          </option>
          {menu.map((i) => (
            <option key={i.id} value={i.img}>
              {i.name}
            </option>
          ))}
        </select>
      </div>
      {(error || reading) && (
        <span role="alert">{error || "Sedang menyiapkan foto…"}</span>
      )}
    </div>
  );
}
