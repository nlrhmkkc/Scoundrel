import { useState } from "react";

interface Card {
  code: string;
  img: string;
}

function buildDeck(): Card[] {
  const cards: Card[] = [];
  const suits = ["S", "H", "D", "C"];
  const vals = ["A","2","3","4","5","6","7","8","9","10","J","Q","K"];

  for (const suit of suits) {
    for (const val of vals) {
      const skip =
        (suit === "H" || suit === "D") &&
        (val === "A" || val === "J" || val === "Q" || val === "K");
      if (skip) continue;
      const code = (val === "10" ? "0" : val) + suit;
      cards.push({ code, img: `https://deckofcardsapi.com/static/img/${code}.png` });
    }
  }
  return cards;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

interface CardSlotProps {
  card: Card | null;
  dragId: string;
  onDrop: (dragId: string) => void;
  multi?: boolean;
  stackCount?: number;
}

function CardSlot({ card, dragId, onDrop, stackCount }: CardSlotProps) {
  const [over, setOver] = useState(false);

  return (
    <div
      style={{
        width: 70,
        height: 100,
        borderRadius: 6,
        border: over ? "2px solid yellow" : "2px solid rgba(255,255,255,0.3)",
        background: over ? "rgba(255,255,0,0.1)" : "rgba(255,255,255,0.05)",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        margin: 2,
        verticalAlign: "top",
        position: "relative",
      }}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); onDrop(e.dataTransfer.getData("text")); }}
    >
      {card && (
        <img
          src={card.img}
          alt={card.code}
          draggable
          onDragStart={(e) => e.dataTransfer.setData("text", dragId)}
          style={{ width: 70, height: 100, borderRadius: 5, cursor: "grab" }}
        />
      )}
      {stackCount !== undefined && stackCount > 1 && (
        <div style={{
          position: "absolute",
          top: -8,
          right: -8,
          background: "#e74c3c",
          color: "white",
          borderRadius: "50%",
          width: 20,
          height: 20,
          fontSize: 11,
          fontWeight: "bold",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}>
          {stackCount}
        </div>
      )}
    </div>
  );
}


