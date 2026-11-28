// Shared game data — used by both the server and the phones.
(function (root) {
  const INDUSTRIES = {
    fishing: 'Fishing (East Coast)',
    maple: 'Maple syrup (Quebec)',
    oil: 'Oil & gas (Alberta)',
    forestry: 'Forestry (BC)',
    farming: 'Prairie farming',
    mining: 'Mining (the North)',
    tourism: 'Tourism',
    construction: 'Construction',
    restaurants: 'Restaurants',
    retail: 'Retail'
  };

  // delta: +1 = risk gets WORSE, -1 = risk gets BETTER
  const E = (id, kind, title, text, inds, delta, extra) =>
    Object.assign({ id, kind, title, text, inds, delta }, extra || {});

  const EVENTS = [
    // Bad news
    E(1, 'bad', 'Cod stocks crash', 'The fishery takes a beating.', ['fishing'], 1),
    E(2, 'bad', 'Warm winter, no sap run', 'The sugar shacks sit empty.', ['maple'], 1),
    E(3, 'bad', 'Oil price tanks', 'Crude falls off a cliff.', ['oil'], 1),
    E(4, 'bad', 'Wildfire season hits hard', 'Mills shut down as the smoke rolls in.', ['forestry'], 1),
    E(5, 'bad', 'Hailstorm flattens the crops', 'Ten minutes of hail, a whole season gone.', ['farming'], 1),
    E(6, 'bad', 'Metal prices slump', 'Nobody is buying ore this month.', ['mining'], 1),
    E(7, 'bad', 'No snow at the ski hills', 'Brown slopes, empty hotels.', ['tourism'], 1),
    E(8, 'bad', 'Lumber prices spike', 'Every job just went over budget.', ['construction'], 1),
    E(9, 'bad', 'Food costs soar', 'Menu prices can\'t keep up.', ['restaurants'], 1),
    E(10, 'bad', 'Everyone shops online for Black Friday', 'The mall is a ghost town.', ['retail'], 1),
    E(11, 'bad', 'Port strike in Vancouver', 'Nothing ships out of the West Coast.', ['forestry', 'mining'], 1),
    E(12, 'bad', 'Rail strike stalls shipments', 'Grain and oil sit on the sidings.', ['farming', 'oil'], 1),
    E(13, 'bad', 'Polar vortex', 'Minus 40 shuts down job sites and scares off tourists.', ['construction', 'tourism'], 1),
    E(14, 'bad', 'Patio season rained out', 'A soggy summer for everyone serving drinks.', ['restaurants', 'tourism'], 1),
    E(15, 'bad', 'Ice storm knocks out power', 'Stores and kitchens go dark for a week.', ['retail', 'restaurants'], 1),
    // Good news
    E(16, 'good', 'Lobster prices hit a record', 'Every trap is a jackpot.', ['fishing'], -1),
    E(17, 'good', 'Syrup exports boom', 'The world wants Canadian maple.', ['maple'], -1),
    E(18, 'good', 'New pipeline approved', 'Barrels finally have somewhere to go.', ['oil'], -1),
    E(19, 'good', 'Housing boom', 'Demand for lumber and builders goes through the roof.', ['forestry', 'construction'], -1),
    E(20, 'good', 'Record harvest', 'Bins full from Manitoba to Peace River.', ['farming'], -1),
    E(21, 'good', 'Gold rush up north', 'Claims are being staked again.', ['mining'], -1),
    E(22, 'good', 'US tourist wave', 'A cheap loonie brings the crowds north.', ['tourism'], -1),
    E(23, 'good', 'Stanley Cup playoff run', 'Every bar and restaurant is packed.', ['restaurants'], -1),
    E(24, 'good', 'Boxing Day blowout', 'Lineups out the door.', ['retail'], -1),
    E(25, 'good', 'Bank of Canada cuts rates', 'Cheaper money for builders and shops.', ['construction', 'retail'], -1),
    // Chaos
    E(26, 'chaos', 'Canada Post strike', 'Nothing gets delivered: no repossessions and no rescues tonight. Everyone gets a breather.', [], 0, { noNight: true }),
    E(27, 'chaos', 'Double shift', 'The Repo repossesses twice tonight.', [], 0, { repoX: 2 }),
    E(28, 'chaos', 'Government grant', 'The Banker can fund two people tonight.', [], 0, { bankX: 2 }),
    E(29, 'chaos', 'Tariff coin toss', 'A trade war hits every industry. Each one flips a coin: better or worse by one.', [], 0, { tariff: true }),
    E(30, 'chaos', 'Market roulette', 'The wheel spins: one industry booms, another crashes.', [], 0, { roulette: true })
  ];

  const TOPS = ['Bald', 'Santa hat', 'Baseball cap', 'Afro', 'Elf hat', 'Reindeer antlers', 'Top hat', 'Toque',
    'Cowboy hat', 'Spiky hair', 'Ponytail', 'Mohawk', 'Curly hair', 'Bun', 'Crown', 'Green visor',
    'Hard hat', 'Chef hat', 'Snowman hat', 'Viking helmet'];
  const FACE = ['#f6d2b5', '#e8b48f', '#c98c5f', '#a26a3e', '#7a4a2a', '#4b2e1c', '#ffd23f', '#5ec8ff', '#7be07b', '#ff7a9c'];
  const CLOTH = ['#e63946', '#ff9f1c', '#ffd23f', '#2ec4b6', '#3a86ff', '#8338ec', '#ff4fa3', '#f1faee', '#6c757d', '#262626'];

  const D = { INDUSTRIES, EVENTS, TOPS, FACE, CLOTH };
  if (typeof module !== 'undefined' && module.exports) module.exports = D;
  else root.GAMEDATA = D;
})(this);
