const CASES = [
  { id: 'farm', name: 'Фарм', price: 1, drops: [
    { type: 'gift', key: 'random_nft', weight: 1 },
    { type: 'nothing', weight: 999 }
  ]},
  { id: 'starter', name: 'Стартовый', price: 10, drops: [
    { type: 'gift', key: 'bear', weight: 15 }, { type: 'gift', key: 'heart', weight: 15 },
    { type: 'gift', key: 'rose', weight: 10 }, { type: 'stars', amount: 5, weight: 2 },
    { type: 'stars', amount: 10, weight: 1 }, { type: 'stars', amount: 1, weight: 57 }
  ]},
  { id: 'mini', name: 'Мини', price: 25, drops: [
    { type: 'gift', key: 'bear', weight: 15 }, { type: 'gift', key: 'heart', weight: 14 },
    { type: 'gift', key: 'rose', weight: 14 }, { type: 'gift', key: 'cake', weight: 8 },
    { type: 'stars', amount: 10, weight: 15 }, { type: 'stars', amount: 25, weight: 7 },
    { type: 'gift', key: 'bouquet', weight: 3 }, { type: 'stars', amount: 1, weight: 24 }
  ]},
  { id: 'silver', name: 'Серебряный', price: 75, drops: [
    { type: 'gift', key: 'rose', weight: 19 }, { type: 'gift', key: 'cake', weight: 17 },
    { type: 'gift', key: 'bouquet', weight: 14 }, { type: 'gift', key: 'rocket', weight: 12 },
    { type: 'gift', key: 'champ', weight: 10 }, { type: 'gift', key: 'cup', weight: 7 },
    { type: 'gift', key: 'ring', weight: 5 }, { type: 'stars', amount: 15, weight: 9 },
    { type: 'stars', amount: 35, weight: 5 }, { type: 'stars', amount: 75, weight: 2 }
  ]},
  { id: 'legend', name: 'Легендарный', price: 200, drops: [
    { type: 'gift', key: 'cup', weight: 15 }, { type: 'gift', key: 'ring', weight: 14 },
    { type: 'gift', key: 'diamond', weight: 14 }, { type: 'gift', key: 'rocket', weight: 8 },
    { type: 'gift', key: 'champ', weight: 8 }, { type: 'gift', key: 'random_nft', weight: 3 },
    { type: 'stars', amount: 50, weight: 14 }, { type: 'stars', amount: 100, weight: 10 },
    { type: 'stars', amount: 200, weight: 9 }, { type: 'stars', amount: 500, weight: 5 }
  ]},
  { id: 'diamond', name: 'Алмазный', price: 500, drops: [
    { type: 'gift', key: 'cup', weight: 10 }, { type: 'gift', key: 'ring', weight: 12 },
    { type: 'gift', key: 'diamond', weight: 15 }, { type: 'gift', key: 'random_nft', weight: 5 },
    { type: 'stars', amount: 100, weight: 14 }, { type: 'stars', amount: 250, weight: 14 },
    { type: 'stars', amount: 500, weight: 12 }, { type: 'stars', amount: 1000, weight: 8 },
    { type: 'stars', amount: 2500, weight: 2 }
  ]},
  { id: 'pets', name: 'Pets', price: 1000, drops: [
    { type: 'gift', key: 'pet_snake', weight: 2000 }, { type: 'gift', key: 'bunny_muffin', weight: 2000 },
    { type: 'gift', key: 'jolly_chimp', weight: 2147 }, { type: 'gift', key: 'jelly_bunny', weight: 800 },
    { type: 'gift', key: 'toy_bear', weight: 30 }, { type: 'gift', key: 'rare_bird', weight: 10 },
    { type: 'gift', key: 'kissed_frog', weight: 10 }, { type: 'gift', key: 'scared_cat', weight: 2 },
    { type: 'gift', key: 'resistance_dog', weight: 1 },
    { type: 'stars', amount: 100, weight: 1200 }, { type: 'stars', amount: 200, weight: 1000 },
    { type: 'stars', amount: 350, weight: 600 }, { type: 'stars', amount: 500, weight: 200 }
  ]},
  { id: 'snoop', name: 'Snoop', price: 1500, drops: [
    { type: 'gift', key: 'snoop_dogg', weight: 6080 }, { type: 'gift', key: 'snoop_cigar', weight: 700 },
    { type: 'gift', key: 'vintage_cigar', weight: 200 }, { type: 'gift', key: 'low_rider', weight: 10 },
    { type: 'gift', key: 'westside_sign', weight: 10 },
    { type: 'stars', amount: 100, weight: 1200 }, { type: 'stars', amount: 200, weight: 1000 },
    { type: 'stars', amount: 350, weight: 600 }, { type: 'stars', amount: 500, weight: 200 }
  ]},
  { id: 'newyear', name: 'Новогодний LIMITED', price: 900, drops: [
    { type: 'gift', key: 'xmas_stocking', weight: 1260 }, { type: 'gift', key: 'ginger_cookie', weight: 1240 },
    { type: 'gift', key: 'winter_wreath', weight: 1090 }, { type: 'gift', key: 'santa_hat', weight: 930 },
    { type: 'gift', key: 'snow_globe', weight: 930 }, { type: 'gift', key: 'snow_mittens', weight: 310 },
    { type: 'gift', key: 'sleigh_bell', weight: 620 }, { type: 'gift', key: 'jingle_bells', weight: 620 },
    { type: 'stars', amount: 100, weight: 1200 }, { type: 'stars', amount: 200, weight: 1000 },
    { type: 'stars', amount: 350, weight: 600 }, { type: 'stars', amount: 500, weight: 200 }
  ]},
  { id: 'fighting', name: 'Fighting', price: 1200, drops: [
    { type: 'gift', key: 'victory_medal', weight: 4060 }, { type: 'gift', key: 'light_sword', weight: 1500 },
    { type: 'gift', key: 'ufc_strike', weight: 1000 }, { type: 'gift', key: 'khabibs_papakha', weight: 400 },
    { type: 'gift', key: 'mighty_arm', weight: 30 }, { type: 'gift', key: 'heroic_helmet', weight: 10 },
    { type: 'stars', amount: 100, weight: 1200 }, { type: 'stars', amount: 200, weight: 1000 },
    { type: 'stars', amount: 350, weight: 600 }, { type: 'stars', amount: 500, weight: 200 }
  ]},
  { id: 'collection', name: 'Коллекционный', price: 3000, drops: [
    { type: 'gift', key: 'love_potion', weight: 700 }, { type: 'gift', key: 'crystal_ball', weight: 700 },
    { type: 'gift', key: 'sky_stilettos', weight: 650 }, { type: 'gift', key: 'ionic_dryer', weight: 650 },
    { type: 'gift', key: 'perfume_bottle', weight: 600 }, { type: 'gift', key: 'mood_pack', weight: 800 },
    { type: 'gift', key: 'liberty_figure', weight: 800 }, { type: 'gift', key: 'artisan_brick', weight: 300 },
    { type: 'gift', key: 'berry_box', weight: 600 }, { type: 'gift', key: 'bling_binky', weight: 500 },
    { type: 'gift', key: 'bonded_ring', weight: 450 }, { type: 'gift', key: 'bow_tie', weight: 700 },
    { type: 'gift', key: 'cupid_charm', weight: 400 }, { type: 'gift', key: 'electric_skull', weight: 250 },
    { type: 'gift', key: 'eternal_rose', weight: 350 }, { type: 'gift', key: 'evil_eye', weight: 450 },
    { type: 'gift', key: 'flying_broom', weight: 300 }, { type: 'gift', key: 'gem_signet', weight: 180 },
    { type: 'gift', key: 'genie_lamp', weight: 300 }, { type: 'gift', key: 'heart_locket', weight: 5 },
    { type: 'gift', key: 'kissed_frog', weight: 300 }, { type: 'gift', key: 'magic_potion', weight: 120 },
    { type: 'gift', key: 'mini_oscar', weight: 200 }, { type: 'gift', key: 'nail_bracelet', weight: 80 },
    { type: 'gift', key: 'record_player', weight: 250 }, { type: 'gift', key: 'sharp_tongue', weight: 100 },
    { type: 'gift', key: 'signet_ring', weight: 250 }, { type: 'gift', key: 'toy_bear', weight: 180 },
    { type: 'gift', key: 'valentine_box', weight: 250 }, { type: 'gift', key: 'voodoo_doll', weight: 120 },
    { type: 'stars', amount: 100, weight: 1200 }, { type: 'stars', amount: 200, weight: 1000 },
    { type: 'stars', amount: 350, weight: 600 }, { type: 'stars', amount: 500, weight: 200 }
  ]},
  { id: 'figurines', name: 'Figurines', price: 1400, drops: [
    { type: 'gift', key: 'liberty_figure', weight: 6006 }, { type: 'gift', key: 'toy_bear', weight: 300 },
    { type: 'gift', key: 'rare_bird', weight: 600 }, { type: 'gift', key: 'mini_oscar', weight: 50 },
    { type: 'gift', key: 'artisan_brick', weight: 20 }, { type: 'gift', key: 'kissed_frog', weight: 20 },
    { type: 'gift', key: 'algorithm_cup', weight: 2 }, { type: 'gift', key: 'intelligence_cup', weight: 2 },
    { type: 'stars', amount: 100, weight: 1200 }, { type: 'stars', amount: 200, weight: 1000 },
    { type: 'stars', amount: 350, weight: 600 }, { type: 'stars', amount: 500, weight: 200 }
  ]},
  { id: 'nft', name: 'НФТ', price: 750, drops: [
    { type: 'gift', key: 'plush_pepe', weight: 100 },
    { type: 'gift', key: 'diamond_ring', weight: 100 },
    { type: 'gift', key: 'durovs_glasses', weight: 100 },
    { type: 'gift', key: 'durovs_cap', weight: 100 },
    { type: 'gift', key: 'resistance_dog', weight: 100 },
    { type: 'gift', key: 'precious_peach', weight: 100 },
    { type: 'gift', key: 'scared_cat', weight: 100 },
    { type: 'gift', key: 'heroic_helmet', weight: 100 },
    { type: 'gift', key: 'astral_shard', weight: 100 },
    { type: 'gift', key: 'loot_bag', weight: 100 },
    { type: 'gift', key: 'vice_cream', weight: 68000 },
    { type: 'gift', key: 'lol_pop', weight: 68000 },
    { type: 'gift', key: 'chill_flame', weight: 68000 },
    { type: 'gift', key: 'mirage_lamp', weight: 68000 },
    { type: 'gift', key: 'snoop_dogg', weight: 68000 },
    { type: 'gift', key: 'love_candle', weight: 1700 },
    { type: 'gift', key: 'love_potion', weight: 1700 },
    { type: 'gift', key: 'snoop_cigar', weight: 1700 },
    { type: 'gift', key: 'crystal_ball', weight: 1700 },
    { type: 'gift', key: 'sky_stilettos', weight: 1700 },
    { type: 'gift', key: 'ufc_strike', weight: 1700 },
    { type: 'gift', key: 'ionic_dryer', weight: 1700 },
    { type: 'gift', key: 'neko_helmet', weight: 100 },
    { type: 'gift', key: 'swiss_watch', weight: 100 },
    { type: 'gift', key: 'perfume_bottle', weight: 100 },
    { type: 'stars', amount: 38, weight: 407100 },
  ]},
  { id: 'rich', name: 'Богач', price: 1300, drops: [
    { type: 'gift', key: 'mood_pack', weight: 9970 }, { type: 'gift', key: 'snoop_cigar', weight: 10 },
    { type: 'gift', key: 'vintage_cigar', weight: 5 }, { type: 'gift', key: 'swiss_watch', weight: 2 },
    { type: 'gift', key: 'durovs_glasses', weight: 2 }, { type: 'gift', key: 'durovs_cap', weight: 11 }
  ]},
  { id: 'nft2', name: 'НФТ 2', price: 600, drops: [
    { type: 'gift', key: 'bday_candle', weight: 600 },
    { type: 'gift', key: 'desk_calendar', weight: 50 },
    { type: 'gift', key: 'jelly_bunny', weight: 50 },
    { type: 'gift', key: 'jack_in_the_box', weight: 600 },
    { type: 'gift', key: 'jester_hat', weight: 600 },
    { type: 'gift', key: 'joyful_bundle', weight: 50 },
    { type: 'gift', key: 'party_sparkler', weight: 600 },
    { type: 'gift', key: 'pet_snake', weight: 600 },
    { type: 'gift', key: 'bunny_muffin', weight: 50 },
    { type: 'gift', key: 'jolly_chimp', weight: 50 },
    { type: 'gift', key: 'ginger_cookie', weight: 600 },
    { type: 'gift', key: 'snow_globe', weight: 50 },
    { type: 'gift', key: 'moon_pendant', weight: 50 },
    { type: 'gift', key: 'input_key', weight: 50 },
    { type: 'gift', key: 'faith_amulet', weight: 50 },
    { type: 'gift', key: 'top_hat', weight: 50 },
    { type: 'gift', key: 'easter_egg', weight: 600 },
    { type: 'gift', key: 'mousse_cake', weight: 600 },
    { type: 'gift', key: 'money_pot', weight: 600 },
    { type: 'gift', key: 'holiday_drink', weight: 600 },
    { type: 'gift', key: 'winter_wreath', weight: 600 },
    { type: 'stars', amount: 30, weight: 12800 }
  ]}
];

