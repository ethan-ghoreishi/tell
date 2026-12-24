import "./fonts.css";
import "./style.css";
import "./app.js";
import { registerSW } from "virtual:pwa-register";

const apply = registerSW({
  onNeedRefresh() {
    const button = document.createElement("button");
    button.textContent = "Update Tell and reload";
    button.onclick = () => apply(true);
    document.body.append(button);
  },
});
