export const ABILITIES = [
  { id: "highJump", name: "Hochsprung", description: "Springe 65 % höher. Wirkt 10 Sekunden.", price: 12, duration: 10 },
  { id: "sprint", name: "Sprint", description: "Laufe deutlich schneller. Wirkt 10 Sekunden.", price: 10, duration: 10 },
  { id: "doubleJump", name: "Doppelsprung", description: "Erhalte einen zweiten Sprung in der Luft. Wirkt 10 Sekunden.", price: 15, duration: 10 },
  { id: "shield", name: "Sturzschutz", description: "Fängt deinen nächsten Sturz ab und wird dann verbraucht.", price: 20, duration: 0 },
  { id: "magnet", name: "Münzmagnet", description: "Sammelt Münzen in größerer Nähe ein. Wirkt 30 Sekunden.", price: 14, duration: 30 }
];

export class Shop {
  constructor(state, player, onMessage) {
    this.state = state;
    this.player = player;
    this.onMessage = onMessage;
    this.open = false;
  }

  buy(id, now) {
    const ability = ABILITIES.find((item) => item.id === id);
    if (!ability) return false;
    if (this.state.coins < ability.price) {
      this.onMessage(`Du brauchst ${ability.price - this.state.coins} Münzen mehr.`);
      return false;
    }
    if (id === "shield" && this.player.abilities.shield) {
      this.onMessage("Der Sturzschutz ist bereits bereit.");
      return false;
    }
    this.state.coins -= ability.price;
    if (ability.duration > 0) {
      this.player.abilities[id] = now + ability.duration;
    } else {
      this.player.abilities.shield = 1;
    }
    this.onMessage(`${ability.name} gekauft!`);
    return true;
  }
}