// NFT seed values use public Portals floor snapshots (TON × 100 Stars); runtime refresh updates available floors.
const GIFT_DATA = {
  bear: { name: 'Мишка', emoji: '🧸', rarity: 'Обычный', value: 15 },
  heart: { name: 'Сердце', emoji: '❤️', rarity: 'Обычный', value: 15 },
  rose: { name: 'Роза', emoji: '🌹', rarity: 'Обычный', value: 25 },
  cake: { name: 'Торт', emoji: '🎂', rarity: 'Редкий', value: 50 },
  bouquet: { name: 'Букет', emoji: '💐', rarity: 'Редкий', value: 50 },
  rocket: { name: 'Ракета', emoji: '🚀', rarity: 'Редкий', value: 50 },
  champ: { name: 'Шампанское', emoji: '🍾', rarity: 'Редкий', value: 50 },
  cup: { name: 'Кубок', emoji: '🏆', rarity: 'Эпический', value: 100 },
  ring: { name: 'Кольцо', emoji: '💍', rarity: 'Эпический', value: 100 },
  diamond: { name: 'Бриллиант', emoji: '💎', rarity: 'Легендарный', value: 100 },
  random_nft: { name: 'Рандомный NFT', emoji: '🎁', rarity: 'NFT', value: 350 },
  plush_pepe: { name: 'Plush Pepe NFT', emoji: '🐸', rarity: 'NFT · Мифический', value: 480702 },
  plush_pepe_royal: { name: 'Plush Pepe', emoji: '🐸', rarity: 'NFT · ДЖЕКПОТ', value: 480702 },
  diamond_ring: { name: 'Diamond Ring NFT', emoji: '💍', rarity: 'NFT', value: 2305 },
  durovs_glasses: { name: "Durov’s Glasses NFT", emoji: '🕶️', rarity: 'NFT · Мифический', value: 20000 },
  durovs_cap: { name: "Durov’s Cap NFT", emoji: '🧢', rarity: 'NFT · Мифический', value: 46400 },
  resistance_dog: { name: 'Resistance Dog NFT', emoji: '🐕', rarity: 'NFT', value: 35000 },
  precious_peach: { name: 'Precious Peach NFT', emoji: '🍑', rarity: 'NFT', value: 19572 },
  scared_cat: { name: 'Scared Cat NFT', emoji: '🐈', rarity: 'NFT', value: 19099 },
  heroic_helmet: { name: 'Heroic Helmet NFT', emoji: '🪖', rarity: 'NFT', value: 14629 },
  astral_shard: { name: 'Astral Shard NFT', emoji: '💠', rarity: 'NFT', value: 9819 },
  loot_bag: { name: 'Loot Bag NFT', emoji: '🎒', rarity: 'NFT', value: 10688 },
  vice_cream: { name: 'Vice Cream NFT', emoji: '🍦', rarity: 'NFT', value: 650 },
  lol_pop: { name: 'Lol Pop NFT', emoji: '🍭', rarity: 'NFT', value: 700 },
  bunny_muffin: { name: 'Bunny Muffin NFT', emoji: '🐰', rarity: 'NFT', value: 750 },
  jolly_chimp: { name: 'Jolly Chimp NFT', emoji: '🐵', rarity: 'NFT', value: 800 },
  ginger_cookie: { name: 'Ginger Cookie NFT', emoji: '🍪', rarity: 'NFT', value: 850 },
  chill_flame: { name: 'Chill Flame NFT', emoji: '🔥', rarity: 'NFT', value: 900 },
  mirage_lamp: { name: 'Mirage Lamp NFT', emoji: '🪔', rarity: 'NFT', value: 950 },
  snoop_dogg: { name: 'Snoop Dogg NFT', emoji: '🐶', rarity: 'NFT', value: 1000 },
  bday_candle: { name: 'B-Day Candle NFT', emoji: '🕯️', rarity: 'NFT · Средний', value: 567 },
  desk_calendar: { name: 'Desk Calendar NFT', emoji: '🗓️', rarity: 'NFT · Средний', value: 642 },
  jelly_bunny: { name: 'Jelly Bunny NFT', emoji: '🐰', rarity: 'NFT · Средний', value: 1060 },
  jack_in_the_box: { name: 'Jack-in-the-Box NFT', emoji: '🎁', rarity: 'NFT · Средний', value: 514 },
  jester_hat: { name: 'Jester Hat NFT', emoji: '🤡', rarity: 'NFT · Средний', value: 502 },
  joyful_bundle: { name: 'Joyful Bundle NFT', emoji: '🎀', rarity: 'NFT · Средний', value: 953 },
  love_candle: { name: 'Love Candle NFT', emoji: '🕯️', rarity: 'NFT · Средний', value: 1310 },
  party_sparkler: { name: 'Party Sparkler NFT', emoji: '🎇', rarity: 'NFT · Средний', value: 587 },
  pet_snake: { name: 'Pet Snake NFT', emoji: '🐍', rarity: 'NFT · Средний', value: 502 },
  bunny_muffin: { name: 'Bunny Muffin NFT', emoji: '🐰', rarity: 'NFT · Средний', value: 999 },
  jolly_chimp: { name: 'Jolly Chimp NFT', emoji: '🐵', rarity: 'NFT · Средний', value: 922 },
  ginger_cookie: { name: 'Ginger Cookie NFT', emoji: '🍪', rarity: 'NFT · Средний', value: 571 },
  snow_globe: { name: 'Snow Globe NFT', emoji: '❄️', rarity: 'NFT · Средний', value: 882 },
  moon_pendant: { name: 'Moon Pendant NFT', emoji: '🌙', rarity: 'NFT · Средний', value: 777 },
  input_key: { name: 'Input Key NFT', emoji: '⌨️', rarity: 'NFT · Средний', value: 775 },
  faith_amulet: { name: 'Faith Amulet NFT', emoji: '🧿', rarity: 'NFT · Средний', value: 700 },
  top_hat: { name: 'Top Hat NFT', emoji: '🎩', rarity: 'NFT · Средний', value: 1110 },
  easter_egg: { name: 'Easter Egg NFT', emoji: '🥚', rarity: 'NFT · Средний', value: 536 },
  mousse_cake: { name: 'Mousse Cake NFT', emoji: '🍰', rarity: 'NFT · Средний', value: 578 },
  money_pot: { name: 'Money Pot NFT', emoji: '🪙', rarity: 'NFT · Средний', value: 581 },
  holiday_drink: { name: 'Holiday Drink NFT', emoji: '🥤', rarity: 'NFT · Средний', value: 551 },
  winter_wreath: { name: 'Winter Wreath NFT', emoji: '🎄', rarity: 'NFT · Средний', value: 590 },
  love_potion: { name: 'Love Potion NFT', emoji: '💘', rarity: 'NFT · Средний', value: 1820 },
  snoop_cigar: { name: 'Snoop Cigar NFT', emoji: '🚬', rarity: 'NFT · Легендарный', value: 2100 },
  crystal_ball: { name: 'Crystal Ball NFT', emoji: '🔮', rarity: 'NFT · Средний', value: 1510 },
  sky_stilettos: { name: 'Sky Stilettos NFT', emoji: '👠', rarity: 'NFT · Средний', value: 2480 },
  ufc_strike: { name: 'UFC Strike NFT', emoji: '🥊', rarity: 'NFT · Средний', value: 2010 },
  ionic_dryer: { name: 'Ionic Dryer NFT', emoji: '💨', rarity: 'NFT · Средний', value: 1910 },
  neko_helmet: { name: 'Neko Helmet NFT', emoji: '🪖', rarity: 'NFT · Средний', value: 4520 },
  swiss_watch: { name: 'Swiss Watch NFT', emoji: '⌚', rarity: 'NFT · Легендарный', value: 8000 },
  perfume_bottle: { name: 'Perfume Bottle NFT', emoji: '🧴', rarity: 'NFT · Средний', value: 9050 },
  gift_box: { name: 'Подарочная коробка', emoji: '🎁', rarity: 'Обычный', value: 25 },
  artisan_brick: { name: "Artisan Brick NFT", emoji: '🎁', rarity: "NFT · Легендарный", value: 7900 },
  berry_box: { name: "Berry Box NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 975 },
  big_year: { name: "Big Year NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 480 },
  bling_binky: { name: "Bling Binky NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 2900 },
  bonded_ring: { name: "Bonded Ring NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 4773 },
  bow_tie: { name: "Bow Tie NFT", emoji: '🎀', rarity: "NFT · Эпический", value: 800 },
  candy_cane: { name: "Candy Cane NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 470 },
  clover_pin: { name: "Clover Pin NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 580 },
  cookie_heart: { name: "Cookie Heart NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 580 },
  cupid_charm: { name: "Cupid Charm NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 2449 },
  electric_skull: { name: "Electric Skull NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 3090 },
  eternal_candle: { name: "Eternal Candle NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 670 },
  eternal_rose: { name: "Eternal Rose NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 3084 },
  evil_eye: { name: "Evil Eye NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 900 },
  flying_broom: { name: "Flying Broom NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 1370 },
  fresh_socks: { name: "Fresh Socks NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 512 },
  gem_signet: { name: "Gem Signet NFT", emoji: '🎁', rarity: "NFT · Легендарный", value: 7100 },
  genie_lamp: { name: "Genie Lamp NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 3780 },
  hanging_star: { name: "Hanging Star NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 1049 },
  happy_brownie: { name: "Happy Brownie NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 510 },
  heart_locket: { name: "Heart Locket NFT", emoji: '🎁', rarity: "NFT · Мифический", value: 149999 },
  hex_pot: { name: "Hex Pot NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 563 },
  homemade_cake: { name: "Homemade Cake NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 580 },
  hypno_lollipop: { name: "Hypno Lollipop NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 520 },
  ice_cream: { name: "Ice Cream NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 472 },
  instant_ramen: { name: "Instant Ramen NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 466 },
  ion_gem: { name: "Ion Gem NFT", emoji: '🎁', rarity: "NFT · Легендарный", value: 7699 },
  jackinthebox: { name: "Jack-in-the-Box NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 471 },
  jingle_bells: { name: "Jingle Bells NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 1040 },
  khabibs_papakha: { name: "Khabib’s Papakha NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 2879 },
  kissed_frog: { name: "Kissed Frog NFT", emoji: '🎁', rarity: "NFT · Легендарный", value: 5559 },
  light_sword: { name: "Light Sword NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 690 },
  low_rider: { name: "Low Rider NFT", emoji: '🎁', rarity: "NFT · Легендарный", value: 8000 },
  lunar_snake: { name: "Lunar Snake NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 470 },
  lush_bouquet: { name: "Lush Bouquet NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 650 },
  mad_pumpkin: { name: "Mad Pumpkin NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 1365 },
  magic_potion: { name: "Magic Potion NFT", emoji: '🎁', rarity: "NFT · Легендарный", value: 6630 },
  mighty_arm: { name: "Mighty Arm NFT", emoji: '🎁', rarity: "NFT · Легендарный", value: 13000 },
  mini_oscar: { name: "Mini Oscar NFT", emoji: '🎁', rarity: "NFT · Легендарный", value: 7343 },
  nail_bracelet: { name: "Nail Bracelet NFT", emoji: '🎁', rarity: "NFT · Легендарный", value: 13763 },
  pretty_posy: { name: "Pretty Posy NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 569 },
  record_player: { name: "Record Player NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 1419 },
  restless_jar: { name: "Restless Jar NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 611 },
  sakura_flower: { name: "Sakura Flower NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 1200 },
  santa_hat: { name: "Santa Hat NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 840 },
  sharp_tongue: { name: "Sharp Tongue NFT", emoji: '🎁', rarity: "NFT · Легендарный", value: 5250 },
  signet_ring: { name: "Signet Ring NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 3780 },
  skull_flower: { name: "Skull Flower NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 1299 },
  sleigh_bell: { name: "Sleigh Bell NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 1014 },
  snake_box: { name: "Snake Box NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 475 },
  snow_mittens: { name: "Snow Mittens NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 890 },
  spiced_wine: { name: "Spiced Wine NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 540 },
  spring_basket: { name: "Spring Basket NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 629 },
  spy_agaric: { name: "Spy Agaric NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 707 },
  star_notepad: { name: "Star Notepad NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 540 },
  stellar_rocket: { name: "Stellar Rocket NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 550 },
  swag_bag: { name: "Swag Bag NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 630 },
  tama_gadget: { name: "Tama Gadget NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 590 },
  toy_bear: { name: "Toy Bear NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 3868 },
  trapped_heart: { name: "Trapped Heart NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 1949 },
  valentine_box: { name: "Valentine Box NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 1397 },
  vintage_cigar: { name: "Vintage Cigar NFT", emoji: '🚬', rarity: "NFT · Легендарный", value: 5290 },
  voodoo_doll: { name: "Voodoo Doll NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 4300 },
  westside_sign: { name: "Westside Sign NFT", emoji: '🎁', rarity: "NFT · Легендарный", value: 12500 },
  whip_cupcake: { name: "Whip Cupcake NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 469 },
  witch_hat: { name: "Witch Hat NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 654 },
  xmas_stocking: { name: "Xmas Stocking NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 470 },
  timeless_book: { name: "Timeless Book NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 520 },
  victory_medal: { name: "Victory Medal NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 515 },
  pool_float: { name: "Pool Float NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 478 },
  surge_board: { name: "Surge Board NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 750 },
  mood_pack: { name: "Mood Pack NFT", emoji: '🎭', rarity: "NFT · Эпический", value: 800 },
  rare_bird: { name: "Rare Bird NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 3171 },
  liberty_figure: { name: "Liberty Figure NFT", emoji: '🎁', rarity: "NFT · Эпический", value: 642 },
  algorithm_cup: { name: "Algorithm Cup NFT", emoji: '🎁', rarity: "NFT · Мифический", value: 153500 },
  intelligence_cup: { name: "Intelligence Cup NFT", emoji: '🎁', rarity: "NFT · Мифический", value: 102400 },
};
function nftRarityTierByPrice(value) {
  const price = Number(value) || 0;
  if (price >= 10000) return 'Мифический';
  if (price >= 1000) return 'Легендарный';
  if (price >= 250) return 'Эпический';
  if (price >= 50) return 'Редкий';
  return 'Обычный';
}
Object.values(GIFT_DATA).forEach(gift => {
  const current = String(gift.rarity || '').trim();
  const value = Number(gift.value) || 0;
  const legacyTier = value < 50 ? 'Обычный' : value < 150 ? 'Редкий' : value < 1000 ? 'Эпический' : value < 5000 ? 'Легендарный' : 'Мифический';
  if (/^NFT\s*[·-]\s*ДЖЕКПОТ$/i.test(current)) {
    gift.rarity = 'NFT · Мифический · Джекпот';
  } else if (/NFT/i.test(current)) {
    gift.rarity = 'NFT · ' + nftRarityTierByPrice(value);
  } else if (!current) {
    gift.rarity = legacyTier;
  }
});


const FREE_CASE_DROPS = [
  { type: 'gift', key: 'bear', weight: 28 }, { type: 'gift', key: 'heart', weight: 22 },
  { type: 'gift', key: 'rose', weight: 18 }, { type: 'gift', key: 'cake', weight: 10 },
  { type: 'gift', key: 'bouquet', weight: 5 }, { type: 'gift', key: 'rocket', weight: 4 },
  { type: 'stars', amount: 10, weight: 8 }, { type: 'stars', amount: 25, weight: 4 },
  { type: 'stars', amount: 50, weight: 1 }
];

function getCase(id) { return CASES.find(item => item.id === id); }
function pickDrop(drops, { superMode = false } = {}) {
  const weightedDrops = superMode
    ? drops.map(item => {
        const giftValue = item.type === 'gift' ? Number(GIFT_DATA[item.key]?.value) || 0 : 0;
        return { ...item, weight: item.weight * (giftValue >= 1000 ? 2 : 1) };
      })
    : drops;
  const total = weightedDrops.reduce((sum, item) => sum + item.weight, 0);
  let roll = require('node:crypto').randomInt(1, total + 1);
  for (const item of weightedDrops) {
    roll -= item.weight;
    if (roll <= 0) return item;
  }
  return weightedDrops[weightedDrops.length - 1];
}

module.exports = { CASES, GIFT_DATA, FREE_CASE_DROPS, getCase, pickDrop };
