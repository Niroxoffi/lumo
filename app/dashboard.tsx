"use client";
import { useEffect, useState, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Bell,
  House,
  UsersRound,
  Gamepad2,
  UserRound,
  Trophy,
  ArrowLeft,
  ChevronRight,
  LogOut,
  Check,
  X,
  UserPlus,
  Copy,
  Play,
  Pencil,
  Search,
} from "lucide-react";
import { social, logout } from "./auth";
import { Avatar, Pool, TileArt } from "./pieces";
import "./dashboard.css";

type Person = {
  id: string;
  username: string;
  name: string | null;
  avatar: number;
  online: boolean;
  played: number;
  wins: number;
  link: "friend" | "received" | "sent" | null;
};
type Room = {
  code: string;
  players: string[];
  rolls: number[];
  started: boolean;
  done: boolean;
};
type Data = {
  active: Room[];
  messages: { id: number; author: string; body: string }[];
  me: string;
  people: Person[];
  room: Room | null;
};
const tabs = ["Accueil", "Amis", "Jeux", "Profil"];
const icons = [House, UsersRound, Gamepad2, UserRound];
const tiles = ["Bowling", "Mini-golf", "Échecs", "Dés"];
const avatarStyles = ["Lunettes", "Casque", "Couronne", "Cœur", "Étoile", "Énergie"];
const hairColors = ["#3b241d", "#8d5532", "#bf8957", "#f0c27b", "#a74431", "#25232a"];

