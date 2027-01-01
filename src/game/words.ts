/** A word is always a de/en pair so switching language never changes the round. */
export type Word = { de: string; en: string }

/**
 * A secret word and the hint the imposter is shown in its place.
 *
 * The hint is a cousin, never a twin. It shares the wider setting with the
 * word — not its shape, not its job and not a part of its name. "Strandbar"
 * for "Skihütte" says holiday, drinks, music, and still leaves the imposter
 * guessing whether there is snow outside. "Almhütte" would hand them the word
 * with one syllable swapped: everything they could say about it would be true.
 *
 * The test for a pair: of the three things a player would say first about the
 * hint, at most one should also hold for the word. Two or three, and the
 * imposter plays like a civilian. What keeps the hint useful is the setting it
 * shares with the word, which is the fourth or fifth thing one would say.
 *
 * Three rules keep the hints honest, and `npm run test:rules` enforces them: a
 * hint never contains its word or the other way round; the two never share a
 * part of four letters or more; and a hint is never itself a word in the bank
 * — otherwise a later round could hand the table, as the secret, exactly what
 * the imposter read off their card the round before.
 */
export type Entry = Word & { hint: Word }

export type Category = {
  id: string
  name: Word
  emoji: string
  words: Entry[]
}

export const CATEGORIES: Category[] = [
  {
    id: 'animals',
    emoji: '🦊',
    name: { de: 'Tiere', en: 'Animals' },
    words: [
      { de: 'Elefant', en: 'Elephant', hint: { de: 'Giraffe', en: 'Giraffe' } },
      { de: 'Pinguin', en: 'Penguin', hint: { de: 'Möwe', en: 'Seagull' } },
      { de: 'Krokodil', en: 'Crocodile', hint: { de: 'Nilpferd', en: 'Hippo' } },
      { de: 'Eichhörnchen', en: 'Squirrel', hint: { de: 'Specht', en: 'Woodpecker' } },
      { de: 'Hai', en: 'Shark', hint: { de: 'Delfin', en: 'Dolphin' } },
      { de: 'Igel', en: 'Hedgehog', hint: { de: 'Maulwurf', en: 'Mole' } },
      { de: 'Kamel', en: 'Camel', hint: { de: 'Esel', en: 'Donkey' } },
      { de: 'Adler', en: 'Eagle', hint: { de: 'Storch', en: 'Stork' } },
      { de: 'Qualle', en: 'Jellyfish', hint: { de: 'Muschel', en: 'Mussel' } },
      { de: 'Fledermaus', en: 'Bat', hint: { de: 'Eule', en: 'Owl' } },
      { de: 'Schnecke', en: 'Snail', hint: { de: 'Regenwurm', en: 'Earthworm' } },
      { de: 'Wolf', en: 'Wolf', hint: { de: 'Luchs', en: 'Lynx' } },
      { de: 'Papagei', en: 'Parrot', hint: { de: 'Kanarienvogel', en: 'Canary' } },
      { de: 'Biene', en: 'Bee', hint: { de: 'Schmetterling', en: 'Butterfly' } },
      { de: 'Faultier', en: 'Sloth', hint: { de: 'Affe', en: 'Monkey' } },
      { de: 'Oktopus', en: 'Octopus', hint: { de: 'Krabbe', en: 'Crab' } },
      { de: 'Pferd', en: 'Horse', hint: { de: 'Kuh', en: 'Cow' } },
      { de: 'Ameise', en: 'Ant', hint: { de: 'Käfer', en: 'Beetle' } },
      { de: 'Eisbär', en: 'Polar bear', hint: { de: 'Rentier', en: 'Reindeer' } },
      { de: 'Frosch', en: 'Frog', hint: { de: 'Libelle', en: 'Dragonfly' } },
    ],
  },
  {
    id: 'food',
    emoji: '🍕',
    name: { de: 'Essen & Trinken', en: 'Food & Drink' },
    words: [
      { de: 'Pizza', en: 'Pizza', hint: { de: 'Burger', en: 'Burger' } },
      { de: 'Schnitzel', en: 'Schnitzel', hint: { de: 'Gulasch', en: 'Goulash' } },
      { de: 'Sushi', en: 'Sushi', hint: { de: 'Ramen', en: 'Ramen' } },
      { de: 'Kaugummi', en: 'Chewing gum', hint: { de: 'Schokoriegel', en: 'Chocolate bar' } },
      { de: 'Espresso', en: 'Espresso', hint: { de: 'Energydrink', en: 'Energy drink' } },
      { de: 'Popcorn', en: 'Popcorn', hint: { de: 'Zuckerwatte', en: 'Cotton candy' } },
      { de: 'Suppe', en: 'Soup', hint: { de: 'Salat', en: 'Salad' } },
      { de: 'Senf', en: 'Mustard', hint: { de: 'Sojasauce', en: 'Soy sauce' } },
      { de: 'Wassermelone', en: 'Watermelon', hint: { de: 'Ananas', en: 'Pineapple' } },
      { de: 'Käse', en: 'Cheese', hint: { de: 'Joghurt', en: 'Yogurt' } },
      { de: 'Pommes', en: 'Fries', hint: { de: 'Reis', en: 'Rice' } },
      { de: 'Honig', en: 'Honey', hint: { de: 'Zucker', en: 'Sugar' } },
      { de: 'Zimt', en: 'Cinnamon', hint: { de: 'Kakao', en: 'Cocoa' } },
      { de: 'Bier', en: 'Beer', hint: { de: 'Cola', en: 'Cola' } },
      { de: 'Spaghetti', en: 'Spaghetti', hint: { de: 'Risotto', en: 'Risotto' } },
      { de: 'Erdbeere', en: 'Strawberry', hint: { de: 'Pfirsich', en: 'Peach' } },
      { de: 'Toastbrot', en: 'Toast', hint: { de: 'Müsli', en: 'Muesli' } },
      { de: 'Chili', en: 'Chili', hint: { de: 'Ingwer', en: 'Ginger' } },
      { de: 'Eiswürfel', en: 'Ice cube', hint: { de: 'Zitronenscheibe', en: 'Lemon slice' } },
      {
        de: 'Apfelstrudel',
        en: 'Apple strudel',
        hint: { de: 'Zwetschkenkuchen', en: 'Plum cake' },
      },
    ],
  },
  {
    id: 'sports',
    emoji: '⚽',
    name: { de: 'Sport', en: 'Sports' },
    words: [
      { de: 'Fußball', en: 'Football', hint: { de: 'Rugby', en: 'Rugby' } },
      { de: 'Klettern', en: 'Climbing', hint: { de: 'Wandern', en: 'Hiking' } },
      { de: 'Yoga', en: 'Yoga', hint: { de: 'Ballett', en: 'Ballet' } },
      { de: 'Marathon', en: 'Marathon', hint: { de: 'Langlaufen', en: 'Cross-country skiing' } },
      { de: 'Skifahren', en: 'Skiing', hint: { de: 'Eislaufen', en: 'Ice skating' } },
      { de: 'Boxen', en: 'Boxing', hint: { de: 'Fechten', en: 'Fencing' } },
      { de: 'Tauchen', en: 'Diving', hint: { de: 'Segeln', en: 'Sailing' } },
      { de: 'Golf', en: 'Golf', hint: { de: 'Billard', en: 'Billiards' } },
      { de: 'Turnen', en: 'Gymnastics', hint: { de: 'Breakdance', en: 'Breakdancing' } },
      { de: 'Radrennen', en: 'Bike race', hint: { de: 'Formel 1', en: 'Formula 1' } },
      { de: 'Schach', en: 'Chess', hint: { de: 'Poker', en: 'Poker' } },
      { de: 'Surfen', en: 'Surfing', hint: { de: 'Skateboarden', en: 'Skateboarding' } },
      { de: 'Eishockey', en: 'Ice hockey', hint: { de: 'Curling', en: 'Curling' } },
      { de: 'Tennis', en: 'Tennis', hint: { de: 'Volleyball', en: 'Volleyball' } },
      { de: 'Bogenschießen', en: 'Archery', hint: { de: 'Biathlon', en: 'Biathlon' } },
      { de: 'Handstand', en: 'Handstand', hint: { de: 'Liegestütz', en: 'Push-up' } },
      { de: 'Stabhochsprung', en: 'Pole vault', hint: { de: 'Speerwurf', en: 'Javelin throw' } },
      { de: 'Schiedsrichter', en: 'Referee', hint: { de: 'Trainer', en: 'Coach' } },
      {
        de: 'Trainingslager',
        en: 'Training camp',
        hint: { de: 'Schullandwoche', en: 'School trip' },
      },
      { de: 'Hantel', en: 'Dumbbell', hint: { de: 'Springseil', en: 'Jump rope' } },
    ],
  },
  {
    id: 'screen',
    emoji: '🎬',
    name: { de: 'Filme & Serien', en: 'Movies & Shows' },
    words: [
      { de: 'Titanic', en: 'Titanic', hint: { de: 'Romeo und Julia', en: 'Romeo and Juliet' } },
      { de: 'Harry Potter', en: 'Harry Potter', hint: { de: 'Narnia', en: 'Narnia' } },
      { de: 'Der Pate', en: 'The Godfather', hint: { de: 'Peaky Blinders', en: 'Peaky Blinders' } },
      { de: 'Jurassic Park', en: 'Jurassic Park', hint: { de: 'King Kong', en: 'King Kong' } },
      {
        de: 'Der König der Löwen',
        en: 'The Lion King',
        hint: { de: 'Madagascar', en: 'Madagascar' },
      },
      { de: 'Matrix', en: 'The Matrix', hint: { de: 'Inception', en: 'Inception' } },
      { de: 'Stranger Things', en: 'Stranger Things', hint: { de: 'E.T.', en: 'E.T.' } },
      {
        de: 'Breaking Bad',
        en: 'Breaking Bad',
        hint: { de: 'Haus des Geldes', en: 'Money Heist' },
      },
      { de: 'Findet Nemo', en: 'Finding Nemo', hint: { de: 'Arielle', en: 'The Little Mermaid' } },
      {
        de: 'James Bond',
        en: 'James Bond',
        hint: { de: 'Sherlock Holmes', en: 'Sherlock Holmes' },
      },
      {
        de: 'Herr der Ringe',
        en: 'Lord of the Rings',
        hint: { de: 'The Witcher', en: 'The Witcher' },
      },
      { de: 'Tatort', en: 'Crime scene show', hint: { de: 'Columbo', en: 'Columbo' } },
      {
        de: 'Zurück in die Zukunft',
        en: 'Back to the Future',
        hint: { de: 'Terminator', en: 'Terminator' },
      },
      { de: 'Game of Thrones', en: 'Game of Thrones', hint: { de: 'Vikings', en: 'Vikings' } },
      {
        de: 'Shrek',
        en: 'Shrek',
        hint: { de: 'Die Schöne und das Biest', en: 'Beauty and the Beast' },
      },
      { de: 'Star Wars', en: 'Star Wars', hint: { de: 'Dune', en: 'Dune' } },
      {
        de: 'Die Simpsons',
        en: 'The Simpsons',
        hint: { de: 'Modern Family', en: 'Modern Family' },
      },
      {
        de: 'Fluch der Karibik',
        en: 'Pirates of the Caribbean',
        hint: { de: 'Peter Pan', en: 'Peter Pan' },
      },
      { de: 'Avatar', en: 'Avatar', hint: { de: 'Pocahontas', en: 'Pocahontas' } },
      { de: 'Sissi', en: 'Sissi', hint: { de: 'The Crown', en: 'The Crown' } },
    ],
  },
  {
    id: 'jobs',
    emoji: '👩‍🚒',
    name: { de: 'Berufe', en: 'Jobs' },
    words: [
      {
        de: 'Feuerwehrmann',
        en: 'Firefighter',
        hint: { de: 'Rauchfangkehrer', en: 'Chimney sweep' },
      },
      { de: 'Zahnarzt', en: 'Dentist', hint: { de: 'Chirurg', en: 'Surgeon' } },
      { de: 'Pilot', en: 'Pilot', hint: { de: 'Rennfahrer', en: 'Racing driver' } },
      { de: 'Bäcker', en: 'Baker', hint: { de: 'Fleischhauer', en: 'Butcher' } },
      { de: 'Lehrerin', en: 'Teacher', hint: { de: 'Reiseleiterin', en: 'Tour guide' } },
      { de: 'Influencer', en: 'Influencer', hint: { de: 'Moderator', en: 'TV host' } },
      { de: 'Tierarzt', en: 'Vet', hint: { de: 'Landwirt', en: 'Farmer' } },
      { de: 'Programmierer', en: 'Programmer', hint: { de: 'Übersetzer', en: 'Translator' } },
      { de: 'Fotografin', en: 'Photographer', hint: { de: 'Malerin', en: 'Painter' } },
      { de: 'Bauarbeiter', en: 'Construction worker', hint: { de: 'Gärtner', en: 'Gardener' } },
      { de: 'Kellner', en: 'Waiter', hint: { de: 'Flugbegleiter', en: 'Flight attendant' } },
      { de: 'Bergführer', en: 'Mountain guide', hint: { de: 'Förster', en: 'Forester' } },
      { de: 'Richterin', en: 'Judge', hint: { de: 'Polizistin', en: 'Police officer' } },
      { de: 'Astronaut', en: 'Astronaut', hint: { de: 'Taucher', en: 'Diver' } },
      { de: 'Friseur', en: 'Hairdresser', hint: { de: 'Schneider', en: 'Tailor' } },
      { de: 'Müllabfuhr', en: 'Garbage collector', hint: { de: 'Briefträger', en: 'Postman' } },
      {
        de: 'Physiotherapeut',
        en: 'Physiotherapist',
        hint: { de: 'Krankenpfleger', en: 'Nurse' },
      },
      { de: 'Detektiv', en: 'Detective', hint: { de: 'Journalist', en: 'Journalist' } },
      { de: 'Steuerberater', en: 'Tax advisor', hint: { de: 'Anwalt', en: 'Lawyer' } },
      { de: 'Busfahrerin', en: 'Bus driver', hint: { de: 'Schaffnerin', en: 'Train conductor' } },
    ],
  },
  {
    id: 'places',
    emoji: '🗺️',
    name: { de: 'Orte', en: 'Places' },
    words: [
      { de: 'Flughafen', en: 'Airport', hint: { de: 'Grenzübergang', en: 'Border crossing' } },
      { de: 'Bibliothek', en: 'Library', hint: { de: 'Universität', en: 'University' } },
      { de: 'Schwimmbad', en: 'Swimming pool', hint: { de: 'Sauna', en: 'Sauna' } },
      { de: 'Friedhof', en: 'Cemetery', hint: { de: 'Kirche', en: 'Church' } },
      { de: 'Supermarkt', en: 'Supermarket', hint: { de: 'Tankstelle', en: 'Petrol station' } },
      { de: 'Zahnarztpraxis', en: 'Dental practice', hint: { de: 'Krankenhaus', en: 'Hospital' } },
      { de: 'Baustelle', en: 'Construction site', hint: { de: 'Steinbruch', en: 'Quarry' } },
      { de: 'Kino', en: 'Cinema', hint: { de: 'Wohnzimmer', en: 'Living room' } },
      { de: 'Wüste', en: 'Desert', hint: { de: 'Arktis', en: 'Arctic' } },
      { de: 'Autobahn', en: 'Motorway', hint: { de: 'Rennstrecke', en: 'Race track' } },
      { de: 'Dachboden', en: 'Attic', hint: { de: 'Baumhaus', en: 'Tree house' } },
      { de: 'Zirkus', en: 'Circus', hint: { de: 'Jahrmarkt', en: 'Funfair' } },
      { de: 'Bahnhof', en: 'Train station', hint: { de: 'Hafen', en: 'Harbour' } },
      { de: 'Skihütte', en: 'Ski lodge', hint: { de: 'Strandbar', en: 'Beach bar' } },
      { de: 'Gefängnis', en: 'Prison', hint: { de: 'Kloster', en: 'Monastery' } },
      { de: 'Museum', en: 'Museum', hint: { de: 'Zoo', en: 'Zoo' } },
      { de: 'Waschsalon', en: 'Laundromat', hint: { de: 'Copyshop', en: 'Copy shop' } },
      { de: 'Leuchtturm', en: 'Lighthouse', hint: { de: 'Windmühle', en: 'Windmill' } },
      { de: 'Fitnessstudio', en: 'Gym', hint: { de: 'Spielplatz', en: 'Playground' } },
      { de: 'Weltraumstation', en: 'Space station', hint: { de: 'U-Boot', en: 'Submarine' } },
    ],
  },
  {
    id: 'objects',
    emoji: '🧦',
    name: { de: 'Alltag', en: 'Everyday Objects' },
    words: [
      { de: 'Regenschirm', en: 'Umbrella', hint: { de: 'Gummistiefel', en: 'Rain boots' } },
      { de: 'Zahnbürste', en: 'Toothbrush', hint: { de: 'Rasierer', en: 'Razor' } },
      { de: 'Staubsauger', en: 'Vacuum cleaner', hint: { de: 'Rasenmäher', en: 'Lawn mower' } },
      { de: 'Schlüsselbund', en: 'Keychain', hint: { de: 'Geldbörse', en: 'Wallet' } },
      { de: 'Waschmaschine', en: 'Washing machine', hint: { de: 'Mikrowelle', en: 'Microwave' } },
      { de: 'Kopfhörer', en: 'Headphones', hint: { de: 'Ohrstöpsel', en: 'Earplugs' } },
      { de: 'Klopapier', en: 'Toilet paper', hint: { de: 'Taschentuch', en: 'Tissue' } },
      { de: 'Ladekabel', en: 'Charging cable', hint: { de: 'Batterie', en: 'Battery' } },
      { de: 'Kerze', en: 'Candle', hint: { de: 'Glühbirne', en: 'Light bulb' } },
      { de: 'Brille', en: 'Glasses', hint: { de: 'Fernglas', en: 'Binoculars' } },
      { de: 'Wecker', en: 'Alarm clock', hint: { de: 'Türklingel', en: 'Doorbell' } },
      { de: 'Socke', en: 'Sock', hint: { de: 'Handschuh', en: 'Glove' } },
      { de: 'Geschirrspüler', en: 'Dishwasher', hint: { de: 'Backofen', en: 'Oven' } },
      { de: 'Leiter', en: 'Ladder', hint: { de: 'Hocker', en: 'Stool' } },
      { de: 'Spiegel', en: 'Mirror', hint: { de: 'Fenster', en: 'Window' } },
      { de: 'Bügeleisen', en: 'Iron', hint: { de: 'Wasserkocher', en: 'Kettle' } },
      { de: 'Rucksack', en: 'Backpack', hint: { de: 'Zelt', en: 'Tent' } },
      { de: 'Taschenlampe', en: 'Flashlight', hint: { de: 'Laterne', en: 'Lantern' } },
      { de: 'Schere', en: 'Scissors', hint: { de: 'Zange', en: 'Pliers' } },
      { de: 'Gießkanne', en: 'Watering can', hint: { de: 'Rasensprenger', en: 'Sprinkler' } },
    ],
  },
  {
    id: 'nature',
    emoji: '🌿',
    name: { de: 'Natur & Wetter', en: 'Nature & Weather' },
    words: [
      { de: 'Gewitter', en: 'Thunderstorm', hint: { de: 'Feuerwerk', en: 'Fireworks' } },
      { de: 'Regenbogen', en: 'Rainbow', hint: { de: 'Seifenblase', en: 'Soap bubble' } },
      { de: 'Vulkan', en: 'Volcano', hint: { de: 'Thermalquelle', en: 'Hot spring' } },
      { de: 'Nebel', en: 'Fog', hint: { de: 'Rauch', en: 'Smoke' } },
      { de: 'Lawine', en: 'Avalanche', hint: { de: 'Hochwasser', en: 'Flood' } },
      { de: 'Wasserfall', en: 'Waterfall', hint: { de: 'Springbrunnen', en: 'Fountain' } },
      { de: 'Sonnenuntergang', en: 'Sunset', hint: { de: 'Lagerfeuer', en: 'Campfire' } },
      { de: 'Gletscher', en: 'Glacier', hint: { de: 'Bergsee', en: 'Mountain lake' } },
      { de: 'Sandstrand', en: 'Sandy beach', hint: { de: 'Insel', en: 'Island' } },
      { de: 'Hagel', en: 'Hail', hint: { de: 'Frost', en: 'Frost' } },
      { de: 'Vollmond', en: 'Full moon', hint: { de: 'Sonnenfinsternis', en: 'Solar eclipse' } },
      { de: 'Dschungel', en: 'Jungle', hint: { de: 'Gewächshaus', en: 'Greenhouse' } },
      { de: 'Erdbeben', en: 'Earthquake', hint: { de: 'Orkan', en: 'Hurricane' } },
      { de: 'Tautropfen', en: 'Dewdrop', hint: { de: 'Spinnennetz', en: 'Spider web' } },
      {
        de: 'Nordlicht',
        en: 'Northern lights',
        hint: { de: 'Sternschnuppe', en: 'Shooting star' },
      },
      { de: 'Sumpf', en: 'Swamp', hint: { de: 'Reisfeld', en: 'Rice paddy' } },
      { de: 'Höhle', en: 'Cave', hint: { de: 'Bergwerk', en: 'Mine' } },
      { de: 'Windstille', en: 'Dead calm', hint: { de: 'Schwüle', en: 'Muggy heat' } },
      { de: 'Waldbrand', en: 'Wildfire', hint: { de: 'Dürre', en: 'Drought' } },
      { de: 'Schneeflocke', en: 'Snowflake', hint: { de: 'Feder', en: 'Feather' } },
    ],
  },
  {
    id: 'austria',
    emoji: '🏔️',
    name: { de: 'Österreich', en: 'Austria' },
    words: [
      { de: 'Sachertorte', en: 'Sachertorte', hint: { de: 'Melange', en: 'Viennese coffee' } },
      {
        de: 'Lipizzaner',
        en: 'Lipizzaner horse',
        hint: { de: 'Wiener Sängerknaben', en: "Vienna Boys' Choir" },
      },
      {
        de: 'Wiener Riesenrad',
        en: 'Vienna Ferris wheel',
        hint: { de: 'Stephansdom', en: "St. Stephen's Cathedral" },
      },
      { de: 'Großglockner', en: 'Großglockner', hint: { de: 'Wörthersee', en: 'Lake Wörthersee' } },
      { de: 'Lederhose', en: 'Lederhosen', hint: { de: 'Kilt', en: 'Kilt' } },
      { de: 'Almdudler', en: 'Almdudler', hint: { de: 'Red Bull', en: 'Red Bull' } },
      { de: 'Schladming', en: 'Schladming', hint: { de: 'Hallstatt', en: 'Hallstatt' } },
      {
        de: 'Mozartkugel',
        en: 'Mozart ball',
        hint: { de: 'Mannerschnitten', en: 'Manner wafers' },
      },
      { de: 'Heuriger', en: 'Wine tavern', hint: { de: 'Würstelstand', en: 'Sausage stand' } },
      {
        de: 'Kaiserschmarrn',
        en: 'Kaiserschmarrn',
        hint: { de: 'Germknödel', en: 'Yeast dumpling' },
      },
      {
        de: 'Wiener Linien',
        en: 'Vienna metro',
        hint: { de: 'Fiaker', en: 'Horse-drawn carriage' },
      },
      {
        de: 'Neujahrskonzert',
        en: 'New Year Concert',
        hint: { de: 'Salzburger Festspiele', en: 'Salzburg Festival' },
      },
      { de: 'Krampus', en: 'Krampus', hint: { de: 'Halloween', en: 'Halloween' } },
      { de: 'Wachau', en: 'Wachau valley', hint: { de: 'Neusiedler See', en: 'Lake Neusiedl' } },
      { de: 'Skisprungschanze', en: 'Ski jump', hint: { de: 'Rodelbahn', en: 'Toboggan run' } },
      {
        de: 'Schönbrunn',
        en: 'Schönbrunn Palace',
        hint: { de: 'Festung Hohensalzburg', en: 'Hohensalzburg Fortress' },
      },
      {
        de: 'Marillenknödel',
        en: 'Apricot dumpling',
        hint: { de: 'Mohnnudeln', en: 'Poppy seed noodles' },
      },
      { de: 'Bundesheer', en: 'Austrian army', hint: { de: 'Pfadfinder', en: 'Scouts' } },
      { de: 'Kaffeehaus', en: 'Coffee house', hint: { de: 'Beisl', en: 'Viennese pub' } },
      { de: 'Murinsel', en: 'Mur island', hint: { de: 'Uhrturm', en: 'Graz Clock Tower' } },
    ],
  },
  {
    id: 'music',
    emoji: '🎧',
    name: { de: 'Musik', en: 'Music' },
    words: [
      { de: 'Schlagzeug', en: 'Drum kit', hint: { de: 'E-Bass', en: 'Bass guitar' } },
      { de: 'Dudelsack', en: 'Bagpipes', hint: { de: 'Akkordeon', en: 'Accordion' } },
      { de: 'Karaoke', en: 'Karaoke', hint: { de: 'Pubquiz', en: 'Pub quiz' } },
      { de: 'Festival', en: 'Festival', hint: { de: 'Kirtag', en: 'Village fair' } },
      { de: 'Ohrwurm', en: 'Earworm', hint: { de: 'Klingelton', en: 'Ringtone' } },
      { de: 'Chor', en: 'Choir', hint: { de: 'Band', en: 'Band' } },
      { de: 'Techno', en: 'Techno', hint: { de: 'Hip-Hop', en: 'Hip hop' } },
      { de: 'Geige', en: 'Violin', hint: { de: 'Harfe', en: 'Harp' } },
      { de: 'Plattenspieler', en: 'Record player', hint: { de: 'Radio', en: 'Radio' } },
      { de: 'Blasmusik', en: 'Brass band', hint: { de: 'Jodeln', en: 'Yodelling' } },
      { de: 'Rapbattle', en: 'Rap battle', hint: { de: 'Streitgespräch', en: 'Debate' } },
      { de: 'Klavierstunde', en: 'Piano lesson', hint: { de: 'Tanzkurs', en: 'Dance class' } },
      {
        de: 'Kopfhörerkabel',
        en: 'Headphone cable',
        hint: { de: 'Lichterkette', en: 'Fairy lights' },
      },
      { de: 'Gitarrensolo', en: 'Guitar solo', hint: { de: 'Arie', en: 'Aria' } },
      { de: 'Opernhaus', en: 'Opera house', hint: { de: 'Kathedrale', en: 'Cathedral' } },
      {
        de: 'Weihnachtslied',
        en: 'Christmas carol',
        hint: { de: 'Nationalhymne', en: 'National anthem' },
      },
      { de: 'Triangel', en: 'Triangle', hint: { de: 'Fahrradglocke', en: 'Bicycle bell' } },
      { de: 'Playback', en: 'Playback', hint: { de: 'Synchronisation', en: 'Dubbing' } },
      { de: 'Songcontest', en: 'Song contest', hint: { de: 'Olympia', en: 'Olympics' } },
      { de: 'Ukulele', en: 'Ukulele', hint: { de: 'Mundharmonika', en: 'Harmonica' } },
    ],
  },
]

export const CATEGORY_BY_ID = new Map(CATEGORIES.map((c) => [c.id, c]))