export default function CardGame() {
  const [deck, setDeck]           = useState<Card[]>(() => shuffle(buildDeck()));
  const [slots, setSlots]         = useState<(Card | null)[]>([null, null, null, null]);
  const [weapon, setWeapon]       = useState<Card | null>(null);
  const [kills, setKills]         = useState<Card[]>([]);
  const [pileTop, setPileTop]     = useState<Card | null>(null);
  const [pileCount, setPileCount] = useState(0);
  const [hp, setHp]               = useState(20);

  function clearSlot(idx: number, current: (Card | null)[]): (Card | null)[] {
    const next = [...current];
    next[idx] = null;
    return next;
  }

  function slotIndex(dragId: string): number {
    return parseInt(dragId.replace("slot", ""));
  }

  function drawCard() {
    if (deck.length === 0) return;
    const emptyIdx = slots.findIndex((s) => s === null);
    if (emptyIdx === -1) return;
    const [card, ...rest] = deck;
    const next = [...slots];
    next[emptyIdx] = card;
    setSlots(next);
    setDeck(rest);
  }

  function sendToPile(card: Card, extra = 0) {
    setPileTop(card);
    setPileCount((c) => c + 1 + extra);
  }

  function handleDropPile(dragId: string) {
    if (dragId.startsWith("slot")) {
      const idx = slotIndex(dragId);
      if (!slots[idx]) return;
      sendToPile(slots[idx]!);
      setSlots(clearSlot(idx, slots));
    } else if (dragId === "weapon" && weapon) {
      sendToPile(weapon);
      setWeapon(null);
    } else if (dragId.startsWith("kill-")) {
      const idx = parseInt(dragId.replace("kill-", ""));
      const card = kills[idx];
      if (!card) return;
      sendToPile(card);
      setKills(kills.filter((_, i) => i !== idx));
    }
  }

  function handleDropWeapon(dragId: string) {
    if (weapon || !dragId.startsWith("slot")) return;
    const idx = slotIndex(dragId);
    if (!slots[idx]) return;
    setWeapon(slots[idx]);
    setSlots(clearSlot(idx, slots));
  }

  function handleDropKills(dragId: string) {
    if (!dragId.startsWith("slot")) return;
    const idx = slotIndex(dragId);
    if (!slots[idx]) return;
    setKills([...kills, slots[idx]!]);
    setSlots(clearSlot(idx, slots));
  }

  function weaponToPile() {
    if (!weapon) return;
    sendToPile(weapon, kills.length);
    setWeapon(null);
    setKills([]);
  }

  function killsToPile() {
    if (kills.length === 0) return;
    const last = kills[kills.length - 1];
    sendToPile(last);
    setKills(kills.slice(0, -1));
  }

  function flee() {
    const placed = slots.filter(Boolean) as Card[];
    if (placed.length === 0) return;
    setSlots([null, null, null, null]);
    setDeck(shuffle([...deck, ...placed]));
  }

  const box: React.CSSProperties = {
    background: "rgba(0,0,0,0.3)",
    border: "1px solid rgba(255,255,255,0.2)",
    borderRadius: 8,
    padding: 10,
  };

  const btn: React.CSSProperties = {
    background: "#555",
    color: "white",
    border: "1px solid #888",
    padding: "5px 10px",
    borderRadius: 4,
    cursor: "pointer",
    fontSize: 13,
    marginTop: 6,
  };

  return (
    <div style={{ fontFamily: "Arial, sans-serif", background: "#3a7d44", padding: 20, color: "white", minHeight: "100vh" }}>
      <h1 style={{ margin: "0 0 15px", fontSize: 20 }}>♠ Card Game</h1>

      <div style={{ display: "flex", gap: 15, flexWrap: "wrap", marginBottom: 15, alignItems: "flex-start" }}>

        <div style={box}>
          <div style={{ fontSize: 12, marginBottom: 6, opacity: 0.8 }}>Deck</div>
          <div onClick={drawCard} 
            style={{
              width: 70,
              height: 100,
              borderRadius: 5,
              background: "#8b0000",
              border: "2px solid #ccc",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 36,
              cursor: "pointer"
            }}>🂠</div>
          <div style={{ fontSize: 11, opacity: 0.7, marginTop: 4 }}>{deck.length} cards</div>
          <button style={btn} onClick={flee}>Flee</button>
        </div>

        <div style={box}>
          <div style={{ fontSize: 12, marginBottom: 6, opacity: 0.8 }}>Hand</div>
          {slots.map((card, i) => (
            <CardSlot key={i} card={card} dragId={"slot" + i} onDrop={() => {}} />
          ))}
        </div>

        <div style={box}>
          <div style={{ fontSize: 12, marginBottom: 6, opacity: 0.8 }}>Pile</div>
          <CardSlot card={pileTop} dragId="pile" onDrop={handleDropPile} />
          <div style={{ fontSize: 11, opacity: 0.7, marginTop: 4 }}>{pileCount} cards</div>
        </div>

        <div style={box}>
          <div style={{ fontSize: 12, marginBottom: 6, opacity: 0.8 }}>HP</div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button style={btn} onClick={() => setHp((h) => Math.max(0, h - 1))}>−</button>
            <span style={{ fontSize: 28, fontWeight: "bold", minWidth: 36, textAlign: "center" }}>{hp}</span>
            <button style={btn} onClick={() => setHp((h) => h + 1)}>+</button>
          </div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 15, flexWrap: "wrap", alignItems: "flex-start" }}>

        <div style={box}>
          <div style={{ fontSize: 12, marginBottom: 6, opacity: 0.8 }}>Weapon</div>
          <CardSlot card={weapon} dragId="weapon" onDrop={handleDropWeapon} />
          <button style={{ ...btn, opacity: weapon ? 1 : 0.4 }} onClick={weaponToPile} disabled={!weapon}>→ Pile</button>
        </div>

        <div style={box}>
          <div style={{ fontSize: 12, marginBottom: 6, opacity: 0.8 }}>Kills ({kills.length})</div>
          <div
            style={{
              width: 70,
              height: 100,
              borderRadius: 6,
              border: "2px solid rgba(255,255,255,0.3)",
              background: "rgba(255,255,255,0.05)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              position: "relative",
              verticalAlign: "top",
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); handleDropKills(e.dataTransfer.getData("text")); }}
          >
            {kills.length > 0 ? (
              <>
                <img
                  src={kills[kills.length - 1].img}
                  alt={kills[kills.length - 1].code}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData("text", `kill-${kills.length - 1}`)}
                  style={{ width: 70, height: 100, borderRadius: 5, cursor: "grab" }}
                />
                {kills.length > 1 && (
                  <div style={{ 
                    position: "absolute",
                    top: -8,
                    right: -8,
                    background: "#e74c3c",
                    color: "white",
                    borderRadius: "50%",
                    width: 20,
                    height: 20,
                    fontSize: 11,
                    fontWeight: "bold",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center" }}>
                    {kills.length}
                  </div>
                )}
              </>
            ) : null}
          </div>
          <button style={{ ...btn, opacity: kills.length ? 1 : 0.4 }} onClick={killsToPile} disabled={kills.length === 0}>→ Pile</button>
        </div>

      </div>
    </div>
  );
}
