/* 🎅 Santa, een tijdelijke bot (db/284, 7/12/2026): zijn karakter. Gast naast de ladder (Pip, Robo, Prof) tijdens het kerst-event; het
   venster staat op de server (public.bots.event = 'kerst', dus events.kerst), en dit bestand laadt alleen als duel_list hem teruggeeft
   (duel.js ensurePacks → game.js loadBotPack): op een gewone dag 0 bytes. Daarna verdwijnt hij vanzelf; het bestand blijft liggen voor
   volgend jaar. Zijn wens: "een kerstbot … met als winst sneeuwbal die je kan gooien naar tegenstander … beetje zelfde als sinterklaas tier"
   en "gewoon de standaard santa claus emoji". Wie hij is: de Kerstman met zijn lijstje; zijn trekje in het brein (era): sterker in de moderne
   tijd, het spiegelbeeld van de Sint. Prijs: de reactie Sneeuwbal voor 5 gewonnen partijen (rewards.rx_sb, duel.js RXE[8]).
   - emoji: zijn gezicht is een gewone Noto-emoji (bots.flair), geen eigen tekening; hij staat hier zodat de fontbouwer hem meeneemt.
   - txt: zijn zinnen per taal, zelfde momenten als BOT_TXT in ko.js (hi, think, you, exact, far, hit, win, lose). Nooit een jaartal, nooit
     het tijdvak vóór de uitslag. Vertaald door Claude, niet door moedertaalsprekers nagelezen.
   - say: zijn zin in de bot-pop-up.
   - cry: zijn kreetje (luisterpagina https://claude.ai/artifact/5kQkCxcKEy5pDWdtxoybpe, zijn keuze "Ho-ho-ho"): drie lage, warme ho's, elke
     ho iets lager; per ho een zachte h (ruis) en een zaagtand door drie formanten van de klinker o, met een beetje vibrato. Volume gelijkgetrokken
     met de 3-2-1-piep op de luisterpagina (g; duel.js geeft er zelf +3 dB bij, zoals zijn keuze), verslagen ("Zakt weg") gemeten 0,672 maar op
     0,6 gehouden (de grens van de bottest; ±1 dB zachter). Duur 0,6 s, verslagen ±1,05 s. Niet zelf gehoord; Matthijs koos op het oor. */
(function () {
  "use strict";
  var HO = [[420, 5, 1], [780, 5, 0.55], [2500, 8, 0.06]];   // de klinker "o" (drie formanten) voor zijn ho's
  var P = {
    name: "Santa",
    emoji: "🎅🏻",
    txt: {
    nl: { hi: ["Ho ho ho! Jij staat op mijn lijstje."], think: "Santa checkt zijn lijstje", you: ["🤯 Jij gaat naar het lieve lijstje!"], exact: ["Ik zie alles, weet je nog?"], far: ["😬 Oei, de slee nam de verkeerde afslag."], hit: ["😭 Daar vliegt mijn muts!"], win: ["Knap hoor! Jij krijgt een extra cadeautje."], lose: ["Ho ho ho! Volgend jaar beter, hoor."] },
    en: { hi: ["Ho ho ho! You're on my list."], think: "Santa is checking his list", you: ["🤯 Straight onto the nice list!"], exact: ["I see everything, remember?"], far: ["😬 Oops, the sleigh took a wrong turn."], hit: ["😭 There goes my hat!"], win: ["Well done! You get an extra present."], lose: ["Ho ho ho! Better luck next year."] },
    de: { hi: ["Ho ho ho! Du stehst auf meiner Liste."], think: "Santa prüft seine Liste", you: ["🤯 Ab auf die Liste der Braven!"], exact: ["Ich sehe alles, schon vergessen?"], far: ["😬 Hoppla, der Schlitten bog falsch ab."], hit: ["😭 Da fliegt meine Mütze!"], win: ["Stark! Du bekommst ein Extra-Geschenk."], lose: ["Ho ho ho! Nächstes Jahr wird's besser."] },
    es: { hi: ["¡Jo, jo, jo! Estás en mi lista."], think: "Santa revisa su lista", you: ["🤯 ¡Directo a la lista de los buenos!"], exact: ["Lo veo todo, ¿recuerdas?"], far: ["😬 Uy, el trineo se equivocó de camino."], hit: ["😭 ¡Ahí va mi gorro!"], win: ["¡Muy bien! Te llevas un regalo extra."], lose: ["¡Jo, jo, jo! El año que viene, mejor."] },
    pt: { hi: ["Ho ho ho! Você está na minha lista."], think: "Santa está conferindo a lista", you: ["🤯 Direto para a lista dos bonzinhos!"], exact: ["Eu vejo tudo, lembra?"], far: ["😬 Opa, o trenó pegou o caminho errado."], hit: ["😭 Lá se vai meu gorro!"], win: ["Mandou bem! Você ganhou um presente extra."], lose: ["Ho ho ho! Ano que vem vai ser melhor."] },
    },
    say: {
    nl: "Ik heb een lijstje. Jij staat er ook op.",
    en: "I'm making a list. You're on it too.",
    de: "Ich habe eine Liste. Du stehst auch drauf.",
    es: "Tengo una lista. Tú también estás en ella.",
    pt: "Eu tenho uma lista. Você também está nela.",
    },
    cry: { len: 0.6, fl: 1.05, g: 0.543, gf: 0.6, parts: [
      {at: 0, ty: "noise", dur: 0.05, f: 1100, q: 1.2, g: 0.22},
      {at: 0.03, ty: "sawtooth", f: [[0, 132], [0.15, 118]], g: [[0, 0], [0.025, 0.8], [0.1, 0.6], [0.15, 0]], bp: HO, vib: [5, 12]},
      {at: 0.19, ty: "noise", dur: 0.05, f: 1100, q: 1.2, g: 0.22},
      {at: 0.22, ty: "sawtooth", f: [[0, 124], [0.15, 110]], g: [[0, 0], [0.025, 0.8], [0.1, 0.6], [0.15, 0]], bp: HO, vib: [5, 12]},
      {at: 0.38, ty: "noise", dur: 0.05, f: 1100, q: 1.2, g: 0.22},
      {at: 0.41, ty: "sawtooth", f: [[0, 116], [0.19, 96]], g: [[0, 0], [0.025, 0.8], [0.14, 0.6], [0.19, 0]], bp: HO, vib: [5, 12]},
    ] },
  };
  (window.BotPacks = window.BotPacks || {}).santa = P;
})();
