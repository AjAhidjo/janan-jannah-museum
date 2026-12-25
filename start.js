const C = window.CONFIG;
const $ = id => document.getElementById(id);
const sb = C.supabaseUrl && window.supabase.createClient(C.supabaseUrl, C.supabaseKey, { auth: { persistSession: false } });
const play = () => $("music").getAttribute("src") && $("music").play().catch(() => {});

let lastTap = 0;
$("secret").onpointerup = () => {
  if (Date.now() - lastTap < 500) location.href = "admin.html";
  lastTap = Date.now();
};

$("enter-btn").addEventListener("click", play);
$("login-btn").onclick = async () => {
  $("login-btn").disabled = true;
  if (sb) {
    const key = new URLSearchParams(location.search).get("key") || "";
    const { data, error } = await sb.rpc("open_museum", { t: key });
    if (error) {
      $("login-btn").disabled = false;
      return alert("Connection problem, please try again");
    }
    if (!data) {
      $("login-screen").classList.add("hidden");
      $("expired-screen").classList.remove("hidden");
      return;
    }
    Object.assign(C, data);
  }
  await import("./museum.js");
  $("login-screen").classList.add("hidden");
  $("welcome-screen").classList.remove("hidden");
  play();
};