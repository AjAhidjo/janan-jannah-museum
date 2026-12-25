window.CONFIG = {
  welcome: "Welcome to Janan and Jannah Museum",
  question: "Will you marry me? 🥹❤️",
  speech: "How about forever?",
  finalText: "Forever starts now ❤️",
  messages: ["Hello Jannah Mieee ❤️", "Every picture here is a memory", "I have one question for you..."],
  photos: [1,2,3,4,5,6,7,8].map(n => ({
    url: "",
    caption: n <= 4 ? "Her picture " + n : "My picture " + (n - 4)
  })),
  music: "assets/audio/music.mp3",
  supabaseUrl: "https://sjcfypivgfgfbjixwypy.supabase.co",
  supabaseKey: "sb_publishable_WxztqiN3yNA1gvBQKNDlwQ_BRGDtf3F"
};