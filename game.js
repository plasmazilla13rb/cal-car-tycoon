(() => {
  const DAYS = 30;
  const MODELS = [
    { id: 'sedan', name: 'Sedan', brand: 'Alder', cost: 35, shape: 'M6 28h7l8-10h24l10 10h10v13H6z M22 20l-5 8h20v-8z M40 20v8h11l-8-8z', color: '#7898b4' },
    { id: 'suv', name: 'SUV', brand: 'Trailcrest', cost: 45, shape: 'M5 25h6l6-12h33l9 12h7v16H5z M20 16l-5 9h15V16z M33 16v9h21l-7-9z', color: '#719776' },
    { id: 'pickup', name: 'Pickup', brand: 'Redrock', cost: 45, shape: 'M5 27h7l4-12h23v12h17l6-7h4v20H5z M19 18l-3 9h17v-9z M42 18v8h11l-6-8z', color: '#d58a5d' },
    { id: 'wagon', name: 'Wagon', brand: 'Willoway', cost: 35, shape: 'M5 27h8l7-10h34l8 10h4v14H5z M22 20l-5 7h15v-7z M35 20v7h20l-5-7z', color: '#b28e63' },
    { id: 'hatchback', name: 'Hatchback', brand: 'Pebble', cost: 30, shape: 'M6 28h8l6-11h23l11 11h7v13H6z M23 20l-5 8h17v-8z M39 20v8h10l-8-8z', color: '#c27c78' },
  ];
  const state = {
    day: 1,
    cash: 100,
    factory: Object.fromEntries(MODELS.map((model) => [model.id, 0])),
    showroom: Object.fromEntries(MODELS.map((model) => [model.id, 0])),
    finished: false,
    gameOver: false,
  };
  const $ = (id) => document.getElementById(id);
  const priceInput = $('priceInput');
  const adInput = $('adInput');
  const buildInputs = Object.fromEntries(MODELS.map((model) => [model.id, $(`build-${model.id}`)]));
  const dollars = (amount) => `${amount < 0 ? '−' : ''}$${Math.abs(amount).toLocaleString('en-US')}`;
  const quantity = (input) => Math.max(0, Math.floor(Number(input.value) || 0));
  const lotTotal = (lot) => Object.values(lot).reduce((sum, count) => sum + count, 0);
  const buildPlan = () => Object.fromEntries(MODELS.map((model) => [model.id, quantity(buildInputs[model.id])]));

  function updateShippingControls() {
    const modelId = $('shipModel').value;
    const available = state.factory[modelId];
    const send = Math.max(1, quantity($('shipQuantity')));
    $('shipAvailable').textContent = `${lotTotal(state.factory)} ready`;
    $('modelAvailable').textContent = `${available} in lot`;
    $('shipQuantity').max = available;
    $('shipQuantity').value = available ? Math.min(send, available) : 1;
    $('shipButton').disabled = !available;
    if (!available) $('shipMessage').textContent = lotTotal(state.factory) ? 'Choose a model with cars in the factory lot.' : 'Build a car, then send it to the showroom.';
  }

  function updatePlan() {
    const plan = buildPlan();
    const ads = quantity(adInput);
    const buildCost = MODELS.reduce((sum, model) => sum + plan[model.id] * model.cost, 0);
    const cost = buildCost + ads;
    $('upfrontCost').textContent = dollars(cost);
    $('errorMessage').textContent = cost > state.cash ? `You need ${dollars(cost - state.cash)} more cash for that plan.` : '';
    $('runDayButton').disabled = state.finished || state.gameOver || cost > state.cash;
    updateShippingControls();
  }

  function updateHeader() {
    $('dayNumber').textContent = String(Math.min(state.day, DAYS)).padStart(2, '0');
    $('cashValue').textContent = dollars(state.cash);
    $('stockValue').textContent = lotTotal(state.factory);
    $('showroomValue').textContent = lotTotal(state.showroom);
    $('progressFill').style.width = `${Math.min(100, (state.day - 1) / DAYS * 100)}%`;
    $('planHeading').textContent = state.finished || state.gameOver ? 'The books are closed' : `Set up day ${state.day}`;
  }

  function carArtwork(model, className) {
    const group = document.createElement('span');
    group.className = className;
    group.style.setProperty('--car-color', model.color);
    group.title = `${model.brand} ${model.name}`;
    group.setAttribute('aria-label', `${model.brand} ${model.name}`);
    group.innerHTML = `<svg viewBox="0 0 74 48" aria-hidden="true"><path class="car-body" d="${model.shape}"/><path class="car-highlight" d="M8 29h49"/><path class="car-door-line" d="M34 19v12m12-11 3 10"/><circle class="car-wheel" cx="20" cy="40" r="6"/><circle class="car-hub" cx="20" cy="40" r="2"/><circle class="car-wheel" cx="54" cy="40" r="6"/><circle class="car-hub" cx="54" cy="40" r="2"/><path class="car-lamp" d="M7 31h5m50 0h3"/></svg>`;
    return group;
  }

  function animateBuild(plan) {
    const line = $('buildCars');
    line.replaceChildren();
    $('truckCargo').replaceChildren();
    $('shippingTruck').classList.remove('truck-driving');
    $('factoryScene').classList.remove('scene-running', 'scene-shipping');
    const maxVisibleCars = Math.max(2, Math.min(6, Math.floor(line.clientWidth / 42)));
    const builtModels = MODELS.flatMap((model) => Array.from({ length: Math.min(plan[model.id], maxVisibleCars) }, () => model));
    builtModels.slice(0, maxVisibleCars).forEach((model, index, list) => {
      const car = carArtwork(model, 'scene-car');
      const end = Math.max(0, Math.min(line.clientWidth - 41, (line.clientWidth - 42) * (index + 1) / list.length));
      car.style.setProperty('--line-end', `${end}px`);
      car.style.setProperty('--car-delay', `${index * 330}ms`);
      line.append(car);
    });
    const built = lotTotal(plan);
    $('sceneCaption').textContent = built
      ? `${built} ${built === 1 ? 'car is' : 'cars are'} rolling down the assembly line.`
      : 'No new builds today. The line is taking a breather.';
    $('factoryScene').classList.add('scene-running');
  }

  function shipCars() {
    const model = MODELS.find((item) => item.id === $('shipModel').value);
    const send = Math.min(state.factory[model.id], quantity($('shipQuantity')));
    if (!send) return;
    state.factory[model.id] -= send;
    state.showroom[model.id] += send;
    const cargo = $('truckCargo');
    cargo.replaceChildren();
    Array.from({ length: Math.min(send, 3) }, () => cargo.append(carArtwork(model, 'cargo-car')));
    $('factoryScene').classList.add('scene-shipping');
    $('shippingTruck').classList.remove('truck-driving');
    window.setTimeout(() => $('shippingTruck').classList.add('truck-driving'), 50);
    const brandedModel = `${model.brand} ${model.name}`;
    $('sceneCaption').textContent = `Flatbed delivery: ${send} ${brandedModel}${send === 1 ? '' : 's'} headed to the showroom.`;
    $('shipMessage').textContent = `${send} ${brandedModel}${send === 1 ? '' : 's'} delivered. Set the sticker price above for showroom sales.`;
    updateHeader();
    updateShippingControls();
  }

  function showGameOver() {
    state.gameOver = true;
    $('gameOverCash').textContent = dollars(state.cash);
    $('gameOverMessage').textContent = `Day ${Math.max(1, Math.min(state.day - 1, DAYS))} caught the factory short. Every great garage has a bumpy day. Want to give Cal’s factory another go?`;
    $('gameOverOverlay').classList.remove('hidden');
    $('runDayButton').disabled = true;
    $('shipButton').disabled = true;
    $('restartButton').focus();
  }

  function resetGame() {
    state.day = 1;
    state.cash = 100;
    state.finished = false;
    state.gameOver = false;
    MODELS.forEach((model) => {
      state.factory[model.id] = 0;
      state.showroom[model.id] = 0;
      buildInputs[model.id].value = model.id === 'sedan' ? '1' : '0';
    });
    priceInput.value = '80';
    adInput.value = '0';
    $('shipModel').value = 'sedan';
    $('shipQuantity').value = '1';
    $('emptyReport').classList.remove('hidden');
    $('dailyReport').classList.add('hidden');
    $('reportTitle').textContent = 'Your day, at a glance.';
    $('reportBadge').textContent = 'READY';
    $('buildCars').replaceChildren();
    $('truckCargo').replaceChildren();
    $('shippingTruck').classList.remove('truck-driving');
    $('factoryScene').classList.remove('scene-running', 'scene-shipping');
    $('sceneCaption').textContent = 'Build cars, then load the flatbed for the showroom.';
    $('runDayButton').innerHTML = 'Run the factory <span>→</span>';
    $('shipMessage').textContent = 'Build a car, then send it to the showroom.';
    $('quitNote').classList.add('hidden');
    $('gameOverOverlay').classList.add('hidden');
    updateHeader();
    updatePlan();
  }

  function runDay() {
    if (state.finished) return;
    const plan = buildPlan();
    const ads = quantity(adInput);
    const price = Math.max(1, quantity(priceInput));
    const expenses = MODELS.reduce((sum, model) => sum + plan[model.id] * model.cost, ads);
    if (expenses > state.cash) return updatePlan();

    const built = lotTotal(plan);
    state.cash -= expenses;
    MODELS.forEach((model) => { state.factory[model.id] += plan[model.id]; });
    const buyers = Math.max(0, 2 + Math.max(0, 7 - Math.floor(price / 25)) + Math.floor(ads / 20) + Math.floor(Math.random() * 3));
    let remainingBuyers = buyers;
    let sold = 0;
    for (const modelId of ['hatchback', 'sedan', 'wagon', 'suv', 'pickup']) {
      const modelSold = Math.min(state.showroom[modelId], remainingBuyers);
      state.showroom[modelId] -= modelSold;
      remainingBuyers -= modelSold;
      sold += modelSold;
      if (!remainingBuyers) break;
    }
    const revenue = sold * price;
    state.cash += revenue;
    const profit = revenue - expenses;
    animateBuild(plan);

    $('emptyReport').classList.add('hidden');
    $('dailyReport').classList.remove('hidden');
    $('reportTitle').textContent = `Day ${state.day} wrapped.`;
    $('reportBadge').textContent = 'SHIFT COMPLETE';
    $('soldResult').textContent = sold;
    $('revenueResult').textContent = dollars(revenue);
    $('expensesResult').textContent = dollars(expenses);
    $('profitResult').textContent = dollars(profit);
    $('profitResult').style.color = profit < 0 ? '#b76550' : '';
    $('remainingResult').textContent = dollars(state.cash);
    $('reportMessage').textContent = sold === 0
      ? 'No showroom sales today. Ship in a few models to meet the next wave of buyers.'
      : `${sold} ${sold === 1 ? 'car found' : 'cars found'} a new home at ${dollars(price)} each.`;

    if (state.day === DAYS) {
      state.finished = true;
      $('nextDayNote').textContent = `30 days down. Final cash: ${dollars(state.cash)} · ${lotTotal(state.factory)} in factory, ${lotTotal(state.showroom)} in showroom.`;
      $('runDayButton').textContent = 'Factory closed';
      $('reportBadge').textContent = '30 DAYS DONE';
    } else {
      $('nextDayNote').textContent = built
        ? `${built} fresh ${built === 1 ? 'car is' : 'cars are'} in the factory lot. Ship them when you’re ready.`
        : 'Ship a model from the factory lot, then tune tomorrow’s plan.';
      $('runDayButton').innerHTML = 'Run the factory <span>→</span>';
    }
    $('shipMessage').textContent = lotTotal(state.factory)
      ? 'Choose a model and load the flatbed when you’re ready.'
      : 'No cars in the factory lot yet. Build some to ship.';
    state.day += 1;
    updateHeader();
    updatePlan();
    if (state.cash < 30 && lotTotal(state.factory) === 0 && lotTotal(state.showroom) === 0) showGameOver();
  }

  [...Object.values(buildInputs), priceInput, adInput].forEach((input) => input.addEventListener('input', updatePlan));
  $('shipModel').addEventListener('change', updateShippingControls);
  $('shipQuantity').addEventListener('input', updateShippingControls);
  $('shipButton').addEventListener('click', shipCars);
  $('runDayButton').addEventListener('click', runDay);
  $('restartButton').addEventListener('click', resetGame);
  $('quitButton').addEventListener('click', () => {
    $('quitNote').classList.remove('hidden');
    window.close();
  });
  updateHeader();
  updatePlan();
})();