export default function Dashboard({ email }: { email: string }) {
  const [data, setData] = useState<Data>(),
    [tab, setTab] = useState("Accueil"),
    [query, search] = useState(""),
    [avatar, choose] = useState(0),
    [characterName, nameCharacter] = useState(""),
    [creatorTab, setCreatorTab] = useState("Cheveux"),
    [hairColor, setHairColor] = useState(avatar % 6),
    [error, report] = useState(""),
    [copied, copy] = useState(false);
  const reduced = useReducedMotion(),
    lock = useRef(false);
  const me = data?.people.find((p) => p.id === data.me),
    room = data?.room;
  const view = me && !me.name ? "Personnage" : tab;
  function go(name: string) {
    if (tab === "Salon" && name !== "Salon")
      history.replaceState(null, "", "/");
    setTab(name);
    report("");
    window.scrollTo(0, 0);
  }
  async function run(op = "read", arg = "", extra = "") {
    if (lock.current) {
      if (op === "read" || op === "watch") return;
      while (lock.current) await new Promise((r) => setTimeout(r, 80));
    }
    lock.current = true;
    try {
      const result = (await social(op, arg, extra)) as Data | null;
      if (!result) {
        if (op === "send") {
          report("Patiente une seconde avant de réessayer.");
          return false;
        }
        report(
          op === "save"
            ? "Ce nom est indisponible. Essaie un autre nom."
            : op === "join"
              ? "Salon introuvable, complet ou déjà lancé."
              : "Impossible de charger les données. Recharge la page.",
        );
        return;
      }
      setData(result);
      if (op === "send") {
        report("");
        return true;
      }
      if (op === "save") go("Accueil");
      if (op === "create" || op === "join") {
        go("Salon");
        copy(false);
        history.replaceState(null, "", "?salon=" + result.room!.code);
      }
    } catch {
      report("Connexion interrompue. Réessaie.");
    } finally {
      lock.current = false;
    }
  }
  useEffect(() => {
    void run();
  }, []);
  useEffect(() => {
    if (!me?.name) return;
    const code = new URLSearchParams(location.search).get("salon");
    if (code && tab === "Accueil" && !room) {
      history.replaceState(null, "", "/");
      void run("join", code);
    }
    const timer = setInterval(
      () => {
        if (!document.hidden)
          void (tab === "Salon" && room ? run("watch", room.code) : run());
      },
      tab === "Salon" ? 1700 : tab === "Amis" ? 4000 : 12000,
    );
    return () => clearInterval(timer);
  }, [tab, room?.code, me?.name]);
  const previousRequests = useRef<number | null>(null);
  useEffect(() => {
    if (!data) return;
    const total = data.people.filter((p) => p.link === "received").length;
    if (previousRequests.current !== null && total > previousRequests.current)
      document.dispatchEvent(
        new CustomEvent("lumo-sound", { detail: "notification" }),
      );
    previousRequests.current = total;
  }, [data]);
  const exit = (
    <form action={logout}>
      <button className="row mx-auto">
        <LogOut size={18} />
        Se déconnecter
      </button>
    </form>
  );
  if (!data || !me)
    return (
      <main className="hub grid place-items-center">
        <div>
          {error || "Chargement…"}
          {error && exit}
        </div>
      </main>
    );
  const others = data.people.filter((p) => p.id !== me.id);
  const count = others.filter((p) => p.link === "received").length;
  const friends = others.filter((p) => p.link === "friend");
  const ranks = data.people
    .filter((p) => p.played)
    .sort((a, b) => b.wins - a.wins || b.played - a.played);
  const back = () => {
    if (tab === "Salon") history.replaceState(null, "", "/");
    go(tab === "Personnage" ? "Profil" : "Accueil");
  };
  const players =
    room?.players.map((id, i) => ({
      ...data.people.find((p) => p.id === id)!,
      score: room.rolls.reduce(
        (sum, r, j) => (j % room.players.length === i ? sum + r : sum),
        0,
      ),
    })) ?? [];
  const turn = room && players[room.rolls.length % players.length];
  return (
    <main className="hub">
      <div className="shell">
        <header className="row">
          {view === "Accueil" ? (
            <>
              <button aria-label="Mon profil" onClick={() => go("Profil")}>
                <Avatar n={me.avatar} size={56} />
              </button>
              <h1>Salut, {me.name} !</h1>
            </>
          ) : (
            <>
              {me.name && (
                <button className="round" aria-label="Retour" onClick={back}>
                  <ArrowLeft />
                </button>
              )}
              <h1>
                {view === "Personnage"
                  ? "Mon avatar"
                  : view === "Salon"
                    ? "Salon de dés"
                    : view}
              </h1>
            </>
          )}
          {me.name && (
            <button
              aria-label={"Notifications : " + count}
              className="round relative"
              onClick={() => go("Amis")}
            >
              <Bell />
              {count > 0 && <b className="dot">{count}</b>}
            </button>
          )}
        </header>
        <motion.section
          key={view}
          initial={reduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {error && <p role="alert">{error}</p>}
          {view === "Personnage" && (
            <div className="creator-screen">
              <div className="creator-hero">
                <div className="creator-back">
                  {me.name && <button className="round" aria-label="Retour au profil" onClick={back}><ArrowLeft /></button>}
                  <h2>Mon avatar</h2>
                  <span />
                </div>
                <div className="creator-stage">
                  <div className="creator-glow" />
                  <Avatar n={avatar} size={180} />
                  <div className="creator-name">{characterName || me.username}</div>
                  <div className="creator-handle">@{me.username}</div>
                </div>
                <div className="creator-tabs" role="tablist" aria-label="Personnaliser le personnage">
                  {["Cheveux", "Visage", "Tenue"].map(tab => (
                    <button key={tab} role="tab" aria-selected={creatorTab === tab}
                      onClick={() => setCreatorTab(tab)}>{tab}</button>
                  ))}
                </div>
              </div>
              <div className="creator-options">
                <div className="creator-section-title">{creatorTab === "Cheveux" ? "Couleur des cheveux" : creatorTab === "Visage" ? "Style du visage" : "Style de tenue"}</div>
                <div className="creator-swatches" aria-label="Couleur des cheveux">
                  {hairColors.map((color,n)=><button key={color} aria-label={"Couleur "+(n+1)}
                    aria-pressed={hairColor===n} style={{"--swatch":color} as React.CSSProperties}
                    onClick={()=>{setHairColor(n);choose(n)}}>{hairColor===n&&<Check size={18}/>}</button>)}
                </div>
                <div className="creator-section-title">Choisis ton style</div>
                <div className="creator-styles">
                  {Array.from({length:6},(_,n)=><button key={n} aria-label={"Style "+avatarStyles[n]}
                    aria-pressed={avatar===n} onClick={()=>choose(n)}>
                    <Avatar n={n} size={68}/><span>{avatarStyles[n]}</span>
                  </button>)}
                </div>
                <form onSubmit={e=>{e.preventDefault();void run("save",
                  String(new FormData(e.currentTarget).get("nickname")),String(avatar));}}>
                  <label htmlFor="character-name">Nom du personnage</label>
                  <input id="character-name" value={characterName || me.name || me.username}
                    onChange={e=>nameCharacter(e.target.value)} name="nickname"
                    pattern="[A-Za-z0-9_]{3,20}" required maxLength={20}/>
                  <button className="primary">{me.name ? "Enregistrer" : "Enregistrer mon personnage"}</button>
                </form>
              </div>
              {!me.name && exit}
            </div>
          )}
          {(view === "Accueil" || view === "Jeux") && (
            <>
              {view === "Jeux" ? (
                <div className="glass">
                  <h2>Salons privés</h2>
                  {data.active.map((g) => (
                    <button
                      key={g.code}
                      className="row w-full justify-between"
                      onClick={() => run("join", g.code)}
                    >
                      Dés · {g.players.length}/4 ·{" "}
                      {g.started ? "En cours" : "En attente"}
                      <ChevronRight />
                    </button>
                  ))}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const value = String(
                        new FormData(e.currentTarget).get("code"),
                      ).trim();
                      void run("join", value.split("salon=").pop());
                    }}
                  >
                    <label>
                      Rejoindre un salon
                      <span>
                        <input
                          name="code"
                          placeholder="Lien ou code d’invitation"
                          required
                          maxLength={512}
                        />
                        <button aria-label="Rejoindre">
                          <ChevronRight />
                        </button>
                      </span>
                    </label>
                  </form>
                </div>
              ) : (
                <div className="feature">
                  <Pool />
                  <small>JEU DU MOMENT</small>
                  <h2>Billard</h2>
                  <strong>En préparation</strong>
                </div>
              )}
              <div className="row heading">
                <h2>Les jeux</h2>
                <button className="row" onClick={() => go("Classement")}>
                  <Trophy size={18} />
                  Classement
                </button>
              </div>
              <div className="tiles">
                {tiles.map((title, n) => (
                  <button
                    key={title}
                    disabled={n !== 3}
                    onClick={() => run("create")}
                  >
                    <TileArt index={n} />
                    <b>{title}</b>
                    {n < 3 ? (
                      <small>Bientôt</small>
                    ) : (
                      <Play size={19} fill="white" />
                    )}
                  </button>
                ))}
              </div>
              {view === "Accueil" ? (
                <button className="strip row" onClick={() => go("Amis")}>
                  <UsersRound />
                  Amis en ligne <b>{friends.filter((p) => p.online).length}</b>
                  <ChevronRight />
                </button>
              ) : (
                <button className="strip row" onClick={() => run("create")}>
                  <Gamepad2 />
                  Créer un salon de dés
                  <ChevronRight />
                </button>
              )}
            </>
          )}
          {view === "Profil" && (
            <div className="glass center">
              <Avatar n={me.avatar} size={116} />
              <h2>{me.name}</h2>
              <div>@{me.username}</div>
              {!email.endsWith("@pin.lumo.invalid") && (
                <div className="break-all">{email}</div>
              )}
              <button
                className="row mx-auto"
                onClick={() => {
                  choose(me.avatar);
                  go("Personnage");
                }}
              >
                <Pencil size={16} />
                Modifier mon personnage
              </button>
              <div className="scores">
                <div>
                  <b>{me.played}</b>Parties
                </div>
                <div>
                  <b>{me.wins}</b>Victoires
                </div>
                <div>
                  <b>{friends.length}</b>Amis
                </div>
              </div>
              <button className="primary" onClick={() => go("Classement")}>
                <Trophy />
                Classement
              </button>
              {exit}
            </div>
          )}
          {view === "Classement" && (
            <div className="glass">
              <h2>Dés · Top 10</h2>
              {!ranks.length && (
                <p>Le classement apparaîtra après la première partie.</p>
              )}
              {ranks.slice(0, 10).map((p, i) => (
                <div className="row person" key={p.id}>
                  {i + 1}
                  <Avatar n={p.avatar} />
                  <b>{p.name}</b>
                  {p.wins} vict.
                </div>
              ))}
            </div>
          )}
          {view === "Amis" && (
            <>
              <label className="row strip">
                <Search />
                <input
                  type="search"
                  aria-label="Rechercher un joueur"
                  placeholder="Rechercher un pseudo"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              {[
                "Demandes reçues",
                "Mes amis",
                "Invitations envoyées",
                "Résultats",
              ].map((title, i) => {
                const list = others.filter((p) =>
                  query.trim()
                    ? i === 3 &&
                      [p.username, p.name].some((v) =>
                        v?.toLowerCase().includes(query.trim().toLowerCase()),
                      )
                    : i < 3 && p.link === ["received", "friend", "sent"][i],
                );
                if (!list.length) return null;
                return (
                  <div key={title} className="glass mt-4">
                    <h2>{title}</h2>
                    {list.map((p) => (
                      <div key={p.id} className="row person">
                        <Avatar n={p.avatar} />
                        <b>
                          {p.name}
                          <small>
                            @{p.username} ·{" "}
                            {p.online ? "En ligne" : "Hors ligne"}
                          </small>
                        </b>
                        {!p.link ? (
                          <button
                            aria-label="Ajouter"
                            onClick={() => run("invite", p.id)}
                          >
                            <UserPlus />
                          </button>
                        ) : p.link === "received" ? (
                          <>
                            <button
                              aria-label="Accepter"
                              onClick={() => run("accept", p.id)}
                            >
                              <Check />
                            </button>
                            <button
                              aria-label="Refuser"
                              onClick={() => run("decline", p.id)}
                            >
                              <X />
                            </button>
                          </>
                        ) : p.link === "sent" ? (
                          "Envoyée"
                        ) : (
                          <Check />
                        )}
                      </div>
                    ))}
                  </div>
                );
              })}
              {!query.trim() && !others.some((p) => p.link) && (
                <p>Recherche un joueur par son pseudo pour l’ajouter.</p>
              )}
              {query.trim() &&
                !others.some((p) =>
                  [p.username, p.name].some((v) =>
                    v?.toLowerCase().includes(query.trim().toLowerCase()),
                  ),
                ) && <p>Aucun joueur trouvé.</p>}
            </>
          )}
          {view === "Salon" && room && turn && (
            <div className="glass">
              <h2>
                {room.done
                  ? "Résultats"
                  : room.started
                    ? "Manche " +
                      (1 + Math.floor(room.rolls.length / players.length)) +
                      " / 3"
                    : "Joueurs · " + players.length + "/4"}
              </h2>
              {players.map((p) => (
                <div key={p.id} className="row person">
                  <Avatar n={p.avatar} />
                  <b>
                    {p.name}
                    <small>{p.online ? "En ligne" : "Hors ligne"}</small>
                  </b>
                  {room.done &&
                    p.score === Math.max(...players.map((x) => x.score)) && (
                      <Trophy />
                    )}
                  {p.score} pts
                </div>
              ))}
              {!room.started ? (
                <>
                  <button
                    className="primary"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(location.href);
                        copy(true);
                      } catch {
                        report(location.href);
                      }
                    }}
                  >
                    <Copy />
                    {copied ? "Lien copié" : "Inviter"}
                  </button>
                  {room.players[0] === me.id ? (
                    <button
                      className="primary"
                      disabled={players.length < 2}
                      onClick={() => run("start", room.code)}
                    >
                      Lancer la partie
                    </button>
                  ) : (
                    <p>En attente de l’hôte</p>
                  )}
                </>
              ) : (
                <>
                  <div className="row justify-center mt-6">
                    {room.rolls.join(" · ")}
                  </div>
                  {room.done ? (
                    <button className="primary" onClick={back}>
                      Retour à l’accueil
                    </button>
                  ) : (
                    <button
                      className="primary"
                      disabled={turn.id !== me.id}
                      onClick={() => run("roll", room.code)}
                    >
                      {turn.id === me.id
                        ? "Lancer le dé"
                        : "Tour de " + turn.name}
                    </button>
                  )}
                </>
              )}
              <div className="mt-6">
                <h2>Discussion</h2>
                <div
                  className="max-h-44 overflow-auto flex flex-col-reverse"
                  role="log"
                >
                  {[...data.messages].reverse().map((m) => {
                    const author = players.find((p) => p.id === m.author);
                    return (
                      <div key={m.id} className="row">
                        <Avatar n={author?.avatar ?? 0} size={32} />
                        <div className="break-all">
                          <b>{author?.name} </b>
                          {m.body}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    const text = String(
                      new FormData(form).get("message"),
                    ).trim();
                    if (text && (await run("send", room.code, text)))
                      form.reset();
                  }}
                >
                  <label>
                    <span>
                      <input
                        name="message"
                        aria-label="Message"
                        maxLength={300}
                        placeholder="Ton message"
                        required
                      />
                      <button aria-label="Envoyer">
                        <ChevronRight />
                      </button>
                    </span>
                  </label>
                </form>
              </div>
            </div>
          )}
        </motion.section>
        {me.name && view !== "Salon" && (
          <nav aria-label="Navigation principale">
            {tabs.map((name, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={name}
                  aria-current={tab === name ? "page" : undefined}
                  onClick={() => go(name)}
                >
                  <Icon size={22} />
                  {name}
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </main>
  );
}
