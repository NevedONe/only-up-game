import { ABILITIES } from "./shop.js";
import { saveGame } from "./saveSystem.js";

export class UI {
  constructor(state, callbacks) {
    this.state = state;
    this.callbacks = callbacks;
    this.menu = document.querySelector("#menu");
    this.title = document.querySelector("#menu-title");
    this.description = document.querySelector("#menu-description");
    this.startButton = document.querySelector("#start-button");
    this.shop = document.querySelector("#shop");
    this.shopItems = document.querySelector("#shop-items");
    this.shopMessage = document.querySelector("#shop-message");
    this.shopBalance = document.querySelector("#shop-balance");
    this.toast = document.querySelector("#toast");
    this.toastTimer = 0;

    document.querySelector("#pause-button").addEventListener("click", () => callbacks.pause());
    this.startButton.addEventListener("click", () => callbacks.start());
    document.querySelector("#restart-button")?.addEventListener("click", () => callbacks.restart());
    document.querySelector("#close-shop").addEventListener("click", () => callbacks.closeShop());
    document.querySelector("#leave-shop").addEventListener("click", () => callbacks.closeShop());
    document.querySelector("#controls-button").addEventListener("click", () => this.showHelp());
    document.querySelector("#settings-button").addEventListener("click", () => {
      document.querySelector("#settings").classList.toggle("hidden");
    });
    document.querySelector("#close-help").addEventListener("click", () => this.hideHelp());
    document.querySelector("#close-help-button").addEventListener("click", () => this.hideHelp());
    document.querySelector("#reset-save").addEventListener("click", () => callbacks.resetSave());

    document.querySelector("#quality").value = state.quality;
    document.querySelector("#volume").value = state.volume;
    document.querySelector("#quality").addEventListener("change", (event) => {
      state.quality = event.target.value;
      saveGame(state);
      callbacks.settingsChanged();
    });
    document.querySelector("#volume").addEventListener("input", (event) => {
      state.volume = Number(event.target.value);
      saveGame(state);
    });
  }

  showMenu(title, description, buttonText = "Weiterspielen") {
    this.title.textContent = title;
    this.description.textContent = description;
    this.startButton.textContent = buttonText;
    this.menu.classList.remove("hidden");
  }

  hideMenu() {
    this.menu.classList.add("hidden");
  }

  showHelp() {
    document.querySelector("#help").classList.remove("hidden");
  }

  hideHelp() {
    document.querySelector("#help").classList.add("hidden");
  }

  showShop(coins, onBuy) {
    this.shopBalance.textContent = `Deine Münzen: ${coins}`;
    this.shopMessage.textContent = "";
    this.shopItems.replaceChildren();
    for (const ability of ABILITIES) {
      const card = document.createElement("article");
      card.className = "shop-item";
      const heading = document.createElement("h3");
      heading.textContent = ability.name;
      const description = document.createElement("p");
      description.textContent = ability.description;
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = `Kaufen – ${ability.price} Münzen`;
      button.addEventListener("click", () => {
        if (onBuy(ability.id)) this.shopBalance.textContent = `Deine Münzen: ${this.callbacks.getCoins()}`;
        this.shopMessage.textContent = this.callbacks.getMessage();
      });
      card.append(heading, description, button);
      this.shopItems.append(card);
    }
    this.shop.classList.remove("hidden");
  }

  hideShop() {
    this.shop.classList.add("hidden");
  }

  update({ height, progress, coins, dimension, ability, abilityTime, checkpoint }) {
    document.querySelector("#height").textContent = `${height.toFixed(1)} m`;
    document.querySelector("#progress").style.width = `${Math.max(0, Math.min(100, progress))}%`;
    document.querySelector("#coins").textContent = coins;
    document.querySelector("#dimension").textContent = dimension;
    document.querySelector("#ability").textContent = ability || "Keine";
    document.querySelector("#ability-time").textContent = abilityTime > 0 ? `${abilityTime.toFixed(1)} s` : "";
    document.querySelector("#checkpoint").textContent = checkpoint;
  }

  notify(text) {
    this.toast.textContent = text;
    this.toast.classList.add("visible");
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toast.classList.remove("visible"), 2200);
  }

  showShopMessage(text) {
    this.shopMessage.textContent = text;
  }
}
