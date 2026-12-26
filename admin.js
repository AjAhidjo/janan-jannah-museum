const C = window.CONFIG;
const sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey, { auth: { persistSession: false } });
const $ = id => document.getElementById(id);
const fields = ["welcome", "question", "speech", "finalText"];
let d;

const check = ({ data, error }) => {
  if (error) { alert(error.message); throw error; }
  return data;
};

async function open() {
  const row = check(await sb.from("settings").select("data").eq("id", 1).single());
  d = { ...C, ...row.data };
  delete d.supabaseUrl;
  delete d.supabaseKey;
  fields.forEach(f => ($(f).value = d[f]));
  $("messages").value = d.messages.join("\n");
  $("photos").innerHTML = "";
  d.photos.forEach((p, i) => {
    const box = document.createElement("div");
    box.innerHTML = `<b>Picture ${i + 1}</b><img><input type="file" accept="image/*"><input placeholder="Caption">`;
    const [file, caption] = box.querySelectorAll("input");
    const img = box.querySelector("img");
    if (p.url) img.src = p.url;
    caption.value = p.caption;
    caption.oninput = () => (p.caption = caption.value);
    file.onchange = async () => {
      const bmp = await createImageBitmap(file.files[0]);
      const s = Math.min(1, 1000 / Math.max(bmp.width, bmp.height));
      const c = document.createElement("canvas");
      c.width = bmp.width * s;
      c.height = bmp.height * s;
      c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
      img.src = p.url = c.toDataURL("image/jpeg", 0.8);
    };
    $("photos").append(box);
  });
  $("signin").classList.add("hidden");
  $("panel").classList.remove("hidden");
  listLinks();
}

$("signin-btn").onclick = async () => {
  check(await sb.auth.signInWithPassword({ email: $("email").value, password: $("password").value }));
  open();
};

$("music").onchange = () => {
  const f = $("music").files[0];
  if (f.size > 3e6) return alert("Choose a file under 3 MB");
  const r = new FileReader();
  r.onload = () => (d.music = r.result);
  r.readAsDataURL(f);
};

$("save").onclick = async () => {
  fields.forEach(f => (d[f] = $(f).value));
  d.messages = $("messages").value.split("\n").filter(Boolean);
  check(await sb.from("settings").update({ data: d }).eq("id", 1));
  alert("Saved ❤️");
};

async function listLinks() {
  const rows = check(await sb.from("links").select("*").order("created_at", { ascending: false }).limit(1));
  $("links").innerHTML = "";
  rows.forEach(l => {
    const url = new URL("index.html?key=" + l.token, location.href).href;
    const left = l.opened_at ? 24 - (Date.now() - new Date(l.opened_at)) / 36e5 : null;
    const status = l.stopped ? "Stopped" : left === null ? "Not opened yet" : left > 0 ? left.toFixed(1) + " hours left" : "Expired";
    const box = document.createElement("div");
    box.innerHTML = `<p>${status}</p><input readonly value="${url}">`;
    if (!l.stopped && (left === null || left > 0)) {
      const stop = document.createElement("button");
      stop.className = "btn light";
      stop.textContent = "Stop";
      stop.onclick = async () => {
        check(await sb.from("links").update({ stopped: true }).eq("token", l.token));
        listLinks();
      };
      box.append(stop);
    }
    $("links").append(box);
  });
}

$("new-link").onclick = async () => {
  check(await sb.from("links").update({ stopped: true }).eq("stopped", false)); check(await sb.from("links").insert({ token: crypto.randomUUID() }));
  listLinks();
};



addEventListener("pageshow", e => e.persisted && location.reload());

$("logout").onclick = async () => { await sb.auth.signOut(); location.replace("index.html"); };




$("videos").onchange = async () => {
  const files = [...$("videos").files];
  if (files.some(f => f.size > 50e6)) return alert("Each video must be under 50 MB");
  $("save").disabled = true;
  $("save").textContent = "Uploading videos...";
  try {
    const urls = [];
    for (const [i, f] of files.entries()) {
      const name = crypto.randomUUID() + "-" + i + "." + f.name.split(".").pop();
      check(await sb.storage.from("videos").upload(name, f, { contentType: f.type }));
      urls.push(sb.storage.from("videos").getPublicUrl(name).data.publicUrl);
    }
    d.videos = urls;
    alert("Videos uploaded. Now press Save everything.");
  } finally {
    $("save").disabled = false;
    $("save").textContent = "Save everything";
  }
};
